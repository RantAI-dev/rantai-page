import { LINK_PLATFORMS, SITES, type LinkPlatform, type SiteId, type SourceId } from "./types"

const SOCIAL_HOSTS: [string, SourceId][] = [
  ["l.instagram.com", "instagram"],
  ["instagram.com", "instagram"],
  ["linkedin.com", "linkedin"],
  ["lnkd.in", "linkedin"],
  ["t.co", "x"],
  ["x.com", "x"],
  ["twitter.com", "x"],
  ["threads.net", "threads"],
  ["threads.com", "threads"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
]

const SEARCH_HOST = new RegExp(
  "^(?:.+\\.)?(?:google\\.[a-z.]{2,6}|bing\\.com|duckduckgo\\.com|yahoo\\.[a-z.]{2,6}|yandex\\.[a-z.]{2,6}|ecosia\\.org|baidu\\.com)$"
)

const hostMatches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

/** The hosts a site is served from (rantai.dev answers on the apex too). */
export function hostsOf(site: SiteId): string[] {
  const host = SITES.find((s) => s.id === site)!.host
  return site === "rantai" ? [host, "rantai.dev"] : [host]
}

/** The site whose host (or apex) this is. */
export function siteOfHost(host: string): SiteId | null {
  const h = host.toLowerCase()
  return SITES.find((s) => hostsOf(s.id).includes(h))?.id ?? null
}

export function isSiteId(value: unknown): value is SiteId {
  return SITES.some((s) => s.id === value)
}

/** Does this `Origin` header belong to the site? */
export function originMatchesSite(origin: string | null, site: SiteId): boolean {
  if (!origin) return false
  try {
    const u = new URL(origin)
    return u.protocol === "https:" && !u.port && hostsOf(site).includes(u.hostname)
  } catch {
    return false
  }
}

/** The platform named by `utm_source`, if it is one of the five we make links for. */
export function platformOfUtm(utmSource: string | undefined): LinkPlatform | null {
  const v = (utmSource ?? "").trim().toLowerCase()
  if (v === "twitter") return "x"
  return (LINK_PLATFORMS as readonly string[]).includes(v) ? (v as LinkPlatform) : null
}

export function sourceOfReferrerHost(host: string): SourceId {
  const h = host.toLowerCase()
  for (const [domain, source] of SOCIAL_HOSTS) if (hostMatches(h, domain)) return source
  if (SEARCH_HOST.test(h)) return "search"
  return "other"
}

export interface Classified {
  /** True when the pageview starts a visit. */
  entry: boolean
  source: SourceId
}

/**
 * `referrer` is undefined for pages after the first of a page load (the
 * script only sends it once), which are never entries. On the first page an
 * empty referrer or one from another host is an entry; a referrer from the
 * site itself is just a click inside it.
 */
export function classify(opts: { site: SiteId; referrer: string | undefined; utmSource?: string }): Classified {
  const { site, referrer } = opts
  if (referrer === undefined) return { entry: false, source: "direct" }

  let host = ""
  if (referrer) {
    try {
      host = new URL(referrer).hostname.toLowerCase()
    } catch {
      host = ""
    }
  }
  if (host && hostsOf(site).includes(host)) return { entry: false, source: "direct" }

  const utm = platformOfUtm(opts.utmSource)
  if (utm) return { entry: true, source: utm }
  if (!host) return { entry: true, source: "direct" }
  return { entry: true, source: sourceOfReferrerHost(host) }
}

const BOT_UA =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|curl|wget|python|node-fetch|axios|go-http|java\/|monitor|pingdom|uptime|phantom|selenium/i

export function isBot(userAgent: string | null): boolean {
  return !userAgent || userAgent.length < 10 || BOT_UA.test(userAgent)
}
