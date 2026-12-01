import { describe, expect, it } from "vitest"

import { llmsFull, pageMarkdown, skillMd } from "@/lib/brand/docs"
import { brandT } from "@/lib/brand/pages"
import {
  DEFAULT_GUIDE_BRAND,
  examplesFor,
  isBrandId,
  patternsFor,
  resolveGuideBrand,
  videosFor,
  withGuideBrand,
} from "@/lib/brand/selection"
import { BRANDS, getBrand } from "@/lib/brand/tokens"
import en from "@/messages/en/brand.json"

const t = brandT(en)

describe("the guide's brand", () => {
  it("takes the URL first, then the remembered choice, then RantAI", () => {
    expect(resolveGuideBrand("claw", "agents")).toBe("claw")
    expect(resolveGuideBrand(["llmops", "claw"], null)).toBe("llmops")
    expect(resolveGuideBrand(undefined, "agents")).toBe("agents")
    expect(resolveGuideBrand("nope", "lakehouse")).toBe("lakehouse")
    expect(resolveGuideBrand("nope", "also-nope")).toBe(DEFAULT_GUIDE_BRAND)
    expect(resolveGuideBrand(null, undefined)).toBe("rantai")
    expect(isBrandId("agents")).toBe(true)
    expect(isBrandId("Agents")).toBe(false)
  })

  it("keeps the brand on guide links", () => {
    expect(withGuideBrand("/admin/brand/logos", "claw")).toBe("/admin/brand/logos?brand=claw")
    expect(withGuideBrand("/admin/brand/logos.md?lang=id", "claw")).toBe("/admin/brand/logos.md?lang=id&brand=claw")
    expect(withGuideBrand("/admin/brand#files", "agents")).toBe("/admin/brand?brand=agents#files")
    expect(withGuideBrand("/admin/brand", undefined)).toBe("/admin/brand")
  })

  it("gives each brand only its own patterns, posts and videos", () => {
    for (const b of BRANDS) {
      expect(patternsFor(b.id).length, b.id).toBeGreaterThanOrEqual(5)
      expect(patternsFor(b.id).every((p) => p.brand === b.id)).toBe(true)
      expect(examplesFor(b.id).length, b.id).toBeGreaterThan(0)
      expect(examplesFor(b.id).every((p) => p.brand === b.id)).toBe(true)
      expect(videosFor(b.id).every((v) => v.brand === b.id)).toBe(true)
    }
    expect(videosFor("rantai").map((v) => v.id)).toEqual(["rantai"])
    expect(videosFor("llmops")).toEqual([])
  })
})

describe("Markdown for one brand", () => {
  it("lists only that brand's colours, logos, patterns and posts", () => {
    const claw = getBrand("claw")
    const others = BRANDS.filter((b) => b.id !== "claw")
    const colors = pageMarkdown("colors", t, "", "claw")
    expect(colors).toContain(`# Colours · ${claw.name}`)
    expect(colors).toContain(claw.accent)
    for (const o of others) expect(colors, o.id).not.toContain(`### ${o.name}\n`)
    const logos = pageMarkdown("logos", t, "", "claw")
    for (const o of others) expect(logos, o.id).not.toContain(`| ${o.name} |`)
    const patterns = pageMarkdown("patterns", t, "", "claw")
    expect(patterns).toContain(t("patterns.rows.names.claw-chat"))
    expect(patterns).not.toContain(t("patterns.rows.names.lakehouse-ripples"))
    const social = pageMarkdown("social", t, "", "lakehouse")
    expect(social).toContain(t("examples.lakehouse-depths.title"))
    expect(social).not.toContain(t("examples.agents-approval.title"))
    expect(pageMarkdown("videos", t, "", "llmops")).toContain(t("videos.none", { name: getBrand("llmops").name }))
  })

  it("keeps the brand on links, and every brand without a brand", () => {
    expect(pageMarkdown("overview", t, "https://x.test", "agents")).toContain("https://x.test/admin/brand/logos.md?brand=agents")
    const all = llmsFull(t)
    for (const b of BRANDS) expect(all).toContain(b.accent)
    const one = llmsFull(t, "", "agents")
    expect(one.startsWith("# RantAI brand guide · RantAI Agents")).toBe(true)
    expect(one).not.toContain(getBrand("llmops").accent)
  })

  it("writes a SKILL.md for one brand", () => {
    const skill = skillMd("", "lakehouse")
    expect(skill).toContain("name: rantai-brand-lakehouse")
    expect(skill).toContain(getBrand("lakehouse").accent)
    expect(skill).not.toContain(getBrand("claw").accent)
    expect(skillMd()).toContain("name: rantai-brand\n")
  })
})
