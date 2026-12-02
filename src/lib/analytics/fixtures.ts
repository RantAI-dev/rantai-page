import enStudio from "@/messages/en/studio.json"
import { studioCaptions } from "@/lib/brand/studio/captions"
import { newDesign, type Design, type TemplateId } from "@/lib/brand/studio/templates"
import { getBrand, type BrandId } from "@/lib/brand/tokens"

import {
  SITES,
  SOURCES,
  type AnalyticsFilter,
  type BySource,
  type DayPoint,
  type LinkPlatform,
  type Overview,
  type PageRow,
  type PostDetail,
  type SiteId,
  type SiteRow,
  type SourceId,
  type TrackedLink,
  type TrackedPostRow,
} from "./types"

/*
 * Sample data for QA previews (ANALYTICS_FIXTURES=1): a believable month of
 * traffic on the RantAI sites, and fifteen tracked posts made from Studio's
 * own wall templates (with their real headlines). Every number comes from a
 * seeded hash of (site, source, day),
 * so a page shows the same numbers on every load, and the range always ends
 * today (WIB) so the preview looks current.
 *
 * Two corners of this sample world show the designed empty states without
 * any switch:
 * - `?site=llmops`: the LLMOps site has no snippet yet, so nothing was
 *   collected there (`hasData: false`, the page's empty state);
 * - `?source=threads`: Threads brings visitors, but no tracked link was
 *   ever made for Threads (the "No tracked posts yet" state).
 */

const DAY_MS = 86_400_000
const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const

/** Days since 1970-01-01 of a `YYYY-MM-DD` day. */
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS)
const dayString = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10)

/** Today in Jakarta, as a day number. */
function today(): number {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
  return dayNumber(parts)
}

/** A stable 0–1 value for a key (FNV-1a, then a mulberry32 round). */
function noise(...keys: (string | number)[]): number {
  let h = 2166136261
  for (const ch of keys.join("|")) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  let t = (h + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), 1 | t)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// ---------------------------------------------------------------- the sites

interface SiteModel {
  /** Traffic relative to rantai.dev. */
  weight: number
  /** False: the snippet is not on the site yet, so nothing is collected. */
  live: boolean
  /** Where visits land, as shares. */
  pages: Record<string, number>
  /** Pageviews per visit. */
  depth: number
}

const SITE_MODEL: Record<SiteId, SiteModel> = {
  rantai: { weight: 1, live: true, depth: 1.84, pages: { "/": 0.46, "/products": 0.16, "/blog": 0.14, "/services": 0.12, "/academy": 0.07, "/contact": 0.05 } },
  agents: { weight: 0.58, live: true, depth: 1.62, pages: { "/": 0.58, "/docs": 0.24, "/docs/quickstart": 0.18 } },
  claw: { weight: 0.74, live: true, depth: 1.57, pages: { "/": 0.6, "/docs/install": 0.27, "/docs": 0.13 } },
  lakehouse: { weight: 0.47, live: true, depth: 1.71, pages: { "/": 0.63, "/docs": 0.25, "/docs/quickstart": 0.12 } },
  llmops: { weight: 0.36, live: false, depth: 1.5, pages: { "/": 0.71, "/docs": 0.29 } },
}

/** Visitors per day from each source for a site of weight 1, and visits per visitor. */
const SOURCE_MODEL: Record<SourceId, { base: number; visits: number; social: boolean }> = {
  instagram: { base: 2.2, visits: 1.12, social: true },
  linkedin: { base: 3.1, visits: 1.16, social: true },
  x: { base: 1.6, visits: 1.1, social: true },
  threads: { base: 0.8, visits: 1.1, social: true },
  youtube: { base: 1.2, visits: 1.21, social: true },
  search: { base: 41, visits: 1.24, social: false },
  direct: { base: 24, visits: 1.52, social: false },
  other: { base: 6.5, visits: 1.18, social: false },
}

const isSocial = (s: SourceId) => SOURCE_MODEL[s].social

/** Visitors a site got from a source on a day, without the tracked posts. */
function baseVisitors(site: SiteId, source: SourceId, day: number, todayN: number): number {
  const m = SITE_MODEL[site]
  if (!m.live || day > todayN) return 0
  const dow = (((day + 4) % 7) + 7) % 7 // 1970-01-01 was a Thursday
  const weekend = dow === 0 || dow === 6 ? 0.68 : 1
  const trend = 0.86 + 0.12 * Math.sin(day / 23) + 0.05 * Math.sin(day / 7.3)
  const partial = day === todayN ? 0.55 : 1 // today is still going
  return Math.round(SOURCE_MODEL[source].base * m.weight * weekend * trend * partial * (0.74 + noise(site, source, day) * 0.52))
}

// ---------------------------------------------------------------- the tracked posts

interface FixturePost {
  code: string
  /** Index into DESIGNS, or null for a design deleted since. */
  design: number | null
  platform: LinkPlatform
  site: SiteId
  /** Days before today it was shared. */
  ago: number
  peak: number
  /** How fast its visitors fall off, in days. */
  tau: number
  landing: string
  /** Pages its visitors went to, as shares of its visits. */
  pages: Record<string, number>
}

const DESIGNS: { template: TemplateId; brand: BrandId; format: string; bg?: Design["style"]["bg"] }[] = [
  { template: "product", brand: "agents", format: "instagram-portrait" },
  { template: "terminal", brand: "claw", format: "instagram-story" },
  { template: "statement", brand: "claw", format: "youtube-thumbnail" },
  { template: "statement", brand: "lakehouse", format: "linkedin-post" },
  { template: "announce", brand: "lakehouse", format: "instagram-portrait" },
  { template: "product", brand: "rantai", format: "linkedin-post" },
  { template: "announce", brand: "rantai", format: "x-post", bg: "light" },
  { template: "statement", brand: "claw", format: "x-post", bg: "dark" },
  { template: "announce", brand: "agents", format: "linkedin-post" },
  { template: "product", brand: "claw", format: "instagram-portrait", bg: "pale" },
  { template: "statement", brand: "agents", format: "youtube-thumbnail", bg: "dark" },
]

const designId = (i: number) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`

const POSTS: FixturePost[] = [
  { code: "k3vq", design: 0, platform: "instagram", site: "agents", ago: 8, peak: 214, tau: 2.2, landing: "/", pages: { "/": 0.62, "/docs/quickstart": 0.27, "/docs": 0.11 } },
  { code: "r8wd", design: 0, platform: "linkedin", site: "agents", ago: 7, peak: 167, tau: 3.1, landing: "/docs/quickstart", pages: { "/docs/quickstart": 0.54, "/docs": 0.29, "/": 0.17 } },
  { code: "m2zt", design: 1, platform: "instagram", site: "claw", ago: 5, peak: 131, tau: 0.9, landing: "/docs/install", pages: { "/docs/install": 0.71, "/": 0.29 } },
  { code: "y6hn", design: 2, platform: "youtube", site: "claw", ago: 20, peak: 58, tau: 9, landing: "/docs/install", pages: { "/docs/install": 0.66, "/": 0.34 } },
  { code: "d4pk", design: 3, platform: "linkedin", site: "lakehouse", ago: 14, peak: 143, tau: 2.6, landing: "/", pages: { "/": 0.69, "/docs": 0.21, "/docs/quickstart": 0.1 } },
  { code: "g7ck", design: 4, platform: "instagram", site: "lakehouse", ago: 3, peak: 96, tau: 1.8, landing: "/", pages: { "/": 0.81, "/docs": 0.19 } },
  { code: "a3mr", design: 5, platform: "linkedin", site: "rantai", ago: 23, peak: 188, tau: 2.4, landing: "/products", pages: { "/products": 0.55, "/": 0.31, "/services": 0.14 } },
  { code: "f2xs", design: 6, platform: "x", site: "rantai", ago: 17, peak: 72, tau: 1.2, landing: "/services", pages: { "/services": 0.61, "/": 0.24, "/contact": 0.15 } },
  { code: "f9qe", design: 6, platform: "instagram", site: "rantai", ago: 16, peak: 84, tau: 1.6, landing: "/services", pages: { "/services": 0.57, "/": 0.31, "/contact": 0.12 } },
  { code: "s3wp", design: null, platform: "linkedin", site: "lakehouse", ago: 55, peak: 121, tau: 2.3, landing: "/", pages: { "/": 0.72, "/docs": 0.28 } },
  { code: "c8hu", design: 7, platform: "x", site: "claw", ago: 42, peak: 64, tau: 1.3, landing: "/", pages: { "/": 0.74, "/docs/install": 0.26 } },
  { code: "h4ad", design: 8, platform: "linkedin", site: "agents", ago: 68, peak: 76, tau: 2.1, landing: "/", pages: { "/": 0.8, "/docs": 0.2 } },
  { code: "n6je", design: 5, platform: "x", site: "rantai", ago: 104, peak: 152, tau: 2.2, landing: "/products", pages: { "/products": 0.6, "/": 0.4 } },
  { code: "p5tb", design: 9, platform: "instagram", site: "claw", ago: 1, peak: 88, tau: 1.5, landing: "/", pages: { "/": 0.68, "/docs/install": 0.32 } },
  { code: "w7yc", design: 10, platform: "youtube", site: "agents", ago: 11, peak: 47, tau: 6, landing: "/docs", pages: { "/docs": 0.58, "/": 0.42 } },
]

const siteHost = (site: SiteId) => SITES.find((s) => s.id === site)!.host

/** A tracked post's visitors on a day. */
function postVisitors(p: FixturePost, day: number, todayN: number): number {
  const shared = todayN - p.ago
  const t = day - shared
  if (t < 0 || t > 45 || day > todayN || !SITE_MODEL[p.site].live) return 0
  const r = noise(p.code, day)
  const curve = t === 0 ? 0.82 : Math.exp(-(t - 0.7) / p.tau)
  const partial = day === todayN ? 0.55 : 1
  const v = p.peak * 0.55 * curve * partial * (0.82 + r * 0.36)
  if (v < 0.7) return t < 20 && r < 0.25 ? 1 : 0
  return Math.round(v)
}

function linkOf(p: FixturePost, todayN: number): TrackedLink {
  const shared = todayN - p.ago
  // Made mid-morning in Jakarta (03:00 UTC) on the day it was shared.
  const createdAt = new Date(shared * DAY_MS + (3 * 60 + Math.round(noise(p.code, "t") * 300)) * 60_000).toISOString()
  return {
    code: p.code,
    designId: p.design === null ? null : designId(p.design),
    platform: p.platform,
    targetUrl: `https://${siteHost(p.site)}${p.landing === "/" ? "/" : p.landing}`,
    shortUrl: `https://www.rantai.dev/s/${p.code}`,
    createdAt,
  }
}

function designNameOf(p: FixturePost): string | null {
  if (p.design === null) return null
  const d = DESIGNS[p.design]
  const short = getBrand(d.brand).name.replace(/^RantAI (?=\S)/, "")
  return `${enStudio.templates[d.template]} · ${short}`
}

// ---------------------------------------------------------------- aggregation

interface Window {
  todayN: number
  start: number
  end: number
  sites: SiteId[]
  sources: SourceId[]
}

function windowOf(filter: AnalyticsFilter, shift = 0): Window {
  const todayN = today()
  const n = RANGE_DAYS[filter.range] ?? 30
  const end = todayN - shift * n
  return {
    todayN,
    start: end - n + 1,
    end,
    sites: filter.site === "all" ? SITES.map((s) => s.id) : [filter.site],
    sources: filter.source === "all" ? [...SOURCES] : [filter.source],
  }
}

const zeroSources = (): BySource => Object.fromEntries(SOURCES.map((s) => [s, 0])) as BySource

const postsIn = (w: Window) => POSTS.filter((p) => w.sites.includes(p.site) && w.sources.includes(p.platform))

/** Visitors by source for some sites over the window, posts included. */
function bySource(w: Window, sites = w.sites, from = w.start, to = w.end): BySource {
  const out = zeroSources()
  const posts = postsIn(w).filter((p) => sites.includes(p.site))
  for (const src of w.sources) {
    let v = 0
    for (let d = from; d <= to; d++) {
      for (const s of sites) v += baseVisitors(s, src, d, w.todayN)
      for (const p of posts) if (p.platform === src) v += postVisitors(p, d, w.todayN)
    }
    out[src] = v
  }
  return out
}

const sum = (b: BySource) => SOURCES.reduce((a, s) => a + b[s], 0)
const socialOf = (b: BySource) => SOURCES.filter(isSocial).reduce((a, s) => a + b[s], 0)
const visitsOf = (b: BySource) => Math.round(SOURCES.reduce((a, s) => a + b[s] * SOURCE_MODEL[s].visits, 0))

function postRow(p: FixturePost, w: Window): TrackedPostRow {
  let visitors = 0
  for (let d = w.start; d <= w.end; d++) visitors += postVisitors(p, d, w.todayN)
  const shared = w.todayN - p.ago
  const first14: number[] = []
  for (let d = shared; d < shared + 14; d++) first14.push(postVisitors(p, d, w.todayN))
  return {
    link: linkOf(p, w.todayN),
    designName: designNameOf(p),
    site: p.site,
    visitors,
    visits: Math.round(visitors * SOURCE_MODEL[p.platform].visits),
    topLandingPath: p.landing,
    first14,
  }
}

function postRows(w: Window): TrackedPostRow[] {
  return postsIn(w)
    .map((p) => postRow(p, w))
    .filter((r) => r.visitors > 0)
    .sort((a, b) => b.visitors - a.visitors || a.link.code.localeCompare(b.link.code))
}

function pagesOf(site: SiteId, w: Window, visits: number, rows: TrackedPostRow[]): PageRow[] {
  const m = SITE_MODEL[site]
  const map = new Map<string, number>()
  for (const [path, share] of Object.entries(m.pages)) map.set(path, visits * share)
  // The posts' visitors went on to other pages; that shifts the mix a little.
  for (const r of rows) {
    if (r.site !== site) continue
    const p = POSTS.find((x) => x.code === r.link.code)!
    for (const [path, share] of Object.entries(p.pages)) map.set(path, (map.get(path) ?? 0) + r.visits * share * 0.2)
  }
  return [...map.entries()]
    .map(([path, v]) => ({
      site,
      path,
      visits: Math.round(v),
      pageviews: Math.round(v * m.depth * (0.92 + noise(site, path, w.end) * 0.16)),
    }))
    .filter((r) => r.visits > 0)
    .sort((a, b) => b.visits - a.visits)
}

function siteRows(w: Window, rows: TrackedPostRow[]): SiteRow[] {
  const prev = { ...w, start: w.start - (w.end - w.start + 1), end: w.start - 1 }
  return w.sites
    .filter((s) => SITE_MODEL[s].live)
    .map((site) => {
      const mix = bySource(w, [site])
      const visitors = sum(mix)
      const before = sum(bySource(prev, [site]))
      const visits = visitsOf(mix)
      const spark: number[] = []
      for (let d = w.start; d <= w.end; d++) spark.push(sum(bySource(w, [site], d, d)))
      return {
        site,
        visitors,
        visits,
        changePct: before ? Math.round(((visitors - before) / before) * 1000) / 10 : null,
        sourceMix: mix,
        socialShare: visitors ? socialOf(mix) / visitors : 0,
        spark,
        topPages: pagesOf(site, w, visits, rows).slice(0, 6),
      }
    })
    .filter((r) => r.visitors > 0)
    .sort((a, b) => b.visitors - a.visitors)
}

const hasData = (w: Window) => w.sites.some((s) => SITE_MODEL[s].live)

// ---------------------------------------------------------------- the contract

export function fixtureOverview(filter: AnalyticsFilter): Overview {
  const w = windowOf(filter)
  const prev = windowOf(filter, 1)
  const live = hasData(w)
  const days: DayPoint[] = []
  const posts = postsIn(w)
  for (let d = w.start; d <= w.end; d++) {
    const visitors = live ? bySource(w, w.sites, d, d) : zeroSources()
    days.push({ day: dayString(d), visitors, shared: live ? posts.filter((p) => w.todayN - p.ago === d).map((p) => p.code) : [] })
  }
  if (!live) {
    return {
      filter,
      from: dayString(w.start),
      to: dayString(w.end),
      totals: { visitors: 0, visits: 0, pageviews: 0, socialVisitors: 0, trackedVisitors: 0, previous: null },
      days,
      posts: [],
      trackedPostCount: 0,
      sites: [],
      untrackedSocialVisitors: 0,
      hasData: false,
    }
  }
  const cur = bySource(w)
  const before = bySource(prev)
  const rows = postRows(w)
  const sites = siteRows(w, rows)
  const trackedVisitors = rows.reduce((a, r) => a + r.visitors, 0)
  const visits = visitsOf(cur)
  const pageviews = sites.reduce((a, s) => a + Math.round(s.visits * SITE_MODEL[s.site].depth), 0)
  return {
    filter,
    from: dayString(w.start),
    to: dayString(w.end),
    totals: {
      visitors: sum(cur),
      visits,
      pageviews,
      socialVisitors: socialOf(cur),
      trackedVisitors,
      previous: sum(before) ? { visitors: sum(before), visits: visitsOf(before), socialVisitors: socialOf(before) } : null,
    },
    days,
    posts: rows.slice(0, 10),
    trackedPostCount: rows.length,
    sites,
    untrackedSocialVisitors: Math.max(0, socialOf(cur) - trackedVisitors),
    hasData: true,
  }
}

export function fixturePosts(filter: AnalyticsFilter): TrackedPostRow[] {
  return postRows(windowOf(filter))
}

export function fixtureSites(filter: AnalyticsFilter): SiteRow[] {
  const w = windowOf(filter)
  return hasData(w) ? siteRows(w, postRows(w)) : []
}

export function fixturePostDetail(code: string, filter: AnalyticsFilter): PostDetail | null {
  const p = POSTS.find((x) => x.code === code)
  if (!p || !SITE_MODEL[p.site].live) return null
  const w = windowOf(filter)
  const row = postRow(p, w)
  const shared = w.todayN - p.ago
  const days: PostDetail["days"] = []
  let total = 0
  let last7 = 0
  for (let d = shared; d <= w.todayN; d++) {
    const v = postVisitors(p, d, w.todayN)
    days.push({ day: dayString(d), visitors: v })
    total += v
    if (d > w.todayN - 7) last7 += v
  }
  const totalVisits = Math.round(total * SOURCE_MODEL[p.platform].visits)
  const landingPages = Object.entries(p.pages)
    .map(([path, share]) => ({ path, visits: Math.round(totalVisits * share) }))
    .filter((x) => x.visits > 0)
    .sort((a, b) => b.visits - a.visits)
  return { row, days, last7, landingPages }
}

/**
 * The Studio designs the sample links were made from, built from Studio's own
 * templates (so the thumbnails are live posts). Unknown ids are left out.
 */
export function fixtureDesigns(ids: string[]): Record<string, Design> {
  const captions = studioCaptions()
  const out: Record<string, Design> = {}
  DESIGNS.forEach((spec, i) => {
    const id = designId(i)
    if (!ids.includes(id)) return
    const d = newDesign(spec.template, spec.brand, spec.format, captions)
    d.id = id
    d.name = designNameOf(POSTS.find((p) => p.design === i)!) ?? ""
    if (spec.bg) d.style = { ...d.style, bg: spec.bg }
    out[id] = d
  })
  return out
}

/** Test hook: the sample's codes and the day it treats as today. */
export const FIXTURE_CODES = POSTS.map((p) => p.code)
export { dayNumber as fixtureDayNumber, today as fixtureToday }
