import { and, desc, eq } from "drizzle-orm"
import type { PgDatabase } from "drizzle-orm/pg-core"

import { brandDesigns, trackedLinks } from "@/lib/db/schema"

import { siteOfHost } from "./classify"
import { LINK_CODE_RE, generateCode } from "./link-code"
import { LINK_PLATFORMS, SITES, type LinkPlatform, type SiteId, type TrackedLink } from "./types"

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnalyticsDb = PgDatabase<any, any, any>

export const SHORT_LINK_ORIGIN = "https://www.rantai.dev"

export const isLinkPlatform = (v: unknown): v is LinkPlatform => (LINK_PLATFORMS as readonly string[]).includes(v as string)

export const shortUrl = (code: string) => `${SHORT_LINK_ORIGIN}/s/${code}`

/**
 * The open-redirect guard: a short link may only lead to https on one of the
 * five RantAI hosts. Returns the cleaned URL (no credentials, no port, no
 * fragment), or null.
 */
export function guardTarget(raw: string): string | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null
  if (!siteOfHost(u.hostname)) return null
  u.hash = ""
  return u.toString()
}

/** The site a link leads to; the home site when the URL is not one of ours. */
export function siteOfTarget(targetUrl: string): SiteId {
  try {
    return siteOfHost(new URL(targetUrl).hostname) ?? "rantai"
  } catch {
    return "rantai"
  }
}

/** The target a design's link gets by default: its brand's site, or rantai.dev for No brand. */
export function defaultTarget(brand: string): string {
  const site = SITES.find((s) => s.brand === brand)
  return `https://${site ? site.host : "www.rantai.dev"}/`
}

/** Where `/s/<code>` leads: the target plus the UTM tags, keeping any query it already has. */
export function redirectUrl(link: { code: string; platform: string; targetUrl: string }): string | null {
  const target = guardTarget(link.targetUrl)
  if (!target) return null
  const u = new URL(target)
  u.searchParams.set("utm_source", link.platform)
  u.searchParams.set("utm_medium", "social")
  u.searchParams.set("utm_campaign", link.code)
  return u.toString()
}

type LinkRow = typeof trackedLinks.$inferSelect

export function toTrackedLink(row: LinkRow): TrackedLink {
  return {
    code: row.code,
    designId: row.designId,
    platform: row.platform as LinkPlatform,
    targetUrl: row.targetUrl,
    shortUrl: shortUrl(row.code),
    createdAt: row.createdAt.toISOString(),
  }
}

export async function findLink(db: AnalyticsDb, designId: string, platform: LinkPlatform) {
  const [row] = await db
    .select()
    .from(trackedLinks)
    .where(and(eq(trackedLinks.designId, designId), eq(trackedLinks.platform, platform)))
    .limit(1)
  return row ?? null
}

/**
 * The link for a design on a platform. One per pair: asking again gives the
 * existing one (`created: false`), whatever target is passed.
 */
export async function createLink(
  db: AnalyticsDb,
  input: { designId: string; platform: LinkPlatform; targetUrl: string },
  opts: { newCode?: (length: number) => string } = {}
): Promise<{ link: TrackedLink; created: boolean }> {
  const newCode = opts.newCode ?? ((length) => generateCode(length))
  const existing = await findLink(db, input.designId, input.platform)
  if (existing) return { link: toTrackedLink(existing), created: false }

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = newCode(attempt < 4 ? 5 : 6)
    const [row] = await db
      .insert(trackedLinks)
      .values({ code, designId: input.designId, platform: input.platform, targetUrl: input.targetUrl })
      .onConflictDoNothing()
      .returning()
    if (row) return { link: toTrackedLink(row), created: true }
    // Either another request made this design's link first, or the code was taken.
    const raced = await findLink(db, input.designId, input.platform)
    if (raced) return { link: toTrackedLink(raced), created: false }
  }
  throw new Error("Could not find a free link code")
}

export async function listLinksForDesign(db: AnalyticsDb, designId: string): Promise<TrackedLink[]> {
  const rows = await db
    .select()
    .from(trackedLinks)
    .where(eq(trackedLinks.designId, designId))
    .orderBy(desc(trackedLinks.createdAt))
  return rows.map(toTrackedLink)
}

/** Every link with its design's name, for the queries. */
export async function listAllLinks(db: AnalyticsDb) {
  const rows = await db
    .select({ link: trackedLinks, designName: brandDesigns.name })
    .from(trackedLinks)
    .leftJoin(brandDesigns, eq(brandDesigns.id, trackedLinks.designId))
  return rows.map((r) => ({
    link: toTrackedLink(r.link),
    designName: r.link.designId ? r.designName || null : null,
  }))
}

export async function lookupTarget(db: AnalyticsDb, code: string): Promise<string | null> {
  if (!LINK_CODE_RE.test(code)) return null
  const [row] = await db.select().from(trackedLinks).where(eq(trackedLinks.code, code)).limit(1)
  return row ? redirectUrl(row) : null
}

