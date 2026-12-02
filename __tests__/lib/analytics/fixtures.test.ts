import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import {
  FIXTURE_CODES,
  fixtureDesigns,
  fixtureOverview,
  fixturePostDetail,
  fixturePosts,
  fixtureSites,
} from "@/lib/analytics/fixtures"
import { RANGES, SITES, SOURCES, type AnalyticsFilter } from "@/lib/analytics/types"

const ALL: AnalyticsFilter = { site: "all", source: "all", range: "30d" }
const DAY = /^\d{4}-\d{2}-\d{2}$/

beforeAll(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-12-02T05:00:00Z"))
})
afterAll(() => vi.useRealTimers())

describe("analytics fixtures", () => {
  it("covers each range with one point per day, ending today in Jakarta", () => {
    for (const range of RANGES) {
      const o = fixtureOverview({ ...ALL, range })
      expect(o.days).toHaveLength({ "7d": 7, "30d": 30, "90d": 90 }[range])
      expect(o.to).toBe("2026-12-02")
      expect(o.days[0].day).toBe(o.from)
      expect(o.days.at(-1)!.day).toBe(o.to)
      for (const d of o.days) {
        expect(d.day).toMatch(DAY)
        expect(Object.keys(d.visitors).sort()).toEqual([...SOURCES].sort())
      }
    }
  })

  it("adds up: totals match the days, social and tracked parts fit inside", () => {
    const o = fixtureOverview(ALL)
    const fromDays = o.days.reduce((a, d) => a + SOURCES.reduce((b, s) => b + d.visitors[s], 0), 0)
    expect(o.totals.visitors).toBe(fromDays)
    expect(o.totals.visits).toBeGreaterThan(o.totals.visitors)
    expect(o.totals.pageviews).toBeGreaterThan(o.totals.visits)
    expect(o.totals.socialVisitors).toBeLessThan(o.totals.visitors)
    expect(o.totals.trackedVisitors).toBeLessThanOrEqual(o.totals.socialVisitors)
    expect(o.untrackedSocialVisitors).toBe(o.totals.socialVisitors - o.totals.trackedVisitors)
    expect(o.totals.previous).not.toBeNull()
    expect(o.hasData).toBe(true)
  })

  it("lists up to ten posts, most visitors first, with real codes and 14-day curves", () => {
    const o = fixtureOverview(ALL)
    expect(o.posts.length).toBeGreaterThan(0)
    expect(o.posts.length).toBeLessThanOrEqual(10)
    expect(o.trackedPostCount).toBe(fixturePosts(ALL).length)
    for (let i = 1; i < o.posts.length; i++) expect(o.posts[i - 1].visitors).toBeGreaterThanOrEqual(o.posts[i].visitors)
    for (const r of o.posts) {
      expect(FIXTURE_CODES).toContain(r.link.code)
      expect(r.link.shortUrl).toBe(`https://www.rantai.dev/s/${r.link.code}`)
      expect(r.link.targetUrl).toMatch(/^https:\/\/[a-z.]*rantai\.dev\//)
      expect(r.first14).toHaveLength(14)
      expect(Number.isNaN(Date.parse(r.link.createdAt))).toBe(false)
    }
  })

  it("is the same on every call", () => {
    expect(fixtureOverview(ALL)).toEqual(fixtureOverview(ALL))
  })

  it("narrows to a site and a source", () => {
    const o = fixtureOverview({ site: "claw", source: "instagram", range: "30d" })
    expect(o.sites.map((s) => s.site)).toEqual(["claw"])
    for (const d of o.days) for (const s of SOURCES) if (s !== "instagram") expect(d.visitors[s]).toBe(0)
    for (const r of o.posts) {
      expect(r.site).toBe("claw")
      expect(r.link.platform).toBe("instagram")
    }
    expect(o.totals.socialVisitors).toBe(o.totals.visitors)
  })

  it("shows the empty states: LLMOps has no data, Threads has no tracked posts", () => {
    const empty = fixtureOverview({ ...ALL, site: "llmops" })
    expect(empty.hasData).toBe(false)
    expect(empty.posts).toEqual([])
    expect(empty.totals.previous).toBeNull()
    expect(fixtureSites({ ...ALL, site: "llmops" })).toEqual([])
    const threads = fixtureOverview({ ...ALL, source: "threads" })
    expect(threads.hasData).toBe(true)
    expect(threads.totals.visitors).toBeGreaterThan(0)
    expect(threads.trackedPostCount).toBe(0)
  })

  it("gives sites their mix, sparkline and pages", () => {
    const sites = fixtureSites(ALL)
    expect(sites.map((s) => s.site).sort()).toEqual(SITES.filter((s) => s.id !== "llmops").map((s) => s.id).sort())
    for (const s of sites) {
      expect(s.spark).toHaveLength(30)
      expect(SOURCES.reduce((a, k) => a + s.sourceMix[k], 0)).toBe(s.visitors)
      expect(s.socialShare).toBeGreaterThan(0)
      expect(s.socialShare).toBeLessThan(1)
      expect(s.topPages.length).toBeGreaterThan(0)
      expect(s.topPages.every((p) => p.site === s.site && p.path.startsWith("/"))).toBe(true)
    }
  })

  it("details a post and returns null for an unknown code", () => {
    const d = fixturePostDetail("k3vq", ALL)!
    expect(d.row.link.code).toBe("k3vq")
    expect(d.days[0].day).toBe(d.row.link.createdAt.slice(0, 10))
    expect(d.days.at(-1)!.day).toBe("2026-12-02")
    expect(d.last7).toBeLessThanOrEqual(d.days.reduce((a, x) => a + x.visitors, 0))
    expect(d.landingPages[0].visits).toBeGreaterThan(0)
    expect(fixturePostDetail("zzzz", ALL)).toBeNull()
  })

  it("builds the Studio designs the links were made for", () => {
    const ids = [...new Set(fixturePosts({ ...ALL, range: "90d" }).map((r) => r.link.designId).filter((x): x is string => x !== null))]
    const designs = fixtureDesigns(ids)
    expect(Object.keys(designs).sort()).toEqual(ids.sort())
    for (const id of ids) expect(designs[id].slots.headline.length + (designs[id].slides?.[0].headline.length ?? 0)).toBeGreaterThan(0)
    expect(fixtureDesigns(["nope"])).toEqual({})
  })
})
