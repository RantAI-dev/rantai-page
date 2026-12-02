import type { Metadata } from "next"

import { parseFilter, parsePostCode, rawPostParam } from "@/components/admin/analytics/filter"
import { AnalyticsSites } from "@/components/admin/analytics/views"
import { getPostDetail, getSites } from "@/lib/analytics/queries"

import { loadPostDesigns } from "../_lib/designs"

export const metadata: Metadata = { title: "Sites · Analytics" }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Each site's visitors, their sources and its landing pages. */
export default async function AnalyticsSitesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const filter = parseFilter(params)
  const code = parsePostCode(params)
  const [sites, detail] = await Promise.all([getSites(filter), code ? getPostDetail(code, filter) : null])
  const designs = await loadPostDesigns([detail?.row.link.designId])
  return <AnalyticsSites sites={sites} hasData={sites.length > 0} filter={filter} designs={designs} detail={detail} requested={rawPostParam(params)} />
}
