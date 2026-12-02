import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { isImageUrl } from "@/lib/brand/studio/templates"

type Params = { params: Promise<{ id: string }> }

const bodySchema = z.object({ url: z.string().refine(isImageUrl, "Not an uploaded image") })

/**
 * Records where a design was used: the uploaded export a blog post now shows
 * as its cover. "Edit cover" finds the design again by this URL. It doesn't
 * touch `updated_at`, so an editor open elsewhere isn't told it is stale.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const body = bodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return NextResponse.json({ error: "Invalid URL" }, { status: 400 })

  const done = await db.update(brandDesigns).set({ exportUrl: body.data.url }).where(eq(brandDesigns.id, id)).returning({ id: brandDesigns.id })
  if (!done.length) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ ok: true })
}
