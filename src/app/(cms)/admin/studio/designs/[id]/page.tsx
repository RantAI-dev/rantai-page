import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { YourDesigns } from "@/components/admin/studio/designs"
import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { fromStored } from "@/lib/brand/studio/templates"

import { loadDesigns, studioCaptions } from "@/lib/brand/studio/designs-query"

export const metadata: Metadata = { title: "Design · Studio" }

/** A saved design, open in the editor over Your designs (a link to it). */
export default async function DesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string>>
}) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [[row], list] = await Promise.all([db.select().from(brandDesigns).where(eq(brandDesigns.id, id)), loadDesigns(await searchParams)])
  if (!row) notFound()
  return (
    <Suspense>
      <YourDesigns
        captions={studioCaptions()}
        rows={list.rows}
        pageCount={list.pageCount}
        open={{ design: fromStored(row), saved: { id: row.id, updatedAt: row.updatedAt.toISOString() } }}
      />
    </Suspense>
  )
}
