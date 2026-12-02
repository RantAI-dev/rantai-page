import { describe, expect, it } from "vitest"

import { classify, isBot, originMatchesSite, sourceOfReferrerHost } from "@/lib/analytics/classify"
import { normalizePath, parseBeacon } from "@/lib/analytics/collect"
import { addDays, rangeOf, wibDay } from "@/lib/analytics/day"
import type { SiteId } from "@/lib/analytics/types"
import { visitorId } from "@/lib/analytics/visitor"

describe("source classification", () => {
  it.each([
    ["instagram.com", "instagram"],
    ["l.instagram.com", "instagram"],
    ["www.linkedin.com", "linkedin"],
    ["lnkd.in", "linkedin"],
    ["t.co", "x"],
    ["x.com", "x"],
    ["mobile.twitter.com", "x"],
    ["www.threads.net", "threads"],
    ["threads.com", "threads"],
    ["m.youtube.com", "youtube"],
    ["youtu.be", "youtube"],
    ["www.google.com", "search"],
    ["www.google.co.id", "search"],
    ["bing.com", "search"],
    ["duckduckgo.com", "search"],
    ["search.yahoo.com", "search"],
    ["yandex.ru", "search"],
    ["www.ecosia.org", "search"],
    ["www.baidu.com", "search"],
    ["agents.rantai.dev", "other"],
    ["notinstagram.com", "other"],
    ["instagram.com.evil.io", "other"],
  ])("%s -> %s", (host, source) => {
    expect(sourceOfReferrerHost(host)).toBe(source)
  })

  it("an empty referrer is direct, utm_source wins over the referrer", () => {
    expect(classify({ site: "agents", referrer: "" })).toEqual({ entry: true, source: "direct" })
    expect(classify({ site: "agents", referrer: "https://l.instagram.com/?u=x" })).toEqual({ entry: true, source: "instagram" })
    expect(classify({ site: "agents", referrer: "", utmSource: "LinkedIn" })).toEqual({ entry: true, source: "linkedin" })
    expect(classify({ site: "agents", referrer: "https://www.google.com/", utmSource: "twitter" })).toEqual({ entry: true, source: "x" })
    // An unknown utm_source falls back to the referrer.
    expect(classify({ site: "agents", referrer: "https://www.google.com/", utmSource: "newsletter" }).source).toBe("search")
  })

  it("other RantAI sites are `other`, and a click inside the site is not an entry", () => {
    expect(classify({ site: "agents", referrer: "https://www.rantai.dev/" })).toEqual({ entry: true, source: "other" })
    expect(classify({ site: "agents", referrer: "https://agents.rantai.dev/pricing" }).entry).toBe(false)
    expect(classify({ site: "rantai", referrer: "https://rantai.dev/" }).entry).toBe(false)
    expect(classify({ site: "rantai", referrer: "https://www.rantai.dev/blog" }).entry).toBe(false)
  })

  it("pages after the first of a load (no referrer sent) are never entries", () => {
    expect(classify({ site: "claw", referrer: undefined }).entry).toBe(false)
  })

  it("bad referrers do not throw", () => {
    expect(classify({ site: "claw", referrer: "not a url" })).toEqual({ entry: true, source: "direct" })
  })
})

describe("origin and bots", () => {
  it("accepts only the site's own https origin (rantai.dev also on the apex)", () => {
    expect(originMatchesSite("https://agents.rantai.dev", "agents")).toBe(true)
    expect(originMatchesSite("https://agents.rantai.dev", "claw")).toBe(false)
    expect(originMatchesSite("https://rantai.dev", "rantai")).toBe(true)
    expect(originMatchesSite("https://www.rantai.dev", "rantai")).toBe(true)
    expect(originMatchesSite("http://agents.rantai.dev", "agents")).toBe(false)
    expect(originMatchesSite("https://agents.rantai.dev:8443", "agents")).toBe(false)
    expect(originMatchesSite("https://evil.example", "agents")).toBe(false)
    expect(originMatchesSite(null, "agents")).toBe(false)
    expect(originMatchesSite("garbage", "agents")).toBe(false)
  })

  it("flags bots and missing user agents", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true)
    expect(isBot("Mozilla/5.0 Chrome-Lighthouse")).toBe(true)
    expect(isBot("curl/8.0.1 (x86_64)")).toBe(true)
    expect(isBot(null)).toBe(true)
    expect(isBot("")).toBe(true)
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1")).toBe(false)
  })
})

describe("beacon parsing", () => {
  it("normalises paths", () => {
    expect(normalizePath("/a/b/?x=1#y")).toBe("/a/b")
    expect(normalizePath("/")).toBe("/")
    expect(normalizePath("//")).toBe("/")
    expect(normalizePath("/a|b")).toBe("/a%7Cb")
    expect(normalizePath("no-slash")).toBeNull()
    expect(normalizePath("/" + "x".repeat(500))).toHaveLength(200)
  })

  it("rejects bad input", () => {
    expect(parseBeacon("not json")).toBeNull()
    expect(parseBeacon(JSON.stringify({ s: "nope", p: "/" }))).toBeNull()
    expect(parseBeacon(JSON.stringify({ s: "agents", p: "x" }))).toBeNull()
    expect(parseBeacon(JSON.stringify({ s: "agents", p: "/", u: ["a"] }))).toBeNull()
    expect(parseBeacon(JSON.stringify({ s: "agents", p: "/", r: "x".repeat(3000) }))).toBeNull()
    expect(parseBeacon("x".repeat(2049))).toBeNull()
    expect(parseBeacon(JSON.stringify({ s: "agents", p: "/pricing?x=1", r: "", u: ["instagram", "k3vqz"] }))).toEqual({
      site: "agents",
      path: "/pricing",
      referrer: "",
      utmSource: "instagram",
      utmCampaign: "k3vqz",
    })
  })
})

describe("WIB days", () => {
  it("a UTC evening is already the next WIB day", () => {
    expect(wibDay(new Date("2026-12-01T16:59:59Z"))).toBe("2026-12-01")
    expect(wibDay(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-02")
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(rangeOf("7d", "2026-12-02")).toEqual({ from: "2026-11-26", to: "2026-12-02", prevFrom: "2026-11-19", prevTo: "2026-11-25" })
  })
})

describe("visitor id", () => {
  const id = (day: string, ip = "1.1.1.1", ua = "UA", site: SiteId = "agents", secret = "s") => visitorId(secret, day, ip, ua, site)
  it("is stable within a day and changes with every ingredient", () => {
    expect(id("2026-12-02")).toBe(id("2026-12-02"))
    expect(id("2026-12-02")).not.toBe(id("2026-12-03"))
    expect(id("2026-12-02")).not.toBe(id("2026-12-02", "2.2.2.2"))
    expect(id("2026-12-02")).not.toBe(id("2026-12-02", "1.1.1.1", "other"))
    expect(id("2026-12-02")).not.toBe(id("2026-12-02", "1.1.1.1", "UA", "claw"))
    expect(id("2026-12-02")).not.toBe(id("2026-12-02", "1.1.1.1", "UA", "agents", "t"))
  })
  it("does not contain the ip", () => {
    expect(id("2026-12-02", "203.0.113.9")).not.toContain("203")
    expect(id("2026-12-02")).toMatch(/^[0-9a-f]{24}$/)
  })
})
