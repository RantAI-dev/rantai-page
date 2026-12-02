import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { designSchema, fromStored, toStored } from "@/lib/brand/studio/templates"

type Params = { params: Promise<{ id: string }> }

const uuid = z.uuid()

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  if (!uuid.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const [row] = await db.select().from(brandDesigns).where(eq(brandDesigns.id, id))
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ design: fromStored(row), updatedAt: row.updatedAt.toISOString() })
}

const patchSchema = z.object({
  design: designSchema,
  /** The version the editor started from; a newer one in the database means another tab saved since. */
  updatedAt: z.iso.datetime().optional(),
})

/** Autosave. Answers 409 with the stored time when another tab saved first. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  if (!uuid.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const parsed = patchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid design", issues: parsed.error.issues.map((i) => i.message) }, { status: 400 })
  }

  const [current] = await db.select({ updatedAt: brandDesigns.updatedAt }).from(brandDesigns).where(eq(brandDesigns.id, id))
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (parsed.data.updatedAt && current.updatedAt.getTime() !== new Date(parsed.data.updatedAt).getTime()) {
    return NextResponse.json({ error: "Changed elsewhere", updatedAt: current.updatedAt.toISOString() }, { status: 409 })
  }

  const [row] = await db
    .update(brandDesigns)
    .set({ ...toStored(parsed.data.design), updatedAt: new Date() })
    .where(eq(brandDesigns.id, id))
    .returning({ updatedAt: brandDesigns.updatedAt })
  return NextResponse.json({ updatedAt: row.updatedAt.toISOString() })
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  if (!uuid.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const deleted = await db.delete(brandDesigns).where(eq(brandDesigns.id, id)).returning({ id: brandDesigns.id })
  if (!deleted.length) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ ok: true })
}
