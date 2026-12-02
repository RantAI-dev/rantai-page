import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { linkTag } from "@/lib/analytics/link-cache"
import { createLink, defaultTarget, guardTarget, listLinksForDesign } from "@/lib/analytics/links"
import { keys } from "@/lib/analytics/keys"
import { getRedis } from "@/lib/analytics/redis"
import { LINK_PLATFORMS } from "@/lib/analytics/types"

const createSchema = z.object({
  designId: z.uuid(),
  platform: z.enum(LINK_PLATFORMS),
  targetUrl: z.string().max(2000).optional(),
})

/** The links of one design: `?designId=`. */
export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const designId = z.uuid().safeParse(req.nextUrl.searchParams.get("designId"))
  if (!designId.success) return NextResponse.json({ error: "designId is required" }, { status: 400 })
  return NextResponse.json(await listLinksForDesign(db, designId.data))
}

/** The tracked link for a design on a platform; asking again answers the existing one. */
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const parsed = createSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  const { designId, platform } = parsed.data

  const [design] = await db.select({ brand: brandDesigns.brand }).from(brandDesigns).where(eq(brandDesigns.id, designId)).limit(1)
  if (!design) return NextResponse.json({ error: "Design not found" }, { status: 404 })

  const targetUrl = guardTarget(parsed.data.targetUrl ?? defaultTarget(design.brand))
  if (!targetUrl) {
    return NextResponse.json({ error: "The link must be https and on a RantAI site" }, { status: 400 })
  }

  const { link, created } = await createLink(db, { designId, platform, targetUrl })
  // Tell the redirect which codes exist (again on repeat asks, to heal a missed add).
  try {
    await getRedis()?.run([["SADD", keys.links(), link.code]])
  } catch {
    // The link is saved; the redirect falls back to the database if Redis is down.
  }
  // A code that was looked up before it existed must not stay "unknown".
  if (created) revalidateTag(linkTag(link.code), { expire: 0 })
  return NextResponse.json(link, { status: created ? 201 : 200 })
}
