import { z } from "zod"

import { classify, isBot, isSiteId, originMatchesSite } from "./classify"
import { wibDay } from "./day"
import {
  KEY_TTL_SECONDS,
  MAX_PAGEVIEWS_PER_VISITOR,
  MAX_PATHS_PER_SITE,
  MAX_PATH_LENGTH,
  OTHER_PATH,
  keys,
  safeField,
} from "./keys"
import { LINK_CODE_RE } from "./link-code"
import { asNumber, type Cmd, type RedisExec } from "./redis"
import type { SiteId } from "./types"
import { visitorId } from "./visitor"

export const MAX_BODY_BYTES = 2048

/** What `public/a.js` sends. `r` is only there on the first page of a load. */
const beaconSchema = z.object({
  s: z.string().max(20),
  p: z.string().max(2000),
  r: z.string().max(2000).optional(),
  u: z.tuple([z.string().max(100), z.string().max(100)]).optional(),
})

export interface Beacon {
  site: SiteId
  path: string
  referrer: string | undefined
  utmSource: string | undefined
  utmCampaign: string | undefined
}

export function parseBeacon(text: string): Beacon | null {
  if (text.length > MAX_BODY_BYTES) return null
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return null
  }
  const parsed = beaconSchema.safeParse(json)
  if (!parsed.success || !isSiteId(parsed.data.s)) return null
  const path = normalizePath(parsed.data.p)
  if (!path) return null
  return {
    site: parsed.data.s,
    path,
    referrer: parsed.data.r,
    utmSource: parsed.data.u?.[0],
    utmCampaign: parsed.data.u?.[1],
  }
}

/** `/a/b/?x=1#y` -> `/a/b`; null when it is not a path. */
export function normalizePath(raw: string): string | null {
  if (!raw.startsWith("/")) return null
  let p = raw.replace(/[?#].*$/, "").replace(/[\u0000-\u001f\u007f]/g, "")
  if (p.length > 1) p = p.replace(/\/+$/, "") || "/"
  return safeField(p.slice(0, MAX_PATH_LENGTH))
}

export type CollectResult = "counted" | "capped" | "rejected"

export interface CollectRequest {
  body: string
  origin: string | null
  userAgent: string | null
  ip: string
  now: Date
  secret: string
}

/**
 * Counts one pageview in Redis; every refusal is silent (the route answers
 * 204 either way). Commands per pageview, in steady state: 1 (abuse cap) +
 * 2 (pageviews, visitors) + 2 on entries, +1 with a tracked campaign. EXPIREs
 * are only sent when a write created something new.
 */
export async function collect(redis: RedisExec, req: CollectRequest): Promise<CollectResult> {
  if (isBot(req.userAgent)) return "rejected"
  const beacon = parseBeacon(req.body)
  if (!beacon || !originMatchesSite(req.origin, beacon.site)) return "rejected"

  const { site, path } = beacon
  const day = wibDay(req.now)
  const vid = visitorId(req.secret, day, req.ip, req.userAgent ?? "", site)

  // 1. The abuse cap. A visitor past it is dropped before anything else is written.
  const [hitsRaw] = await redis.run([["HINCRBY", keys.rate(day), vid.slice(0, 12), 1]])
  const hits = asNumber(hitsRaw)
  if (hits > MAX_PAGEVIEWS_PER_VISITOR) return "capped"

  const { entry, source } = classify({ site, referrer: beacon.referrer, utmSource: beacon.utmSource })
  const campaign = entry && beacon.utmCampaign && LINK_CODE_RE.test(beacon.utmCampaign) ? beacon.utmCampaign : ""

  const pageField = `${site}|${path}`
  const entryField = `${site}|${source}|${campaign || "-"}|${path}`
  const cmds: Cmd[] = [
    ["HINCRBY", keys.pages(day), pageField, 1],
    ["PFADD", keys.visitors(day, site), vid],
  ]
  if (entry) {
    cmds.push(
      ["HINCRBY", keys.entries(day), entryField, 1],
      ["PFADD", keys.visitorsBySource(day, site, source), vid]
    )
    if (campaign) cmds.push(["PFADD", keys.campaign(day, campaign), vid])
  }
  const res = await redis.run(cmds)

  // 2. Anything this pageview created gets a TTL, and new paths count towards the cap.
  const isNewPage = asNumber(res[0]) === 1
  const isNewVisitor = asNumber(res[1]) === 1
  const isNewEntry = entry && asNumber(res[2]) === 1
  const isNewSourceVisitor = entry && asNumber(res[3]) === 1
  const isNewCampaignVisitor = entry && !!campaign && asNumber(res[4]) === 1

  const follow: Cmd[] = []
  if (hits === 1) follow.push(["EXPIRE", keys.rate(day), KEY_TTL_SECONDS])
  if (isNewPage) {
    follow.push(
      ["EXPIRE", keys.pages(day), KEY_TTL_SECONDS],
      ["INCR", keys.newPages(day, site)],
      ["EXPIRE", keys.newPages(day, site), KEY_TTL_SECONDS]
    )
  }
  if (isNewVisitor) follow.push(["EXPIRE", keys.visitors(day, site), KEY_TTL_SECONDS])
  if (isNewEntry) {
    follow.push(
      ["EXPIRE", keys.entries(day), KEY_TTL_SECONDS],
      ["INCR", keys.newEntries(day, site)],
      ["EXPIRE", keys.newEntries(day, site), KEY_TTL_SECONDS]
    )
  }
  if (isNewSourceVisitor) follow.push(["EXPIRE", keys.visitorsBySource(day, site, source), KEY_TTL_SECONDS])
  if (isNewCampaignVisitor) follow.push(["EXPIRE", keys.campaign(day, campaign), KEY_TTL_SECONDS])
  if (follow.length === 0) return "counted"

  const out = await redis.run(follow)

  // 3. Over the cap of distinct paths: move this one into `other`.
  const fix: Cmd[] = []
  let i = hits === 1 ? 1 : 0
  if (isNewPage) {
    if (asNumber(out[i + 1]) > MAX_PATHS_PER_SITE) {
      fix.push(["HDEL", keys.pages(day), pageField], ["HINCRBY", keys.pages(day), `${site}|${OTHER_PATH}`, 1])
    }
    i += 3
  }
  if (isNewVisitor) i += 1
  if (isNewEntry && asNumber(out[i + 1]) > MAX_PATHS_PER_SITE) {
    fix.push(
      ["HDEL", keys.entries(day), entryField],
      ["HINCRBY", keys.entries(day), `${site}|${source}|${campaign || "-"}|${OTHER_PATH}`, 1]
    )
  }
  if (fix.length) await redis.run(fix)
  return "counted"
}
