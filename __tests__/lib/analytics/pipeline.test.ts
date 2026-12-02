import { beforeAll, describe, expect, it, vi } from "vitest"
import { eq } from "drizzle-orm"

import { collect, type CollectRequest } from "@/lib/analytics/collect"
import { overview, postDetail, posts, sites, type Deps } from "@/lib/analytics/engine"
import { keys } from "@/lib/analytics/keys"
import { createLink, type AnalyticsDb } from "@/lib/analytics/links"
import { createMemoryRedis } from "@/lib/analytics/redis-memory"
import { rollup } from "@/lib/analytics/rollup"
import { analyticsEntries, analyticsPages, analyticsVisitors } from "@/lib/db/schema"
import type { AnalyticsFilter } from "@/lib/analytics/types"
import { SECRET, UA, addDesign, beaconBody, createTestDb } from "./helpers"

vi.setConfig({ testTimeout: 30_000, hookTimeout: 60_000 })

const ALL: AnalyticsFilter = { site: "all", source: "all", range: "7d" }

const t = new Date("2026-11-30T03:00:00Z") // 10:00 WIB, Mon 30 Nov
function hit(
  redis: ReturnType<typeof createMemoryRedis>,
  ip: string,
  beacon: Parameters<typeof beaconBody>[0],
  at: Date = t
) {
  const site = beacon.s
  const req: CollectRequest = {
    body: beaconBody(beacon),
    origin: site === "rantai" ? "https://www.rantai.dev" : `https://${site}.rantai.dev`,
    userAgent: UA,
    ip,
    now: at,
    secret: SECRET,
  }
  return collect(redis, req)
}

describe("collector -> Redis -> rollup -> Neon -> queries", () => {
  let db: AnalyticsDb
  let designId: string
  let code: string
  const redis = createMemoryRedis()
  const clock = { now: new Date("2026-12-02T03:00:00Z") }
  const deps = (): Deps => ({ db, redis, now: () => clock.now })

  beforeAll(async () => {
    const test = await createTestDb()
    db = test.db
    designId = await addDesign(test.client, "Launch post", "agents")
    ;({ link: { code } } = await createLink(db, { designId, platform: "instagram", targetUrl: "https://agents.rantai.dev/" }))

    await test.client.query("update tracked_links set created_at = '2026-11-30T05:00:00Z' where code = $1", [code])

    // Mon 30 Nov: two people from the tracked Instagram link (one reads two pages), one from Google, one direct.
    await hit(redis, "1.1.1.1", { s: "agents", p: "/", r: "https://l.instagram.com/", u: ["instagram", code] })
    await hit(redis, "1.1.1.1", { s: "agents", p: "/pricing" })
    await hit(redis, "1.1.1.2", { s: "agents", p: "/pricing", r: "https://l.instagram.com/", u: ["instagram", code] })
    await hit(redis, "1.1.1.3", { s: "agents", p: "/", r: "https://www.google.com/" })
    await hit(redis, "1.1.1.4", { s: "claw", p: "/", r: "" })
    // Untracked social, and a click inside the site that is not a visit.
    await hit(redis, "1.1.1.5", { s: "agents", p: "/", r: "https://www.linkedin.com/" })
    await hit(redis, "1.1.1.5", { s: "agents", p: "/", r: "https://agents.rantai.dev/pricing" })
    // Tue 1 Dec: one visitor.
    await hit(redis, "1.1.1.1", { s: "agents", p: "/", r: "" }, new Date("2026-12-01T03:00:00Z"))
    // Wed 2 Dec (today): two visitors from the link.
    await hit(redis, "2.2.2.1", { s: "agents", p: "/pricing", r: "", u: ["instagram", code] }, clock.now)
    await hit(redis, "2.2.2.2", { s: "agents", p: "/", r: "", u: ["instagram", code] }, clock.now)
  })

  it("reads Redis for days not rolled up yet", async () => {
    const o = await overview(deps(), ALL)
    expect(o.hasData).toBe(true)
    const d30 = o.days.find((d) => d.day === "2026-11-30")!
    expect(d30.visitors.instagram).toBe(2)
    expect(d30.visitors.search).toBe(1)
    expect(d30.visitors.linkedin).toBe(1)
    expect(d30.visitors.direct).toBe(1)
    expect(o.days.find((d) => d.day === "2026-12-02")!.visitors.instagram).toBe(2)
    expect(o.days).toHaveLength(7)
  })

  it("rolls the finished days into Neon, deletes their keys, and leaves today alone", async () => {
    const result = await rollup(redis, db, "2026-12-02")
    expect(result.days.map((d) => d.day)).toEqual(["2026-11-30", "2026-12-01"])
    expect(redis.keys().filter((k) => k.startsWith("a:2026-11-30") || k.startsWith("a:2026-12-01"))).toEqual([])
    expect(redis.keys().some((k) => k.startsWith("a:2026-12-02"))).toBe(true)

    const pages = await db.select().from(analyticsPages).where(eq(analyticsPages.day, "2026-11-30"))
    expect(pages.find((p) => p.site === "agents" && p.path === "/pricing")?.pageviews).toBe(2)
    const visitors = await db.select().from(analyticsVisitors).where(eq(analyticsVisitors.day, "2026-11-30"))
    expect(visitors.find((v) => v.site === "agents" && v.source === "*")?.visitors).toBe(4)
    expect(visitors.find((v) => v.site === "agents" && v.source === "instagram")?.visitors).toBe(2)
    const entries = await db.select().from(analyticsEntries).where(eq(analyticsEntries.campaign, code))
    expect(entries.map((e) => [e.day, e.path, e.visits])).toEqual(expect.arrayContaining([["2026-11-30", "/", 1], ["2026-11-30", "/pricing", 1]]))
  })

  it("is idempotent: a second run changes nothing", async () => {
    const before = JSON.stringify([
      await db.select().from(analyticsPages).orderBy(analyticsPages.day, analyticsPages.site, analyticsPages.path),
      await db.select().from(analyticsVisitors).orderBy(analyticsVisitors.day, analyticsVisitors.site, analyticsVisitors.source),
    ])
    expect((await rollup(redis, db, "2026-12-02")).days).toEqual([])
    const after = JSON.stringify([
      await db.select().from(analyticsPages).orderBy(analyticsPages.day, analyticsPages.site, analyticsPages.path),
      await db.select().from(analyticsVisitors).orderBy(analyticsVisitors.day, analyticsVisitors.site, analyticsVisitors.source),
    ])
    expect(after).toBe(before)
  })

  it("re-writing a day (a crash before the delete) replaces the rows instead of adding", async () => {
    const r2 = createMemoryRedis()
    await hit(r2, "9.9.9.9", { s: "claw", p: "/", r: "" }, new Date("2026-11-29T03:00:00Z"))
    // Roll up with a throwing delete the first time: the rows are written, the keys stay.
    const flaky = { run: async (cmds: Parameters<typeof r2.run>[0]) => { if (cmds[0][0] === "DEL") throw new Error("boom"); return r2.run(cmds) } }
    await expect(rollup(flaky, db, "2026-12-02")).rejects.toThrow("boom")
    await rollup(r2, db, "2026-12-02")
    const rows = await db.select().from(analyticsPages).where(eq(analyticsPages.day, "2026-11-29"))
    expect(rows).toHaveLength(1)
    expect(rows[0].pageviews).toBe(1)
  })

  it("overview: Neon days plus today's Redis, with the contract's shapes", async () => {
    const o = await overview(deps(), ALL)
    expect(o.from).toBe("2026-11-26")
    expect(o.to).toBe("2026-12-02")
    // visitors per day summed over the range: 29 Nov (claw 1, from the re-write test) + 30 Nov (agents 4 + claw 1) + 1 Dec (1) + 2 Dec (2)
    expect(o.totals.visitors).toBe(9)
    expect(o.totals.visits).toBe(9) // entries: 29 Nov claw + 2 ig + google + claw + linkedin + 1 Dec + 2 today
    expect(o.totals.socialVisitors).toBe(5) // ig 2 + linkedin 1 + ig 2 today
    expect(o.totals.trackedVisitors).toBe(4)
    expect(o.untrackedSocialVisitors).toBe(1)
    expect(o.totals.previous).toBeNull()
    expect(o.trackedPostCount).toBe(1)
    expect(o.posts[0]).toMatchObject({ designName: "Launch post", site: "agents", visitors: 4, visits: 4 })
    expect(o.posts[0].link.shortUrl).toBe(`https://www.rantai.dev/s/${code}`)
    expect(o.posts[0].first14).toHaveLength(14)
    expect(o.posts[0].first14.slice(0, 4)).toEqual([2, 0, 2, 0]) // from 30 Nov: 2, none on 1 Dec, 2 today
    expect(o.days.find((d) => d.day === "2026-11-30")!.shared).toEqual([code])
    expect(o.days.flatMap((d) => d.shared)).toEqual([code])
    expect(o.sites.map((s) => s.site)).toEqual(["agents", "claw", "rantai", "lakehouse", "llmops"])
    expect(o.sites[0].topPages[0]).toMatchObject({ site: "agents" })
  })

  it("filters by site and by source", async () => {
    const claw = await overview(deps(), { ...ALL, site: "claw" })
    expect(claw.totals.visitors).toBe(2)
    expect(claw.sites.map((s) => s.site)).toEqual(["claw"])
    const ig = await overview(deps(), { ...ALL, source: "instagram" })
    expect(ig.totals.visitors).toBe(4)
    expect(ig.totals.socialVisitors).toBe(4)
    expect(ig.days.find((d) => d.day === "2026-11-30")!.visitors.search).toBe(0)
    expect(ig.posts).toHaveLength(1)
    const li = await overview(deps(), { ...ALL, source: "linkedin" })
    expect(li.posts).toHaveLength(0)
    expect(li.totals.visitors).toBe(1)
  })

  it("posts, sites and the post detail", async () => {
    expect((await posts(deps(), ALL)).map((p) => p.link.code)).toEqual([code])
    const s = await sites(deps(), ALL)
    const agents = s.find((x) => x.site === "agents")!
    expect(agents.visitors).toBe(7)
    expect(agents.sourceMix.instagram).toBe(4)
    expect(agents.socialShare).toBeCloseTo(5 / 7)
    expect(agents.spark).toHaveLength(7)
    expect(agents.topPages[0]).toMatchObject({ path: "/", pageviews: 6 })

    const d = await postDetail({ ...deps(), now: () => clock.now }, code, ALL)
    expect(d).not.toBeNull()
    expect(d!.row.link.code).toBe(code)
    expect(d!.row.topLandingPath).toBeTruthy()
    expect(d!.days.at(-1)!.day).toBe("2026-12-02")
    expect(d!.days.map((x) => x.visitors)).toEqual([2, 0, 2])
    expect(d!.last7).toBe(4)
    expect(d!.landingPages).toEqual([{ path: "/", visits: 2 }, { path: "/pricing", visits: 2 }])
    expect(await postDetail(deps(), "zzzzz", ALL)).toBeNull()
  })

  it("empty database and no Redis: the empty state, not an error", async () => {
    const { db: empty } = await createTestDb()
    const o = await overview({ db: empty, redis: null, now: () => clock.now }, ALL)
    expect(o.hasData).toBe(false)
    expect(o.totals.visitors).toBe(0)
    expect(o.posts).toEqual([])
    expect(o.days).toHaveLength(7)
    expect(o.sites).toHaveLength(5)
  })

  it("keys the collector wrote are all under the day it was received", () => {
    expect(keys.pages("2026-12-02")).toBe("a:2026-12-02:pv")
  })
})
