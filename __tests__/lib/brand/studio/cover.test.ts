import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Post } from "@/components/admin/studio/post"
import { coverCropChecks } from "@/lib/brand/studio/checks"
import { BLOG_COVER, COVER_CROPS, cropRect } from "@/lib/brand/studio/formats"
import {
  COVER_TEMPLATES,
  brandForTopic,
  designSchema,
  exportFormats,
  formatsFor,
  newCover,
  withTemplate,
} from "@/lib/brand/studio/templates"

describe("blog covers in Studio", () => {
  it("keeps the cover size to the cover templates", () => {
    expect(formatsFor("product")).not.toContain("blog-cover")
    for (const t of COVER_TEMPLATES) {
      expect(formatsFor(t)).toEqual(["blog-cover"])
      expect(exportFormats({ template: t })).toEqual(["blog-cover"])
    }
  })

  it("starts a post's cover from its title and tag, in the brand it names", () => {
    const d = newCover("How RantAI Lakehouse keeps raw data", "Lakehouse", {})
    expect(d).toMatchObject({ template: "cover", format: "blog-cover", brand: "lakehouse", name: "How RantAI Lakehouse keeps raw data" })
    expect(d.slots).toMatchObject({ headline: "How RantAI Lakehouse keeps raw data", eyebrow: "Lakehouse" })
    expect(designSchema.safeParse(d).success).toBe(true)
    expect(newCover("Why we hire engineers", "Company", {}).brand).toBe("rantai")
  })

  it("reads the product a post is about", () => {
    expect(brandForTopic("Agents", "")).toBe("agents")
    expect(brandForTopic("", "Fine-tuning with LLMOps")).toBe("llmops")
    expect(brandForTopic("Tutorial", "RantAI Claw on a Raspberry Pi")).toBe("claw")
    expect(brandForTopic("Engineering", "A day at the office")).toBe("rantai")
  })

  it("switches between cover looks, keeping the words", () => {
    const d = newCover("Title", "Tag", {})
    const p = withTemplate(d, "coverProduct")
    expect(p.style.visual).toBe("mock")
    expect(p.slots.headline).toBe("Title")
    expect(withTemplate(p, "coverMark").style.visual).toBe("none")
  })

  it("draws the no-text cover as the logo alone", () => {
    const d = withTemplate(newCover("Title", "Tag", {}), "coverMark")
    const html = renderToStaticMarkup(createElement(Post, { design: d }))
    expect(html).toContain('data-slot="logo"')
    expect(html).not.toContain('data-slot="headline"')
  })

  it("crops like the site: 16:10 cards, 4:3 phone rows, 1.91:1 link previews", () => {
    expect(cropRect(BLOG_COVER, 16 / 9)).toEqual({ x: 0, y: 0, w: 1920, h: 1080 })
    expect(cropRect(BLOG_COVER, 16 / 10)).toEqual({ x: 96, y: 0, w: 1728, h: 1080 })
    expect(cropRect(BLOG_COVER, 4 / 3)).toEqual({ x: 240, y: 0, w: 1440, h: 1080 })
    const link = cropRect(BLOG_COVER, 1200 / 630)
    expect(link.w).toBe(1920)
    expect(link.y).toBeCloseTo(36, 0)
    // The safe area sits inside every crop.
    for (const c of COVER_CROPS) {
      const r = cropRect(BLOG_COVER, c.width / c.height)
      expect(BLOG_COVER.safe.left).toBeGreaterThanOrEqual(r.x)
      expect(BLOG_COVER.safe.top).toBeGreaterThanOrEqual(r.y)
    }
  })

  it("says what each crop cuts off", () => {
    const d = newCover("Title", "Tag", {})
    const inside = coverCropChecks(d, { slots: [{ slot: "headline", rect: { x: 240, y: 300, w: 1000, h: 260 }, lines: 2 }], visualScale: null })
    expect(inside.every((c) => c.cut.length === 0)).toBe(true)
    const wide = coverCropChecks(d, {
      slots: [
        { slot: "headline", rect: { x: 120, y: 300, w: 1500, h: 260 }, lines: 2 },
        { slot: "logo", rect: { x: 240, y: 20, w: 300, h: 112 } },
      ],
      visualScale: null,
    })
    const by = Object.fromEntries(wide.map((c) => [c.id, c.cut]))
    expect(by.article).toEqual([])
    expect(by.card).toEqual([])
    expect(by.row).toEqual(["headline"])
    expect(by.link).toEqual(["logo"])
  })
})
