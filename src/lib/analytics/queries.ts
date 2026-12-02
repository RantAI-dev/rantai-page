import type { AnalyticsFilter, Overview, PostDetail, SiteRow, TrackedPostRow } from "./types"

/*
 * What the CMS's Analytics pages read. The data side replaces these bodies
 * with real reads (Neon daily tables + today's counters); the pages never
 * change. With ANALYTICS_FIXTURES=1 (QA previews only) every function returns
 * the sample data from `./fixtures`.
 */

const fixturesOn = () => process.env.ANALYTICS_FIXTURES === "1"

export async function getOverview(filter: AnalyticsFilter): Promise<Overview> {
  if (fixturesOn()) return (await import("./fixtures")).fixtureOverview(filter)
  throw new Error("getOverview: not implemented yet")
}

/** Every tracked post with visitors in the range, most visitors first. */
export async function getPosts(filter: AnalyticsFilter): Promise<TrackedPostRow[]> {
  if (fixturesOn()) return (await import("./fixtures")).fixturePosts(filter)
  throw new Error("getPosts: not implemented yet")
}

export async function getSites(filter: AnalyticsFilter): Promise<SiteRow[]> {
  if (fixturesOn()) return (await import("./fixtures")).fixtureSites(filter)
  throw new Error("getSites: not implemented yet")
}

/** One tracked post; null for an unknown code. */
export async function getPostDetail(code: string, filter: AnalyticsFilter): Promise<PostDetail | null> {
  if (fixturesOn()) return (await import("./fixtures")).fixturePostDetail(code, filter)
  throw new Error("getPostDetail: not implemented yet")
}
