import { describe, expect, it } from "vitest"

import { bannedWord, checkDesign, type Measurement } from "@/lib/brand/studio/checks"
import { newDesign } from "@/lib/brand/studio/templates"

const captions = {}
const rect = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })

function measured(slots: Measurement["slots"], visualScale: number | null = null): Measurement {
  return { slots, visualScale }
}

describe("studio checks", () => {
  it("passes a post that fits", () => {
    const d = newDesign("announce", "llmops", "instagram-square", captions)
    const m = measured([
      { slot: "headline", rect: rect(72, 200, 800, 180), lines: 2 },
      { slot: "sub", rect: rect(72, 420, 700, 80), lines: 2 },
      { slot: "logo", rect: rect(72, 888, 400, 120) },
    ])
    expect(checkDesign(d, m)).toEqual([])
  })

  it("flags a headline over its lines, and an empty one", () => {
    const d = newDesign("announce", "llmops", "instagram-square", captions)
    expect(checkDesign(d, measured([{ slot: "headline", rect: rect(72, 72, 800, 300), lines: 3 }])).map((w) => w.kind)).toEqual(["headlineLines"])
    expect(checkDesign(d, measured([{ slot: "headline", rect: rect(72, 72, 800, 90), empty: true }])).map((w) => w.kind)).toEqual(["headlineEmpty"])
  })

  it("allows three lines when the text sits beside the visual", () => {
    const d = newDesign("product", "agents", "linkedin-post", captions)
    expect(checkDesign(d, measured([{ slot: "headline", rect: rect(56, 100, 500, 160), lines: 3 }]))).toEqual([])
  })

  it("flags text in a story's profile bar, with the zone to shade", () => {
    const d = newDesign("product", "agents", "instagram-story", captions)
    const w = checkDesign(d, measured([{ slot: "logo", rect: rect(72, 120, 400, 120) }]))
    expect(w).toHaveLength(1)
    expect(w[0]).toMatchObject({ kind: "zone", values: { part: "logo", zone: "Profile bar" } })
    expect(w[0].zone?.label).toBe("Profile bar")
  })

  it("flags text past the safe margin, a squeezed visual and a banned word", () => {
    const d = newDesign("product", "agents", "instagram-portrait", captions)
    d.slots.headline = "Unlock your team"
    const w = checkDesign(d, measured([{ slot: "headline", rect: rect(72, 72, 1000, 90), lines: 1 }], 0.4))
    expect(w.map((x) => x.kind)).toEqual(["safe", "visualSmall", "voice"])
    expect(w[1].values.percent).toBe(40)
    expect(w[2].values.word).toBe("unlock")
  })

  it("offers the darker sub line when contrast is low, and stops once applied", () => {
    const d = newDesign("announce", "rantai", "instagram-square", captions)
    d.style.bg = "grey"
    const sub = { slot: "sub", rect: rect(72, 300, 600, 40), lines: 1 }
    const w = checkDesign(d, measured([sub]))
    expect(w.map((x) => x.kind)).toEqual(["contrast"])
    expect(w[0].fix).toBe("subStrong")
    d.style.subStrong = true
    expect(checkDesign(d, measured([sub]))).toEqual([])
  })

  it("finds banned words in carousel slides", () => {
    const d = newDesign("carousel", "lakehouse", "linkedin-carousel", captions)
    d.slides![2].sub = "A seamless refresh"
    expect(bannedWord(d)).toBe("seamless")
  })
})
