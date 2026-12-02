import { NextRequest, NextResponse } from "next/server"

import { collect, MAX_BODY_BYTES } from "@/lib/analytics/collect"
import { SITES } from "@/lib/analytics/types"
import { getRedis } from "@/lib/analytics/redis"
import { hostsOf } from "@/lib/analytics/classify"

// The beacon from public/a.js on the five sites. It answers 204 to everything,
// so nothing is leaked to a caller, and it writes only to Redis: public
// traffic must never wake the Neon database.

const ALLOWED_ORIGINS = new Set(SITES.flatMap((s) => hostsOf(s.id).map((h) => `https://${h}`)))

function reply(origin: string | null) {
  const headers: Record<string, string> = { Vary: "Origin", "Cache-Control": "no-store" }
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    headers["Access-Control-Allow-Headers"] = "Content-Type"
    headers["Access-Control-Max-Age"] = "86400"
  }
  return new NextResponse(null, { status: 204, headers })
}

export function OPTIONS(req: NextRequest) {
  return reply(req.headers.get("origin"))
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin")
  try {
    const redis = getRedis()
    const secret = process.env.JWT_SECRET
    const length = Number(req.headers.get("content-length") ?? 0)
    if (redis && secret && length <= MAX_BODY_BYTES) {
      const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "").trim()
      await collect(redis, {
        body: await req.text(),
        origin,
        userAgent: req.headers.get("user-agent"),
        ip,
        now: new Date(),
        secret,
      })
    }
  } catch {
    // Counting is best effort: a Redis hiccup must never reach the visitor.
  }
  return reply(origin)
}
