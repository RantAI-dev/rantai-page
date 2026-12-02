import type { Metadata } from "next"

import { parseFilter, parsePostCode, rawPostParam } from "@/components/admin/analytics/filter"
import { AnalyticsOverview } from "@/components/admin/analytics/views"
import { getOverview, getPostDetail } from "@/lib/analytics/queries"

import { loadPostDesigns } from "./_lib/designs"

export const metadata: Metadata = { title: "Analytics" }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Where visitors come from, and which Studio post brought them (`?site=&source=&range=`, `?post=` opens a post). */
export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const filter = parseFilter(params)
  const code = parsePostCode(params)
  const [overview, detail] = await Promise.all([getOverview(filter), code ? getPostDetail(code, filter) : null])
  const designs = await loadPostDesigns([...overview.posts.map((r) => r.link.designId), detail?.row.link.designId])
  return <AnalyticsOverview overview={overview} filter={filter} designs={designs} detail={detail} requested={rawPostParam(params)} />
}
