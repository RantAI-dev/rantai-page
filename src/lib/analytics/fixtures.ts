import type { AnalyticsFilter, Overview, PostDetail, SiteRow, TrackedPostRow } from "./types"

/* eslint-disable @typescript-eslint/no-unused-vars */
// Sample data for QA previews (ANALYTICS_FIXTURES=1). Filled in by the CMS side.
const todo = (): never => {
  throw new Error("analytics fixtures: not written yet")
}
export const fixtureOverview = (_filter: AnalyticsFilter): Overview => todo()
export const fixturePosts = (_filter: AnalyticsFilter): TrackedPostRow[] => todo()
export const fixtureSites = (_filter: AnalyticsFilter): SiteRow[] => todo()
export const fixturePostDetail = (_code: string, _filter: AnalyticsFilter): PostDetail | null => todo()
