import { inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { fromStored, type Design } from "@/lib/brand/studio/templates"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * The Studio designs behind some tracked links, by id, so the pages can draw
 * them as live thumbnails. Deleted designs are simply missing. With
 * ANALYTICS_FIXTURES=1 the sample links' designs come from the fixtures.
 * Server only.
 */
export async function loadPostDesigns(ids: (string | null | undefined)[]): Promise<Record<string, Design>> {
  const wanted = [...new Set(ids.filter((id): id is string => typeof id === "string" && UUID.test(id)))]
  if (!wanted.length) return {}
  if (process.env.ANALYTICS_FIXTURES === "1") return (await import("@/lib/analytics/fixtures")).fixtureDesigns(wanted)
  const rows = await db.select().from(brandDesigns).where(inArray(brandDesigns.id, wanted))
  return Object.fromEntries(rows.map((r) => [r.id, fromStored(r)]))
}
