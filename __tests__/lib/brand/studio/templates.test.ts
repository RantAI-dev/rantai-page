import { describe, expect, it } from "vitest"

import { BANNED_COPY } from "@/lib/brand/examples"
import { NEUTRAL_PATTERNS, NO_BRAND, STUDIO_BRANDS, STUDIO_PATTERNS, patternsOf } from "@/lib/brand/studio/brands"
import { studioCaptions } from "@/lib/brand/studio/captions"
import { BLOG_COVER_ID, STUDIO_FORMATS } from "@/lib/brand/studio/formats"
import { paletteOf } from "@/lib/brand/studio/palette"
import {
  BRAND_ORDER,
  NO_BRAND_CAPTION,
  TEMPLATES,
  TEMPLATE_DEFAULTS,
  TEMPLATE_IDS,
  designSchema,
  exportFormats,
  formatsFor,
  newDesign,
  fromStored,
  newCover,
  rebrand,
  templatesFor,
  toStored,
} from "@/lib/brand/studio/templates"
import { BRANDS } from "@/lib/brand/tokens"

const captions = studioCaptions()

describe("studio templates", () => {
  it("gives every brand at least three templates", () => {
    for (const b of BRAND_ORDER) expect(templatesFor(b).length, b).toBeGreaterThanOrEqual(3)
  })

  it("has defaults for every brand a template lists, in sizes that exist", () => {
    for (const id of TEMPLATE_IDS) {
      const tpl = TEMPLATES[id]
      for (const b of tpl.brands) expect(TEMPLATE_DEFAULTS[id][b], `${id}/${b}`).toBeDefined()
      for (const f of [...(tpl.formats ?? []), ...tpl.wallFormats]) expect(STUDIO_FORMATS.some((x) => x.id === f), f).toBe(true)
      for (const f of tpl.wallFormats) expect(formatsFor(id)).toContain(f)
    }
  })

  it("uses only the brand's own patterns and a caption that exists", () => {
    for (const id of TEMPLATE_IDS) {
      for (const [b, def] of Object.entries(TEMPLATE_DEFAULTS[id])) {
        const p = STUDIO_PATTERNS.find((x) => x.id === def!.pattern)
        expect(p?.brand, `${id}/${b} ${def!.pattern}`).toBe(b)
        expect(captions[def!.caption], `${id}/${b} caption ${def!.caption}`).toBeDefined()
        expect(def!.source.length).toBeGreaterThan(0)
      }
    }
  })

  it("keeps banned words out of every default", () => {
    for (const id of TEMPLATE_IDS) {
      for (const def of Object.values(TEMPLATE_DEFAULTS[id])) {
        const words = [...Object.values(def!.slots), ...(def!.slides ?? []).flatMap((s) => Object.values(s))].join(" ").toLowerCase()
        for (const w of BANNED_COPY) expect(words, w).not.toContain(w)
      }
    }
  })

  it("starts every wall design valid", () => {
    for (const b of STUDIO_BRANDS) {
      for (const id of templatesFor(b)) {
        for (const f of TEMPLATES[id].wallFormats) {
          const d = newDesign(id, b, f, captions)
          const r = designSchema.safeParse({ ...d, name: "x" })
          expect(r.success, `${id}/${b}/${f}: ${r.success ? "" : JSON.stringify(r.error.issues)}`).toBe(true)
          expect(d.caption.en.length).toBeGreaterThan(0)
        }
      }
    }
  })

  it("rejects a pattern from another brand and a size the template lacks", () => {
    const d = newDesign("terminal", "claw", "instagram-story", captions)
    expect(designSchema.safeParse({ ...d, style: { ...d.style, pattern: "agents-hours" } }).success).toBe(false)
    expect(designSchema.safeParse({ ...d, format: "x-post" }).success).toBe(false)
  })

  it("rebrands to the product template when the brand lacks the template, keeping the name and size", () => {
    const d = { ...newDesign("terminal", "claw", "instagram-square", captions), name: "Mine" }
    const r = rebrand(d, "agents", captions)
    expect(r.template).toBe("product")
    expect(r.brand).toBe("agents")
    expect(r.name).toBe("Mine")
    expect(r.id).toBe(d.id)
    expect(r.format).toBe("instagram-square")
  })

  it("exports all sizes except the carousel size for single posts", () => {
    expect(exportFormats({ template: "product" })).not.toContain("linkedin-carousel")
    expect(exportFormats({ template: "carousel" })).toEqual(["instagram-portrait", "instagram-square", "linkedin-carousel"])
  })

  describe("No brand", () => {
    it("offers only the templates that need no product", () => {
      expect(templatesFor(NO_BRAND)).toEqual(["announce", "statement", "cover"])
      for (const id of ["product", "terminal", "carousel", "coverProduct", "coverMark"] as const) expect(TEMPLATES[id].brands).not.toContain(NO_BRAND)
    })

    it("stays out of the brand guide's brands and patterns", () => {
      expect(BRANDS.map((b) => b.id)).not.toContain(NO_BRAND)
      expect(BRAND_ORDER).not.toContain(NO_BRAND)
      expect(patternsOf(NO_BRAND)).toEqual(NEUTRAL_PATTERNS)
      for (const p of NEUTRAL_PATTERNS) expect(p.id.startsWith("none-")).toBe(true)
    })

    it("starts with no site, neutral greys and a caption that names no product", () => {
      for (const id of templatesFor(NO_BRAND)) {
        const d = newDesign(id, NO_BRAND, TEMPLATES[id].wallFormats[0], captions)
        expect(d.slots.url).toBe("")
        expect(d.caption).toEqual(captions[NO_BRAND_CAPTION])
        const words = [d.slots.eyebrow, d.slots.headline, d.slots.sub, d.caption.en, d.caption.id].join(" ").toLowerCase()
        for (const name of ["rantai", "agents", "claw", "lakehouse", "llmops"]) expect(words, name).not.toContain(name)
        expect(["#FFFFFF", "#FAFAFA", "#F5F5F5", "#E5E5E5", "#0A0A0A"]).toContain(paletteOf(d).bg)
      }
    })

    it("is accepted by the API and reopens the same", () => {
      const d = { ...newDesign("cover", NO_BRAND, BLOG_COVER_ID, captions), name: "Essay" }
      const input = designSchema.parse(d)
      const back = fromStored({ id: "0f7c6f0e-0000-4000-8000-000000000001", ...toStored(input) })
      expect(back).toEqual({ ...d, id: "0f7c6f0e-0000-4000-8000-000000000001" })
    })

    it("is rejected with a product template or a brand's pattern", () => {
      const d = newDesign("announce", NO_BRAND, "instagram-square", captions)
      expect(designSchema.safeParse({ ...d, template: "product", style: { ...d.style, visual: "mock" } }).success).toBe(false)
      expect(designSchema.safeParse({ ...d, style: { ...d.style, pattern: "rantai-chain" } }).success).toBe(false)
      const agents = newDesign("announce", "agents", "instagram-square", captions)
      expect(designSchema.safeParse({ ...agents, style: { ...agents.style, pattern: "none-dots" } }).success).toBe(false)
    })

    it("rebrands a product post to an announcement and a product cover to the headline cover", () => {
      expect(rebrand(newDesign("product", "claw", "instagram-portrait", captions), NO_BRAND, captions).template).toBe("announce")
      expect(rebrand(newDesign("coverProduct", "agents", BLOG_COVER_ID, captions), NO_BRAND, captions).template).toBe("cover")
      const back = rebrand(newDesign("statement", NO_BRAND, "instagram-portrait", captions), "lakehouse", captions)
      expect(back.template).toBe("statement")
      expect(back.slots.url).toBe("lakehouse.rantai.dev")
    })

    it("leaves a new blog cover's brand to its topic", () => {
      expect(newCover("Why we test agents", "Agents", captions).brand).toBe("agents")
      expect(newCover("A note on hiring", "", captions).brand).toBe("rantai")
    })
  })
})
