import { describe, expect, it, vi } from "vitest"

import { CODE_ALPHABET, LINK_CODE_RE, generateCode } from "@/lib/analytics/link-code"
import { createLink, defaultTarget, guardTarget, listLinksForDesign, lookupTarget, redirectUrl, shortUrl } from "@/lib/analytics/links"
import { addDesign, createTestDb } from "./helpers"

vi.setConfig({ testTimeout: 30_000, hookTimeout: 60_000 })

describe("open-redirect guard", () => {
  it.each([
    ["https://agents.rantai.dev/", "https://agents.rantai.dev/"],
    ["https://www.rantai.dev/blog?x=1", "https://www.rantai.dev/blog?x=1"],
    ["https://rantai.dev/", "https://rantai.dev/"],
    ["https://lakehouse.rantai.dev/#frag", "https://lakehouse.rantai.dev/"],
  ])("allows %s", (input, out) => expect(guardTarget(input)).toBe(out))

  it.each([
    "http://agents.rantai.dev/",
    "https://evil.example/",
    "https://agents.rantai.dev.evil.example/",
    "https://evil.example/?u=https://agents.rantai.dev/",
    "https://agents.rantai.dev@evil.example/",
    "https://user:pw@agents.rantai.dev/",
    "https://agents.rantai.dev:8443/",
    "https://foo.rantai.dev/",
    "javascript:alert(1)",
    "//evil.example",
    "/relative",
    "",
  ])("refuses %s", (input) => expect(guardTarget(input)).toBeNull())
})

describe("codes and redirects", () => {
  it("generates codes of the right alphabet and length", () => {
    for (let i = 0; i < 200; i++) expect(generateCode()).toMatch(LINK_CODE_RE)
    expect(generateCode(6)).toHaveLength(6)
    expect(CODE_ALPHABET).not.toMatch(/[ilo01]/)
    expect(LINK_CODE_RE.test("abc")).toBe(false)
    expect(LINK_CODE_RE.test("abcdefg")).toBe(false)
    expect(LINK_CODE_RE.test("ABCDE")).toBe(false)
    expect(LINK_CODE_RE.test("ab1de")).toBe(false)
    expect(LINK_CODE_RE.test("../..")).toBe(false)
  })

  it("adds the UTM tags and keeps the query already on the target", () => {
    expect(redirectUrl({ code: "k3vqz", platform: "instagram", targetUrl: "https://agents.rantai.dev/" })).toBe(
      "https://agents.rantai.dev/?utm_source=instagram&utm_medium=social&utm_campaign=k3vqz"
    )
    const u = new URL(redirectUrl({ code: "k3vqz", platform: "x", targetUrl: "https://claw.rantai.dev/docs?lang=id&utm_source=old" })!)
    expect(u.searchParams.get("lang")).toBe("id")
    expect(u.searchParams.get("utm_source")).toBe("x")
    expect(u.searchParams.getAll("utm_source")).toHaveLength(1)
  })

  it("never redirects a stored target that is not ours", () => {
    expect(redirectUrl({ code: "k3vqz", platform: "x", targetUrl: "https://evil.example/" })).toBeNull()
  })

  it("defaults to the brand's site, or rantai.dev for No brand", () => {
    expect(defaultTarget("claw")).toBe("https://claw.rantai.dev/")
    expect(defaultTarget("rantai")).toBe("https://www.rantai.dev/")
    expect(defaultTarget("none")).toBe("https://www.rantai.dev/")
    expect(shortUrl("k3vqz")).toBe("https://www.rantai.dev/s/k3vqz")
  })
})

describe("links in the database", () => {
  it("one link per design per platform; a second ask returns the first", async () => {
    const { db, client } = await createTestDb()
    const design = await addDesign(client, "Post")
    const a = await createLink(db, { designId: design, platform: "instagram", targetUrl: "https://agents.rantai.dev/" })
    const b = await createLink(db, { designId: design, platform: "instagram", targetUrl: "https://claw.rantai.dev/" })
    const c = await createLink(db, { designId: design, platform: "linkedin", targetUrl: "https://agents.rantai.dev/" })
    expect(a.created).toBe(true)
    expect(b).toEqual({ link: a.link, created: false })
    expect(c.created).toBe(true)
    expect(c.link.code).not.toBe(a.link.code)
    expect((await listLinksForDesign(db, design)).map((l) => l.platform).sort()).toEqual(["instagram", "linkedin"])
    expect(a.link).toMatchObject({ designId: design, platform: "instagram", targetUrl: "https://agents.rantai.dev/" })
  })

  it("retries when a code is taken, and a deleted design leaves the link alive", async () => {
    const { db, client } = await createTestDb()
    const d1 = await addDesign(client, "One")
    const d2 = await addDesign(client, "Two")
    const first = await createLink(db, { designId: d1, platform: "x", targetUrl: "https://agents.rantai.dev/" })
    const codes = [first.link.code, first.link.code, "abcde"]
    const second = await createLink(db, { designId: d2, platform: "x", targetUrl: "https://agents.rantai.dev/" }, { newCode: () => codes.shift()! })
    expect(second.link.code).toBe("abcde")

    await client.query("delete from brand_designs where id = $1", [d1])
    expect((await lookupTarget(db, first.link.code))).toContain("utm_campaign=")
    const [row] = (await client.query<{ design_id: string | null }>("select design_id from tracked_links where code = $1", [first.link.code])).rows
    expect(row.design_id).toBeNull()
  })

  it("looks up targets; malformed codes never reach the database", async () => {
    const { db } = await createTestDb()
    expect(await lookupTarget(db, "zzzzz")).toBeNull()
    const boom = new Proxy({}, { get() { throw new Error("db touched") } }) as never
    expect(await lookupTarget(boom, "../etc")).toBeNull()
    expect(await lookupTarget(boom, "ABCDE")).toBeNull()
  })
})
