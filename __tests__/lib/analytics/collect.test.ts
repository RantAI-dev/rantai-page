import { describe, expect, it } from "vitest"

import { collect, type CollectRequest } from "@/lib/analytics/collect"
import { KEY_TTL_SECONDS, MAX_PAGEVIEWS_PER_VISITOR, MAX_PATHS_PER_SITE, keys } from "@/lib/analytics/keys"
import { createMemoryRedis } from "@/lib/analytics/redis-memory"
import { SECRET, UA, beaconBody } from "./helpers"

const NOW = new Date("2026-12-02T03:00:00Z") // 10:00 WIB
const DAY = "2026-12-02"

function req(over: Partial<CollectRequest> & { beacon?: Parameters<typeof beaconBody>[0] } = {}): CollectRequest {
  const { beacon, ...rest } = over
  return {
    body: beaconBody(beacon ?? { s: "agents", p: "/", r: "" }),
    origin: "https://agents.rantai.dev",
    userAgent: UA,
    ip: "203.0.113.5",
    now: NOW,
    secret: SECRET,
    ...rest,
  }
}

describe("collect", () => {
  it("counts an entry pageview with the plan's keys", async () => {
    const r = createMemoryRedis()
    expect(await collect(r, req({ beacon: { s: "agents", p: "/pricing", r: "https://l.instagram.com/", u: ["instagram", "k3vqz"] } }))).toBe("counted")
    expect(r.hash(keys.pages(DAY))).toEqual({ "agents|/pricing": 1 })
    expect(r.hash(keys.entries(DAY))).toEqual({ "agents|instagram|k3vqz|/pricing": 1 })
    expect(r.count(keys.visitors(DAY, "agents"))).toBe(1)
    expect(r.count(keys.visitorsBySource(DAY, "agents", "instagram"))).toBe(1)
    expect(r.count(keys.campaign(DAY, "k3vqz"))).toBe(1)
    // Every key it made has a TTL.
    for (const k of r.keys()) expect(r.ttls.get(k), k).toBe(KEY_TTL_SECONDS)
  })

  it("an inner page (no referrer sent) is a pageview but not a visit; a bad campaign is dropped", async () => {
    const r = createMemoryRedis()
    await collect(r, req({ beacon: { s: "agents", p: "/a" } }))
    await collect(r, req({ beacon: { s: "agents", p: "/b", r: "", u: ["linkedin", "https://evil"] } }))
    expect(r.hash(keys.pages(DAY))).toEqual({ "agents|/a": 1, "agents|/b": 1 })
    expect(r.hash(keys.entries(DAY))).toEqual({ "agents|linkedin|-|/b": 1 })
    expect(r.keys().some((k) => k.includes(":c:"))).toBe(false)
  })

  it("rejects without writing: bots, wrong or missing origin, bad site, oversize body", async () => {
    const r = createMemoryRedis()
    expect(await collect(r, req({ userAgent: "Googlebot/2.1" }))).toBe("rejected")
    expect(await collect(r, req({ origin: "https://claw.rantai.dev" }))).toBe("rejected")
    expect(await collect(r, req({ origin: null }))).toBe("rejected")
    expect(await collect(r, req({ body: beaconBody({ s: "nope", p: "/" }) }))).toBe("rejected")
    expect(await collect(r, req({ body: "x".repeat(3000) }))).toBe("rejected")
    expect(r.stats.commands).toBe(0)
  })

  it("the rantai.dev apex origin is accepted", async () => {
    const r = createMemoryRedis()
    expect(await collect(r, req({ origin: "https://rantai.dev", beacon: { s: "rantai", p: "/", r: "" } }))).toBe("counted")
  })

  it("counts a visitor once per day in the HyperLogLogs, and a new day starts fresh", async () => {
    const r = createMemoryRedis()
    for (let i = 0; i < 3; i++) await collect(r, req({ beacon: { s: "agents", p: `/p${i}` } }))
    expect(r.count(keys.visitors(DAY, "agents"))).toBe(1)
    await collect(r, req({ ip: "198.51.100.7", beacon: { s: "agents", p: "/p0" } }))
    expect(r.count(keys.visitors(DAY, "agents"))).toBe(2)
    await collect(r, req({ now: new Date("2026-12-02T20:00:00Z"), beacon: { s: "agents", p: "/p0" } })) // 03:00 WIB next day
    expect(r.count(keys.visitors("2026-12-03", "agents"))).toBe(1)
  })

  it("stops counting a visitor past the daily cap", async () => {
    const r = createMemoryRedis()
    for (let i = 0; i < MAX_PAGEVIEWS_PER_VISITOR + 5; i++) await collect(r, req({ beacon: { s: "agents", p: "/same" } }))
    expect(r.hash(keys.pages(DAY))["agents|/same"]).toBe(MAX_PAGEVIEWS_PER_VISITOR)
  })

  it("moves paths beyond the per-site cap into `other`", async () => {
    const r = createMemoryRedis()
    for (let i = 0; i < MAX_PATHS_PER_SITE + 3; i++) {
      // Each call is a different visitor, so the abuse cap is not what stops it.
      await collect(r, req({ ip: `10.0.${i >> 8}.${i & 255}`, beacon: { s: "agents", p: `/page-${i}` } }))
    }
    const pages = r.hash(keys.pages(DAY))
    expect(Object.keys(pages)).toHaveLength(MAX_PATHS_PER_SITE + 1)
    expect(pages["agents|other"]).toBe(3)
  }, 30_000)

  it("uses about 3 Redis commands per repeat pageview, 5 per entry, and EXPIREs only for new keys", async () => {
    const r = createMemoryRedis()
    await collect(r, req({ beacon: { s: "agents", p: "/", r: "" } })) // first ever: creates keys
    const base = r.stats.commands
    await collect(r, req({ beacon: { s: "agents", p: "/" } })) // repeat page, same visitor
    expect(r.stats.commands - base).toBe(3)
    await collect(r, req({ beacon: { s: "agents", p: "/", r: "https://www.google.com/" } })) // first search entry: new keys
    const b2 = r.stats.commands
    await collect(r, req({ beacon: { s: "agents", p: "/", r: "https://www.google.com/" } })) // same visitor and entry again
    expect(r.stats.commands - b2).toBe(5)
    const b3 = r.stats.commands
    await collect(r, req({ ip: "9.9.9.9", beacon: { s: "agents", p: "/", r: "" } })) // new visitor, direct entry
    // 1 cap + 4 writes + the EXPIREs and counters for what it created
    expect(r.stats.commands - b3).toBeLessThanOrEqual(9)
  })
})
