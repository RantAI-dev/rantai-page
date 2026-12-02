import { NextRequest, NextResponse } from "next/server"

import { wibDay } from "@/lib/analytics/day"
import { getRedis } from "@/lib/analytics/redis"
import { rollup } from "@/lib/analytics/rollup"
import { db } from "@/lib/db"

// Moves the finished days' counters from Redis into the Neon daily tables.
export const maxDuration = 60

export async function GET(req: NextRequest) {
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`; this also gates manual runs.
  const auth = req.headers.get("authorization")
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const redis = getRedis()
  if (!redis) return NextResponse.json({ skipped: "Redis is not configured" })
  return NextResponse.json(await rollup(redis, db, wibDay(new Date())))
}
