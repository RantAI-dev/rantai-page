import { SITES, SOURCES, type Day, type SiteId, type SourceId } from "./types"

/** Today's counters in Redis. Every key carries its WIB day and a TTL as a safety net. */
export const KEY_TTL_SECONDS = 5 * 86_400
/** The rollup looks this many days back, so a few missed crons lose nothing. */
export const ROLLUP_LOOKBACK_DAYS = 4

/** At most this many pageviews per visitor id per day; the rest are dropped. */
export const MAX_PAGEVIEWS_PER_VISITOR = 300
/** At most this many distinct paths per site per day; the rest count as `other`. */
export const MAX_PATHS_PER_SITE = 2000
export const MAX_PATH_LENGTH = 200
export const OTHER_PATH = "other"

export const keys = {
  /** SET of every tracked link code (no TTL): `/s/<code>` asks it before touching Neon */
  links: () => "a:links",
  /** HASH `site|path` -> pageviews */
  pages: (day: Day) => `a:${day}:pv`,
  /** HASH `site|source|campaign|path` -> visits */
  entries: (day: Day) => `a:${day}:in`,
  /** HASH visitor hash -> pageviews seen (the abuse cap) */
  rate: (day: Day) => `a:${day}:r`,
  /** HLL of a site's visitors */
  visitors: (day: Day, site: SiteId) => `a:${day}:u:${site}`,
  /** HLL of a site's visitors who entered from a source */
  visitorsBySource: (day: Day, site: SiteId, source: SourceId) => `a:${day}:u:${site}|${source}`,
  /** HLL of the visitors a tracked link brought */
  campaign: (day: Day, code: string) => `a:${day}:c:${code}`,
  /** Counters of distinct page / entry fields, for the path cap */
  newPages: (day: Day, site: SiteId) => `a:${day}:np:${site}`,
  newEntries: (day: Day, site: SiteId) => `a:${day}:ne:${site}`,
}

/** Every fixed HLL key of a day, to count or delete. */
export function fixedVisitorKeys(day: Day): { key: string; site: SiteId; source: SourceId | "*" }[] {
  const out: { key: string; site: SiteId; source: SourceId | "*" }[] = []
  for (const { id } of SITES) {
    out.push({ key: keys.visitors(day, id), site: id, source: "*" })
    for (const source of SOURCES) out.push({ key: keys.visitorsBySource(day, id, source), site: id, source })
  }
  return out
}

/** Fields are joined with `|`, so a stray bar in a path must not split them. */
export const safeField = (s: string) => s.replace(/\|/g, "%7C")
