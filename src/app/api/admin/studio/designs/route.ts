import { NextRequest, NextResponse } from "next/server"
import { desc, eq } from "drizzle-orm"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { designSchema, fromStored, toStored } from "@/lib/brand/studio/templates"

/** The list; or, with `?exportUrl=`, the design that made that cover. */
export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const exportUrl = req.nextUrl.searchParams.get("exportUrl")
  if (exportUrl) {
    const [row] = await db
      .select()
      .from(brandDesigns)
      .where(eq(brandDesigns.exportUrl, exportUrl))
      .orderBy(desc(brandDesigns.updatedAt))
      .limit(1)
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json({ design: fromStored(row), updatedAt: row.updatedAt.toISOString() })
  }

  const rows = await db
    .select({
      id: brandDesigns.id,
      name: brandDesigns.name,
      brand: brandDesigns.brand,
      format: brandDesigns.format,
      templateId: brandDesigns.templateId,
      updatedAt: brandDesigns.updatedAt,
    })
    .from(brandDesigns)
    .orderBy(desc(brandDesigns.updatedAt))
  return NextResponse.json(rows)
}

/** Saves a new design (the first edit of a remix). Answers its id and time. */
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const parsed = designSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid design", issues: parsed.error.issues.map((i) => i.message) }, { status: 400 })
  }

  const [row] = await db
    .insert(brandDesigns)
    .values({ ...toStored(parsed.data), owner: session.email })
    .returning({ id: brandDesigns.id, updatedAt: brandDesigns.updatedAt })
  return NextResponse.json({ id: row.id, updatedAt: row.updatedAt.toISOString() }, { status: 201 })
}
