import {
  RANGES,
  SITES,
  SOURCES,
  type AnalyticsFilter,
  type RangeId,
  type SiteId,
  type SourceId,
} from "@/lib/analytics/types"

/*
 * The Analytics pages' filter lives in the URL (`?site=&source=&range=`), so a
 * view can be linked. Anything unknown falls back to the default, and the
 * defaults are left out of the URL.
 */

export const DEFAULT_FILTER: AnalyticsFilter = { site: "all", source: "all", range: "30d" }

/** How many days a range covers. */
export const RANGE_DAYS: Readonly<Record<RangeId, number>> = { "7d": 7, "30d": 30, "90d": 90 }

type Params = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export const isSiteId = (v: unknown): v is SiteId => typeof v === "string" && SITES.some((s) => s.id === v)
export const isSourceId = (v: unknown): v is SourceId => typeof v === "string" && (SOURCES as readonly string[]).includes(v)
export const isRangeId = (v: unknown): v is RangeId => typeof v === "string" && (RANGES as readonly string[]).includes(v)

/** The filter a page's search params ask for, with safe defaults. */
export function parseFilter(params: Params): AnalyticsFilter {
  const site = first(params.site)
  const source = first(params.source)
  const range = first(params.range)
  return {
    site: isSiteId(site) ? site : "all",
    source: isSourceId(source) ? source : "all",
    range: isRangeId(range) ? range : DEFAULT_FILTER.range,
  }
}

/** A tracked link's code as it can appear in `?post=`: 4–6 lowercase letters and digits. */
export function parsePostCode(params: Params): string | null {
  const code = first(params.post)
  return typeof code === "string" && /^[a-z0-9]{4,6}$/.test(code) ? code : null
}

/** The raw `?post=` value, whatever it is (so the drawer knows the server has answered for it). */
export function rawPostParam(params: Params): string | null {
  return first(params.post) ?? null
}

/**
 * What the post drawer shows: the post (from the list or the details), a
 * placeholder while the server has not answered for this code yet, or "not
 * tracked" once it has answered without one (an unknown or malformed code).
 */
export function drawerView(opts: { code: string | null; hasRow: boolean; answeredFor: string | null }): "closed" | "post" | "loading" | "missing" {
  if (opts.code === null) return "closed"
  if (opts.hasRow) return "post"
  return opts.answeredFor === opts.code ? "missing" : "loading"
}

/** The query string for a filter (defaults left out), plus any extra params; "" when empty. */
export function filterQuery(filter: AnalyticsFilter, extra: Record<string, string | null | undefined> = {}): string {
  const q = new URLSearchParams()
  if (filter.site !== "all") q.set("site", filter.site)
  if (filter.source !== "all") q.set("source", filter.source)
  if (filter.range !== DEFAULT_FILTER.range) q.set("range", filter.range)
  for (const [k, v] of Object.entries(extra)) if (v) q.set(k, v)
  const s = q.toString()
  return s ? `?${s}` : ""
}

/** The change from `previous` to `current` in percent; null without a base. */
export function changePct(current: number, previous: number | null | undefined): number | null {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

/** A `YYYY-MM-DD` WIB day as a Date at noon WIB, safe to format in Asia/Jakarta. */
export const dayDate = (day: string) => new Date(`${day}T12:00:00+07:00`)
