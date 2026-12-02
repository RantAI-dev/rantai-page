/*
 * Analytics, step 1: where visitors to the five RantAI sites come from, and
 * which Studio post brought them. This file is the contract between the data
 * side (collector, rollup, queries) and the CMS pages: both build against it.
 * See plans/analytics.md.
 */

export const SITES = [
  { id: "rantai", host: "www.rantai.dev", label: "rantai.dev", brand: "rantai" },
  { id: "agents", host: "agents.rantai.dev", label: "agents.rantai.dev", brand: "agents" },
  { id: "claw", host: "claw.rantai.dev", label: "claw.rantai.dev", brand: "claw" },
  { id: "lakehouse", host: "lakehouse.rantai.dev", label: "lakehouse.rantai.dev", brand: "lakehouse" },
  { id: "llmops", host: "llmops.rantai.dev", label: "llmops.rantai.dev", brand: "llmops" },
] as const

export type SiteId = (typeof SITES)[number]["id"]

/** Where a visit came from. Social platforms first, in legend order. */
export const SOURCES = ["instagram", "linkedin", "x", "threads", "youtube", "search", "direct", "other"] as const
export type SourceId = (typeof SOURCES)[number]

/** The platforms a tracked link can be made for (a subset of the sources). */
export const LINK_PLATFORMS = ["instagram", "linkedin", "x", "threads", "youtube"] as const
export type LinkPlatform = (typeof LINK_PLATFORMS)[number]

export const RANGES = ["7d", "30d", "90d"] as const
export type RangeId = (typeof RANGES)[number]

export interface AnalyticsFilter {
  site: SiteId | "all"
  source: SourceId | "all"
  range: RangeId
}

/** A calendar day in Asia/Jakarta, `YYYY-MM-DD`. Every day in the CMS is a WIB day. */
export type Day = string

export type BySource = Record<SourceId, number>

/** One day of the chart: visitors per source, and the tracked links first shared that day. */
export interface DayPoint {
  day: Day
  visitors: BySource
  /** Codes of tracked links created that day (the dots under the axis). */
  shared: string[]
}

export interface Totals {
  /** Unique visitors per day, summed over the range (a person on two days counts twice). */
  visitors: number
  /** Visits: pageviews that entered the site from outside it. */
  visits: number
  pageviews: number
  /** Visitors whose source is a social platform. */
  socialVisitors: number
  /** Visitors who came through a tracked link. */
  trackedVisitors: number
  /** The same numbers for the range before, for the change arrows; null when there is no data then. */
  previous: { visitors: number; visits: number; socialVisitors: number } | null
}

export interface TrackedLink {
  code: string
  /** The Studio design it was made for; null when that design was deleted. */
  designId: string | null
  platform: LinkPlatform
  /** Where the short link leads, without the UTM tags. */
  targetUrl: string
  /** `https://www.rantai.dev/s/<code>` */
  shortUrl: string
  createdAt: string
}

/** A tracked post in the posts table. */
export interface TrackedPostRow {
  link: TrackedLink
  /** The design's name, or null when the design was deleted. */
  designName: string | null
  /** The site the link leads to. */
  site: SiteId
  visitors: number
  visits: number
  /** The page most of its visits landed on. */
  topLandingPath: string | null
  /** Visitors per day for the 14 days from the day it was shared (zeros after today). */
  first14: number[]
}

export interface SiteRow {
  site: SiteId
  visitors: number
  visits: number
  /** Change in visitors against the range before, in percent; null without data then. */
  changePct: number | null
  sourceMix: BySource
  /** Social visitors as a share of all visitors, 0–1. */
  socialShare: number
  /** Visitors per day over the range, for the sparkline. */
  spark: number[]
  topPages: PageRow[]
}

export interface PageRow {
  site: SiteId
  path: string
  pageviews: number
  visits: number
}

export interface Overview {
  filter: AnalyticsFilter
  /** First and last day of the range. */
  from: Day
  to: Day
  totals: Totals
  days: DayPoint[]
  /** The best tracked posts in the range, most visitors first (up to 10). */
  posts: TrackedPostRow[]
  /** How many tracked posts had visitors in the range. */
  trackedPostCount: number
  sites: SiteRow[]
  /** Social visitors who came without a tracked link. */
  untrackedSocialVisitors: number
  /** False when nothing has been collected yet (the empty state). */
  hasData: boolean
}

export interface PostDetail {
  row: TrackedPostRow
  /** Visitors per day since it was shared, up to today. */
  days: { day: Day; visitors: number }[]
  /** Visitors in the last 7 days. */
  last7: number
  landingPages: { path: string; visits: number }[]
}
