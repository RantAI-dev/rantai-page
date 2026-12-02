import { sql } from "drizzle-orm"

import { analyticsCampaignVisitors, analyticsEntries, analyticsPages, analyticsVisitors } from "@/lib/db/schema"

import { addDays, daysBetween } from "./day"
import { ROLLUP_LOOKBACK_DAYS, fixedVisitorKeys, keys } from "./keys"
import type { AnalyticsDb } from "./links"
import { asHash, asNumber, type Cmd, type RedisExec } from "./redis"
import { SITES, SOURCES, type Day } from "./types"

const CHUNK = 1000

export interface DayCounters {
  pages: { site: string; path: string; pageviews: number }[]
  entries: { site: string; source: string; campaign: string; path: string; visits: number }[]
  /** source `*` is the site's total */
  visitors: { site: string; source: string; visitors: number }[]
  campaigns: { campaign: string; visitors: number }[]
}

const SITE_IDS = new Set<string>(SITES.map((s) => s.id))
const SOURCE_IDS = new Set<string>(SOURCES)

/** Splits `a|b|c...` into n fields, the last one taking the rest. */
const split = (field: string, n: number) => {
  const parts = field.split("|")
  return [...parts.slice(0, n - 1), parts.slice(n - 1).join("|")]
}

/**
 * Reads one day of counters from Redis. Two pipelines: the hashes first (an
 * empty day costs two commands), then the visitor counts.
 */
export async function readDay(redis: RedisExec, day: Day): Promise<DayCounters | null> {
  const [pv, inn] = await redis.run([["HGETALL", keys.pages(day)], ["HGETALL", keys.entries(day)]])
  const pageHash = asHash(pv)
  const entryHash = asHash(inn)
  if (!Object.keys(pageHash).length && !Object.keys(entryHash).length) return null

  const out: DayCounters = { pages: [], entries: [], visitors: [], campaigns: [] }
  for (const [field, n] of Object.entries(pageHash)) {
    const [site, path] = split(field, 2)
    if (SITE_IDS.has(site) && path) out.pages.push({ site, path, pageviews: asNumber(n) })
  }
  const campaigns = new Set<string>()
  for (const [field, n] of Object.entries(entryHash)) {
    const [site, source, campaign, path] = split(field, 4)
    if (!SITE_IDS.has(site) || !SOURCE_IDS.has(source) || !path) continue
    out.entries.push({ site, source, campaign: campaign === "-" ? "" : campaign, path, visits: asNumber(n) })
    if (campaign !== "-") campaigns.add(campaign)
  }

  const fixed = fixedVisitorKeys(day)
  const codes = [...campaigns]
  const counts = await redis.run([
    ...fixed.map((k): Cmd => ["PFCOUNT", k.key]),
    ...codes.map((c): Cmd => ["PFCOUNT", keys.campaign(day, c)]),
  ])
  fixed.forEach((k, i) => {
    const visitors = asNumber(counts[i])
    if (visitors > 0) out.visitors.push({ site: k.site, source: k.source, visitors })
  })
  codes.forEach((campaign, i) => {
    const visitors = asNumber(counts[fixed.length + i])
    if (visitors > 0) out.campaigns.push({ campaign, visitors })
  })
  return out
}

/** Every key a day may have written, to delete once it is safely in Neon. */
export function dayKeys(day: Day, data: DayCounters): string[] {
  return [
    keys.pages(day),
    keys.entries(day),
    keys.rate(day),
    ...SITES.flatMap((s) => [keys.newPages(day, s.id), keys.newEntries(day, s.id)]),
    ...fixedVisitorKeys(day).map((k) => k.key),
    ...new Set(
      data.entries.filter((e) => e.campaign).map((e) => keys.campaign(day, e.campaign))
    ),
  ]
}

async function inChunks<T>(rows: T[], write: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += CHUNK) await write(rows.slice(i, i + CHUNK))
}

/** Writes a day into the four tables. Upserts, so running it again changes nothing. */
export async function writeDay(db: AnalyticsDb, day: Day, d: DayCounters) {
  await inChunks(d.pages, (rows) =>
    db
      .insert(analyticsPages)
      .values(rows.map((r) => ({ day, ...r })))
      .onConflictDoUpdate({
        target: [analyticsPages.day, analyticsPages.site, analyticsPages.path],
        set: { pageviews: sql`excluded.pageviews` },
      })
  )
  await inChunks(d.entries, (rows) =>
    db
      .insert(analyticsEntries)
      .values(rows.map((r) => ({ day, ...r })))
      .onConflictDoUpdate({
        target: [analyticsEntries.day, analyticsEntries.site, analyticsEntries.source, analyticsEntries.campaign, analyticsEntries.path],
        set: { visits: sql`excluded.visits` },
      })
  )
  await inChunks(d.visitors, (rows) =>
    db
      .insert(analyticsVisitors)
      .values(rows.map((r) => ({ day, ...r })))
      .onConflictDoUpdate({
        target: [analyticsVisitors.day, analyticsVisitors.site, analyticsVisitors.source],
        set: { visitors: sql`excluded.visitors` },
      })
  )
  await inChunks(d.campaigns, (rows) =>
    db
      .insert(analyticsCampaignVisitors)
      .values(rows.map((r) => ({ day, ...r })))
      .onConflictDoUpdate({
        target: [analyticsCampaignVisitors.day, analyticsCampaignVisitors.campaign],
        set: { visitors: sql`excluded.visitors` },
      })
  )
}

export interface RollupResult {
  days: { day: Day; pages: number; entries: number; visitors: number; campaigns: number }[]
}

/**
 * Moves every WIB day before `today` that still has counters from Redis into
 * Neon, then deletes that day's keys. A day's keys are only deleted after its
 * rows are written, and writing is an upsert, so a crash or a second run is safe.
 */
export async function rollup(redis: RedisExec, db: AnalyticsDb, today: Day): Promise<RollupResult> {
  const result: RollupResult = { days: [] }
  for (const day of daysBetween(addDays(today, -ROLLUP_LOOKBACK_DAYS - 1), addDays(today, -1))) {
    const data = await readDay(redis, day)
    if (!data) continue
    await writeDay(db, day, data)
    await redis.run([["DEL", ...dayKeys(day, data)]])
    result.days.push({
      day,
      pages: data.pages.length,
      entries: data.entries.length,
      visitors: data.visitors.length,
      campaigns: data.campaigns.length,
    })
  }
  return result
}
