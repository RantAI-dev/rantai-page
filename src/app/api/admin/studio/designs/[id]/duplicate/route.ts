import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"

type Params = { params: Promise<{ id: string }> }

const bodySchema = z.object({ name: z.string().max(120) })

/** A copy of a design, under the name the editor chose (it is translated there). */
export async function POST(req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const body = bodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return NextResponse.json({ error: "Invalid name" }, { status: 400 })

  const [source] = await db.select().from(brandDesigns).where(eq(brandDesigns.id, id))
  if (!source) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const [row] = await db
    .insert(brandDesigns)
    .values({
      name: body.data.name,
      brand: source.brand,
      format: source.format,
      templateId: source.templateId,
      templateVersion: source.templateVersion,
      slots: source.slots,
      style: source.style,
      caption: source.caption,
      owner: session.email,
    })
    .returning({ id: brandDesigns.id })
  return NextResponse.json({ id: row.id }, { status: 201 })
}
