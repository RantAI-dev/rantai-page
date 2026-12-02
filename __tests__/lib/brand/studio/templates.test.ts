import { describe, expect, it } from "vitest"

import { BANNED_COPY } from "@/lib/brand/examples"
import { PATTERNS } from "@/lib/brand/patterns"
import { STUDIO_FORMATS } from "@/lib/brand/studio/formats"
import {
  BRAND_ORDER,
  TEMPLATES,
  TEMPLATE_DEFAULTS,
  TEMPLATE_IDS,
  designSchema,
  exportFormats,
  formatsFor,
  newDesign,
  rebrand,
  templatesFor,
} from "@/lib/brand/studio/templates"
import en from "@/messages/en/brand.json"

const captions = Object.fromEntries(
  Object.entries(en.examples as unknown as Record<string, { caption?: string }>)
    .filter(([, v]) => typeof v?.caption === "string")
    .map(([k, v]) => [k, { en: v.caption!, id: v.caption! }])
)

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
        const p = PATTERNS.find((x) => x.id === def!.pattern)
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
    for (const b of BRAND_ORDER) {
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
})
