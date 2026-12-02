import { and, between, gte, inArray, lte } from "drizzle-orm"

import { analyticsCampaignVisitors, analyticsEntries, analyticsPages, analyticsVisitors } from "@/lib/db/schema"

import { addDays, daysBetween, rangeOf, wibDay } from "./day"
import { ROLLUP_LOOKBACK_DAYS } from "./keys"
import { listAllLinks, siteOfTarget, type AnalyticsDb } from "./links"
import type { RedisExec } from "./redis"
import { readDay, type DayCounters } from "./rollup"
import {
  LINK_PLATFORMS,
  SITES,
  SOURCES,
  type AnalyticsFilter,
  type BySource,
  type Day,
  type DayPoint,
  type Overview,
  type PageRow,
  type PostDetail,
  type SiteId,
  type SiteRow,
  type SourceId,
  type Totals,
  type TrackedLink,
  type TrackedPostRow,
} from "./types"

/** Where the numbers come from: finished days in Neon, today (and days not rolled up yet) in Redis. */
export interface Deps {
  db: AnalyticsDb
  /** Null when Redis is not configured: today is then empty. */
  redis: RedisExec | null
  now: () => Date
}

interface Rows {
  pages: { day: Day; site: string; path: string; pageviews: number }[]
  entries: { day: Day; site: string; source: string; campaign: string; path: string; visits: number }[]
  /** source `*` is the site's total */
  visitors: { day: Day; site: string; source: string; visitors: number }[]
  campaigns: { day: Day; campaign: string; visitors: number }[]
  /** True when Neon holds any analytics at all (otherwise the empty state shows). */
  anyData: boolean
}

const SOCIAL = new Set<string>(LINK_PLATFORMS)
const zeroBySource = (): BySource => Object.fromEntries(SOURCES.map((s) => [s, 0])) as BySource

// Redis day reads, shared for a few seconds so the pages of one visit don't read the same day three times.
const dayCache = new WeakMap<RedisExec, Map<Day, { at: number; data: Promise<DayCounters | null> }>>()
const DAY_CACHE_MS = 15_000

function redisDay(redis: RedisExec, day: Day, nowMs: number) {
  let m = dayCache.get(redis)
  if (!m) dayCache.set(redis, (m = new Map()))
  const hit = m.get(day)
  if (hit && nowMs - hit.at < DAY_CACHE_MS) return hit.data
  const data = readDay(redis, day)
  m.set(day, { at: nowMs, data })
  data.catch(() => m!.delete(day))
  return data
}

/** Finished days from Neon; today and any recent day Neon doesn't have yet from Redis. */
async function loadRows(deps: Deps, from: Day, to: Day): Promise<Rows> {
  const { db } = deps
  const [pages, entries, visitors, campaigns, any] = await Promise.all([
    db.select().from(analyticsPages).where(between(analyticsPages.day, from, to)),
    db.select().from(analyticsEntries).where(between(analyticsEntries.day, from, to)),
    db.select().from(analyticsVisitors).where(between(analyticsVisitors.day, from, to)),
    db.select().from(analyticsCampaignVisitors).where(between(analyticsCampaignVisitors.day, from, to)),
    db.select({ day: analyticsVisitors.day }).from(analyticsVisitors).limit(1),
  ])
  const rows: Rows = { pages, entries, visitors, campaigns, anyData: any.length > 0 }

  if (deps.redis) {
    const now = deps.now()
    const today = wibDay(now)
    const rolled = new Set(visitors.map((v) => v.day))
    const recent = daysBetween(addDays(today, -ROLLUP_LOOKBACK_DAYS - 1), today).filter(
      (d) => d >= from && d <= to && !rolled.has(d)
    )
    const live = await Promise.all(recent.map((d) => redisDay(deps.redis!, d, now.getTime())))
    live.forEach((data, i) => {
      if (!data) return
      const day = recent[i]
      rows.anyData = true
      rows.pages.push(...data.pages.map((r) => ({ day, ...r })))
      rows.entries.push(...data.entries.map((r) => ({ day, ...r })))
      rows.visitors.push(...data.visitors.map((r) => ({ day, ...r })))
      rows.campaigns.push(...data.campaigns.map((r) => ({ day, ...r })))
    })
  }
  return rows
}

const siteOk = (filter: { site: SiteId | "all" }, site: string) => filter.site === "all" || filter.site === site
const sourceOk = (filter: { source: SourceId | "all" }, source: string) => filter.source === "all" || filter.source === source

interface LinkInfo {
  link: TrackedLink
  designName: string | null
  site: SiteId
  createdDay: Day
}

async function loadLinks(deps: Deps): Promise<LinkInfo[]> {
  const rows = await listAllLinks(deps.db)
  return rows.map((r) => ({
    link: r.link,
    designName: r.designName,
    site: siteOfTarget(r.link.targetUrl),
    createdDay: wibDay(new Date(r.link.createdAt)),
  }))
}

const linkMatches = (filter: AnalyticsFilter, l: LinkInfo) => siteOk(filter, l.site) && sourceOk(filter, l.link.platform)

function totalsFor(rows: Rows, links: LinkInfo[], filter: AnalyticsFilter, days: Set<Day>) {
  let visitors = 0
  let visits = 0
  let pageviews = 0
  let socialVisitors = 0
  let trackedVisitors = 0
  for (const v of rows.visitors) {
    if (!days.has(v.day) || !siteOk(filter, v.site)) continue
    if (v.source === "*") {
      if (filter.source === "all") visitors += v.visitors
    } else if (sourceOk(filter, v.source)) {
      if (filter.source !== "all") visitors += v.visitors
      if (SOCIAL.has(v.source)) socialVisitors += v.visitors
    }
  }
  for (const e of rows.entries) if (days.has(e.day) && siteOk(filter, e.site) && sourceOk(filter, e.source)) visits += e.visits
  for (const p of rows.pages) if (days.has(p.day) && siteOk(filter, p.site)) pageviews += p.pageviews
  const tracked = new Set(links.filter((l) => linkMatches(filter, l)).map((l) => l.link.code))
  for (const c of rows.campaigns) if (days.has(c.day) && tracked.has(c.campaign)) trackedVisitors += c.visitors
  return { visitors, visits, pageviews, socialVisitors, trackedVisitors }
}

function dayVisitors(rows: Rows, filter: AnalyticsFilter, day: Day): BySource {
  const out = zeroBySource()
  for (const v of rows.visitors) {
    if (v.day === day && v.source !== "*" && siteOk(filter, v.site) && sourceOk(filter, v.source)) out[v.source as SourceId] += v.visitors
  }
  return out
}

/** Visitors per day for one filter, in the order of `days` (the chart's total line). */
function visitorsPerDay(rows: Rows, filter: AnalyticsFilter, days: Day[]): number[] {
  const byDay = new Map<Day, number>()
  for (const v of rows.visitors) {
    if (!siteOk(filter, v.site)) continue
    const counts = filter.source === "all" ? v.source === "*" : v.source === filter.source
    if (counts) byDay.set(v.day, (byDay.get(v.day) ?? 0) + v.visitors)
  }
  return days.map((d) => byDay.get(d) ?? 0)
}

function previousOf(rows: Rows, links: LinkInfo[], filter: AnalyticsFilter, prevDays: Set<Day>): Totals["previous"] {
  if (!rows.pages.some((p) => prevDays.has(p.day) && siteOk(filter, p.site))) return null
  const t = totalsFor(rows, links, filter, prevDays)
  return { visitors: t.visitors, visits: t.visits, socialVisitors: t.socialVisitors }
}

function postRow(info: LinkInfo, rows: Rows, days: Set<Day>, extraCampaign: Rows["campaigns"]): TrackedPostRow {
  const code = info.link.code
  let visitors = 0
  const perDay = new Map<Day, number>()
  for (const c of [...rows.campaigns, ...extraCampaign]) {
    if (c.campaign !== code) continue
    perDay.set(c.day, c.visitors)
    if (days.has(c.day)) visitors += c.visitors
  }
  let visits = 0
  const landing = new Map<string, number>()
  for (const e of rows.entries) {
    if (e.campaign !== code || !days.has(e.day)) continue
    visits += e.visits
    landing.set(e.path, (landing.get(e.path) ?? 0) + e.visits)
  }
  const top = [...landing].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const first14 = Array.from({ length: 14 }, (_, i) => perDay.get(addDays(info.createdDay, i)) ?? 0)
  return {
    link: info.link,
    designName: info.designName,
    site: info.site,
    visitors,
    visits,
    topLandingPath: top ? top[0] : null,
    first14,
  }
}

/**
 * Campaign visitors outside the loaded range (days before it), for the
 * "first 14 days" of posts shared earlier. Those days are long rolled up.
 */
async function olderCampaigns(deps: Deps, codes: string[], from: Day, before: Day): Promise<Rows["campaigns"]> {
  if (codes.length === 0 || from >= before) return []
  return deps.db
    .select()
    .from(analyticsCampaignVisitors)
    .where(and(inArray(analyticsCampaignVisitors.campaign, codes), gte(analyticsCampaignVisitors.day, from), lte(analyticsCampaignVisitors.day, addDays(before, -1))))
}

interface Context {
  filter: AnalyticsFilter
  today: Day
  days: Day[]
  daySet: Set<Day>
  prevDaySet: Set<Day>
  rows: Rows
  links: LinkInfo[]
  older: Rows["campaigns"]
  postRows: TrackedPostRow[]
}

async function context(deps: Deps, filter: AnalyticsFilter): Promise<Context> {
  const today = wibDay(deps.now())
  const r = rangeOf(filter.range, today)
  const [rows, links] = await Promise.all([loadRows(deps, r.prevFrom, r.to), loadLinks(deps)])
  const matching = links.filter((l) => linkMatches(filter, l))
  const first = matching.reduce<Day>((min, l) => (l.createdDay < min ? l.createdDay : min), r.from)
  const older = await olderCampaigns(deps, matching.map((l) => l.link.code), first, r.prevFrom)
  const days = daysBetween(r.from, r.to)
  const daySet = new Set(days)
  const postRows = matching
    .map((l) => postRow(l, rows, daySet, older))
    .filter((p) => p.visitors > 0)
    .sort((a, b) => b.visitors - a.visitors || a.link.code.localeCompare(b.link.code))
  return { filter, today, days, daySet, prevDaySet: new Set(daysBetween(r.prevFrom, r.prevTo)), rows, links, older, postRows }
}

function siteRows(c: Context, only: SiteId[]): SiteRow[] {
  const out = only.map((site): SiteRow => {
    const f: AnalyticsFilter = { ...c.filter, site }
    const t = totalsFor(c.rows, c.links, f, c.daySet)
    const prev = totalsFor(c.rows, c.links, f, c.prevDaySet)
    const sourceMix = zeroBySource()
    for (const v of c.rows.visitors) {
      if (v.site === site && c.daySet.has(v.day) && v.source !== "*" && sourceOk(f, v.source)) sourceMix[v.source as SourceId] += v.visitors
    }
    const pages = new Map<string, PageRow>()
    for (const p of c.rows.pages) {
      if (p.site !== site || !c.daySet.has(p.day)) continue
      const row = pages.get(p.path) ?? { site, path: p.path, pageviews: 0, visits: 0 }
      row.pageviews += p.pageviews
      pages.set(p.path, row)
    }
    for (const e of c.rows.entries) {
      if (e.site !== site || !c.daySet.has(e.day) || !sourceOk(f, e.source)) continue
      const row = pages.get(e.path)
      if (row) row.visits += e.visits
    }
    return {
      site,
      visitors: t.visitors,
      visits: t.visits,
      changePct: prev.visitors > 0 ? Math.round(((t.visitors - prev.visitors) / prev.visitors) * 100) : null,
      sourceMix,
      socialShare: t.visitors > 0 ? Math.min(1, t.socialVisitors / t.visitors) : 0,
      spark: visitorsPerDay(c.rows, f, c.days),
      topPages: [...pages.values()].sort((a, b) => b.pageviews - a.pageviews || a.path.localeCompare(b.path)).slice(0, 5),
    }
  })
  return out.sort((a, b) => b.visitors - a.visitors || SITES.findIndex((s) => s.id === a.site) - SITES.findIndex((s) => s.id === b.site))
}

const sitesIn = (filter: AnalyticsFilter): SiteId[] => (filter.site === "all" ? SITES.map((s) => s.id) : [filter.site])

export async function overview(deps: Deps, filter: AnalyticsFilter): Promise<Overview> {
  const c = await context(deps, filter)
  const r = rangeOf(filter.range, c.today)
  const t = totalsFor(c.rows, c.links, filter, c.daySet)
  const matching = c.links.filter((l) => linkMatches(filter, l))
  const days: DayPoint[] = c.days.map((day) => ({
    day,
    visitors: dayVisitors(c.rows, filter, day),
    shared: matching.filter((l) => l.createdDay === day).map((l) => l.link.code),
  }))
  return {
    filter,
    from: r.from,
    to: r.to,
    totals: {
      visitors: t.visitors,
      visits: t.visits,
      pageviews: t.pageviews,
      socialVisitors: t.socialVisitors,
      trackedVisitors: t.trackedVisitors,
      previous: previousOf(c.rows, c.links, filter, c.prevDaySet),
    },
    days,
    posts: c.postRows.slice(0, 10),
    trackedPostCount: c.postRows.length,
    sites: siteRows(c, sitesIn(filter)),
    untrackedSocialVisitors: Math.max(0, t.socialVisitors - t.trackedVisitors),
    hasData: c.rows.anyData,
  }
}

export async function posts(deps: Deps, filter: AnalyticsFilter): Promise<TrackedPostRow[]> {
  return (await context(deps, filter)).postRows
}

export async function sites(deps: Deps, filter: AnalyticsFilter): Promise<SiteRow[]> {
  const c = await context(deps, filter)
  return siteRows(c, sitesIn(filter))
}

export async function postDetail(deps: Deps, code: string, filter: AnalyticsFilter): Promise<PostDetail | null> {
  const links = await loadLinks(deps)
  const info = links.find((l) => l.link.code === code)
  if (!info) return null

  const today = wibDay(deps.now())
  const r = rangeOf(filter.range, today)
  const from = info.createdDay < r.from ? info.createdDay : r.from
  const rows = await loadRows(deps, from, today)
  const days = daysBetween(info.createdDay, today)
  const rangeDays = new Set(daysBetween(r.from, r.to))
  const row = postRow(info, rows, rangeDays, [])

  const perDay = new Map<Day, number>()
  for (const c of rows.campaigns) if (c.campaign === code) perDay.set(c.day, c.visitors)
  const landing = new Map<string, number>()
  for (const e of rows.entries) if (e.campaign === code) landing.set(e.path, (landing.get(e.path) ?? 0) + e.visits)

  const last7 = new Set(daysBetween(addDays(today, -6), today))
  return {
    row,
    days: days.map((day) => ({ day, visitors: perDay.get(day) ?? 0 })),
    last7: [...perDay].reduce((sum, [d, v]) => sum + (last7.has(d) ? v : 0), 0),
    landingPages: [...landing]
      .map(([path, visits]) => ({ path, visits }))
      .sort((a, b) => b.visits - a.visits || a.path.localeCompare(b.path)),
  }
}

