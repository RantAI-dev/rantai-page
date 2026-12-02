import { asc, count, desc, ilike, or, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { brandDesigns } from "@/lib/db/schema"
import { fromStored, type Design } from "@/lib/brand/studio/templates"

/*
 * Server-side reads for Brand Studio's pages. Server only: it uses the database.
 */

/** A saved design as Your designs lists it. */
export interface DesignRow {
  design: Design
  updatedAt: string
  owner: string
}

const DEFAULT_PAGE_SIZE = 10

const sortable = {
  name: brandDesigns.name,
  brand: brandDesigns.brand,
  format: brandDesigns.format,
  templateId: brandDesigns.templateId,
  updatedAt: brandDesigns.updatedAt,
} as const

function parseSort(value: string | undefined) {
  try {
    const parsed = JSON.parse(value ?? "")
    const id = parsed?.[0]?.id as keyof typeof sortable | undefined
    if (id && id in sortable) return { key: id, desc: Boolean(parsed[0].desc) }
  } catch {
    // the default below
  }
  return { key: "updatedAt" as const, desc: true }
}

/** One page of saved designs, searched by name or headline. */
export async function loadDesigns(params: Record<string, string | undefined>): Promise<{ rows: DesignRow[]; pageCount: number }> {
  const q = (params.q ?? "").trim()
  const page = Math.max(1, Number(params.page ?? "1") || 1)
  const perPage = Math.min(96, Math.max(1, Number(params.perPage ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE))
  const { key, desc: down } = parseSort(params.sort)
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
  const where = q ? or(ilike(brandDesigns.name, like), sql`${brandDesigns.slots}->>'headline' ilike ${like}`) : undefined

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(brandDesigns)
      .where(where)
      .orderBy((down ? desc : asc)(sortable[key]), desc(brandDesigns.id))
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ total: count() }).from(brandDesigns).where(where),
  ])

  return {
    rows: rows.map((r) => ({ design: fromStored(r), updatedAt: r.updatedAt.toISOString(), owner: r.owner })),
    pageCount: Math.max(1, Math.ceil(Number(total) / perPage)),
  }
}

export { studioCaptions } from "./captions"
