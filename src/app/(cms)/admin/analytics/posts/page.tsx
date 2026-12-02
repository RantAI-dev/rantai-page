import type { Metadata } from "next"

import { parseFilter, parsePostCode, rawPostParam } from "@/components/admin/analytics/filter"
import { AnalyticsPosts } from "@/components/admin/analytics/views"
import { getPosts, getPostDetail } from "@/lib/analytics/queries"
import type { TrackedPostRow } from "@/lib/analytics/types"

import { loadPostDesigns } from "../_lib/designs"

export const metadata: Metadata = { title: "Posts · Analytics" }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const SORTS: Record<string, (r: TrackedPostRow) => number | string> = {
  visitors: (r) => r.visitors,
  visits: (r) => r.visits,
  shared: (r) => r.link.createdAt,
  platform: (r) => r.link.platform,
}

/** The data table's `?sort=[{"id":"visits","desc":true}]`, or most visitors first. */
function parseSort(value: string | string[] | undefined): { id: string; desc: boolean } {
  try {
    const parsed = JSON.parse(Array.isArray(value) ? value[0] : (value ?? ""))
    const id = parsed?.[0]?.id
    if (typeof id === "string" && id in SORTS) return { id, desc: Boolean(parsed[0].desc) }
  } catch {
    // the default below
  }
  return { id: "visitors", desc: true }
}

const int = (v: string | string[] | undefined, fallback: number) => {
  const n = Number(Array.isArray(v) ? v[0] : v)
  return Number.isInteger(n) && n > 0 ? n : fallback
}

/** Every tracked post with visitors in the range, as a table (sorted and paged in the URL) or a gallery. */
export default async function AnalyticsPostsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const filter = parseFilter(params)
  const code = parsePostCode(params)
  const [all, detail] = await Promise.all([getPosts(filter), code ? getPostDetail(code, filter) : null])

  const sort = parseSort(params.sort)
  const key = SORTS[sort.id]
  const sorted = [...all].sort((a, b) => {
    const x = key(a)
    const y = key(b)
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
    return (sort.desc ? -c : c) || b.visitors - a.visitors || a.link.code.localeCompare(b.link.code)
  })
  const perPage = Math.min(50, int(params.perPage, 20))
  const pageCount = Math.max(1, Math.ceil(sorted.length / perPage))
  const page = Math.min(pageCount, int(params.page, 1))
  const rows = sorted.slice((page - 1) * perPage, page * perPage)

  const tracked = all.reduce((a, r) => a + r.visitors, 0)
  const designs = await loadPostDesigns([...rows.map((r) => r.link.designId), detail?.row.link.designId])
  return (
    <AnalyticsPosts
      rows={rows}
      pageCount={pageCount}
      total={all.length}
      trackedVisitors={tracked}
      filter={filter}
      designs={designs}
      detail={detail}
      requested={rawPostParam(params)}
    />
  )
}
