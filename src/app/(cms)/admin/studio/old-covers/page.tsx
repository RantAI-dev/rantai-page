import type { Metadata } from "next"
import { desc } from "drizzle-orm"

import { OldCovers } from "@/components/admin/studio/old-covers"
import { db } from "@/lib/db"
import { thumbnailDesigns } from "@/lib/db/schema"

export const metadata: Metadata = { title: "Old covers · Studio" }

/** Covers from the old Thumbnail generator: view, reuse, delete. */
export default async function OldCoversPage() {
  const rows = await db
    .select({ id: thumbnailDesigns.id, name: thumbnailDesigns.name, previewUrl: thumbnailDesigns.previewUrl, updatedAt: thumbnailDesigns.updatedAt })
    .from(thumbnailDesigns)
    .orderBy(desc(thumbnailDesigns.updatedAt))
  return <OldCovers covers={rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))} />
}
