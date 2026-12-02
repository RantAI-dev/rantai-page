import { NextRequest } from "next/server"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { createMemoryRedis, type MemoryRedis } from "@/lib/analytics/redis-memory"
import type { AnalyticsDb } from "@/lib/analytics/links"
import { UA, addDesign, createTestDb } from "../lib/analytics/helpers"

const h = vi.hoisted(() => ({
  session: { email: "a@b.c" } as { email: string } | null,
  db: null as unknown as AnalyticsDb,
  redis: null as unknown,
  revalidateTag: vi.fn(),
  lookups: 0,
}))

vi.mock("@/lib/auth", () => ({ getSession: async () => h.session }))
vi.mock("@/lib/db", () => ({ db: new Proxy({}, { get: (_t, p) => (h.db as never)[p] }) }))
vi.mock("@/lib/analytics/redis", async (orig) => ({ ...(await orig<typeof import("@/lib/analytics/redis")>()), getRedis: () => h.redis }))
vi.mock("next/cache", () => ({
  revalidateTag: h.revalidateTag,
  // Run the function; a real cache would remember it.
  unstable_cache: (fn: () => unknown) => () => {
    h.lookups++
    return fn()
  },
}))

import { OPTIONS, POST as collectPOST } from "@/app/api/collect/route"
import { GET as redirectGET } from "@/app/s/[code]/route"
import { GET as cronGET } from "@/app/api/cron/analytics-rollup/route"
import { GET as linksGET, POST as linksPOST } from "@/app/api/admin/analytics/links/route"

vi.setConfig({ testTimeout: 30_000, hookTimeout: 60_000 })
let client: Awaited<ReturnType<typeof createTestDb>>["client"]
let redis: MemoryRedis
let designId: string

beforeAll(async () => {
  const test = await createTestDb()
  h.db = test.db
  client = test.client
})

beforeEach(async () => {
  process.env.JWT_SECRET = "test-secret-test-secret"
  process.env.CRON_SECRET = "cron-secret"
  designId = await addDesign(client, "Post", "claw")
  redis = createMemoryRedis()
  h.redis = redis
  h.session = { email: "a@b.c" }
  h.lookups = 0
  h.revalidateTag.mockClear()
})

const beacon = (body: unknown, headers: Record<string, string> = {}) =>
  collectPOST(
    new Request("http://x/api/collect", {
      method: "POST",
      headers: { origin: "https://agents.rantai.dev", "user-agent": UA, "x-forwarded-for": "5.5.5.5", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }) as never
  )

describe("POST /api/collect", () => {
  it("answers 204 and counts a valid beacon, with CORS for the sender's origin only", async () => {
    const res = await beacon({ s: "agents", p: "/", r: "" })
    expect(res.status).toBe(204)
    expect(res.headers.get("access-control-allow-origin")).toBe("https://agents.rantai.dev")
    expect(redis.keys().some((k) => k.endsWith(":pv"))).toBe(true)
  })

  it("answers 204 to everything else without writing, and without CORS for strangers", async () => {
    const bad = await beacon({ s: "agents", p: "/" }, { origin: "https://evil.example" })
    expect(bad.status).toBe(204)
    expect(bad.headers.get("access-control-allow-origin")).toBeNull()
    expect((await beacon("not json")).status).toBe(204)
    expect((await beacon({ s: "agents", p: "/" }, { "user-agent": "Googlebot/2.1" })).status).toBe(204)
    expect((await beacon("x".repeat(5000), { "content-length": "5000" })).status).toBe(204)
    expect(redis.keys()).toEqual([])
  })

  it("never fails the visitor when Redis does", async () => {
    h.redis = { run: async () => { throw new Error("redis down") } }
    expect((await beacon({ s: "agents", p: "/", r: "" })).status).toBe(204)
  })

  it("does nothing without Redis", async () => {
    h.redis = null
    expect((await beacon({ s: "agents", p: "/", r: "" })).status).toBe(204)
  })

  it("answers the preflight for the five origins only", () => {
    const ok = OPTIONS(new Request("http://x", { method: "OPTIONS", headers: { origin: "https://claw.rantai.dev" } }) as never)
    expect(ok.status).toBe(204)
    expect(ok.headers.get("access-control-allow-methods")).toContain("POST")
    expect(OPTIONS(new Request("http://x", { method: "OPTIONS", headers: { origin: "https://evil.example" } }) as never).headers.get("access-control-allow-origin")).toBeNull()
  })
})

describe("/api/admin/analytics/links", () => {
  const post = (body: unknown) =>
    linksPOST(new Request("http://x/api/admin/analytics/links", { method: "POST", body: JSON.stringify(body) }) as never)

  it("needs a session", async () => {
    h.session = null
    expect((await post({ designId, platform: "instagram" })).status).toBe(401)
    expect((await linksGET(new NextRequest(`http://x/?designId=${designId}`) as never)).status).toBe(401)
  })

  it("creates a link with the design's brand site as target, then returns the same one", async () => {
    const res = await post({ designId, platform: "instagram" })
    expect(res.status).toBe(201)
    const link = await res.json()
    expect(link).toMatchObject({ designId, platform: "instagram", targetUrl: "https://claw.rantai.dev/" })
    expect(link.shortUrl).toBe(`https://www.rantai.dev/s/${link.code}`)
    expect(h.revalidateTag).toHaveBeenCalledWith(`link:${link.code}`, { expire: 0 })

    const again = await post({ designId, platform: "instagram" })
    expect(again.status).toBe(200)
    expect((await again.json()).code).toBe(link.code)

    const list = await (await linksGET(new NextRequest(`http://x/?designId=${designId}`) as never)).json()
    expect(list).toHaveLength(1)
  })

  it("refuses bad input, foreign targets and unknown designs", async () => {
    expect((await post({ designId: "nope", platform: "instagram" })).status).toBe(400)
    expect((await post({ designId, platform: "tiktok" })).status).toBe(400)
    expect((await post({ designId, platform: "x", targetUrl: "https://evil.example/" })).status).toBe(400)
    expect((await post({ designId, platform: "x", targetUrl: "http://claw.rantai.dev/" })).status).toBe(400)
    expect((await post({ designId: "00000000-0000-4000-8000-000000000000", platform: "x" })).status).toBe(404)
    expect((await linksGET(new NextRequest("http://x/") as never)).status).toBe(400)
  })

  it("accepts a target on another RantAI site", async () => {
    const res = await post({ designId, platform: "linkedin", targetUrl: "https://lakehouse.rantai.dev/pricing" })
    expect((await res.json()).targetUrl).toBe("https://lakehouse.rantai.dev/pricing")
  })
})

describe("GET /s/[code]", () => {
  const go = (code: string) => redirectGET(new Request(`http://localhost:3000/s/${code}`) as never, { params: Promise.resolve({ code }) })

  it("redirects a known code with the UTM tags", async () => {
    const link = await (await linksPOST(new Request("http://x", { method: "POST", body: JSON.stringify({ designId, platform: "threads" }) }) as never)).json()
    const res = await go(link.code)
    expect(res.status).toBe(302)
    expect(res.headers.get("location")).toBe(`https://claw.rantai.dev/?utm_source=threads&utm_medium=social&utm_campaign=${link.code}`)
  })

  it("sends unknown and malformed codes to the not-found page; malformed ones skip the lookup", async () => {
    const unknown = await go("zzzzz")
    expect(unknown.status).toBe(302)
    expect(new URL(unknown.headers.get("location")!).pathname).toBe("/link-not-found")
    expect(h.lookups).toBe(0) // Redis knows no such code: no Neon read, nothing cached
    for (const bad of ["ab", "ABCDE", "toolongcode", "..%2f"]) {
      expect(new URL((await go(bad)).headers.get("location")!).pathname).toBe("/link-not-found")
    }
    expect(h.lookups).toBe(0)
  })

  it("without Redis an unknown code falls back to the cached database lookup", async () => {
    h.redis = null
    const res = await go("zzzzz")
    expect(new URL(res.headers.get("location")!).pathname).toBe("/link-not-found")
    expect(h.lookups).toBe(1)
  })

  it("a known code is looked up once through the cache; a Redis outage falls back to the database", async () => {
    const link = await (await linksPOST(new Request("http://x", { method: "POST", body: JSON.stringify({ designId, platform: "x" }) }) as never)).json()
    expect(await redis.run([["SISMEMBER", "a:links", link.code]])).toEqual([1])
    expect((await go(link.code)).status).toBe(302)
    expect(h.lookups).toBe(1)
    h.redis = { run: async () => { throw new Error("down") } }
    expect((await go(link.code)).headers.get("location")).toContain("utm_campaign=" + link.code)
  })
})

describe("GET /api/cron/analytics-rollup", () => {
  const run = (auth?: string) => cronGET(new Request("http://x", { headers: auth ? { authorization: auth } : {} }) as never)

  it("is closed without the CRON_SECRET", async () => {
    expect((await run()).status).toBe(401)
    expect((await run("Bearer nope")).status).toBe(401)
    delete process.env.CRON_SECRET
    expect((await run("Bearer undefined")).status).toBe(401)
  })

  it("rolls up and reports the days", async () => {
    await beacon({ s: "agents", p: "/", r: "" })
    expect((await run("Bearer cron-secret")).status).toBe(200)
    h.redis = null
    expect(await (await run("Bearer cron-secret")).json()).toEqual({ skipped: "Redis is not configured" })
  })
})
