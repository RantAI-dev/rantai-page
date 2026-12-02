import type { AnalyticsFilter, Overview, PostDetail, SiteRow, TrackedPostRow } from "./types"
import { overview, postDetail, posts, sites, type Deps } from "./engine"
import { getRedis } from "./redis"

/*
 * What the CMS's Analytics pages read. Finished days come from the Neon
 * daily tables, today (and any day not rolled up yet) from Redis, so the CMS
 * is live. With ANALYTICS_FIXTURES=1 (QA previews only) every function returns
 * the sample data from `./fixtures`. The maths lives in `./engine`.
 */

const fixturesOn = () => process.env.ANALYTICS_FIXTURES === "1"

async function deps(): Promise<Deps> {
  const { db } = await import("@/lib/db")
  return { db, redis: getRedis(), now: () => new Date() }
}

export async function getOverview(filter: AnalyticsFilter): Promise<Overview> {
  if (fixturesOn()) return (await import("./fixtures")).fixtureOverview(filter)
  return overview(await deps(), filter)
}

/** Every tracked post with visitors in the range, most visitors first. */
export async function getPosts(filter: AnalyticsFilter): Promise<TrackedPostRow[]> {
  if (fixturesOn()) return (await import("./fixtures")).fixturePosts(filter)
  return posts(await deps(), filter)
}

export async function getSites(filter: AnalyticsFilter): Promise<SiteRow[]> {
  if (fixturesOn()) return (await import("./fixtures")).fixtureSites(filter)
  return sites(await deps(), filter)
}

/** One tracked post; null for an unknown code. */
export async function getPostDetail(code: string, filter: AnalyticsFilter): Promise<PostDetail | null> {
  if (fixturesOn()) return (await import("./fixtures")).fixturePostDetail(code, filter)
  return postDetail(await deps(), code, filter)
}
