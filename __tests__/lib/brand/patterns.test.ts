import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import {
  PATTERNS,
  PATTERN_SIZE,
  getPattern,
  getPatternById,
  lossCurvePoints,
  patternFiles,
  patternPosterSvg,
  patternTileSvg,
} from "@/lib/brand/patterns"
import { BRANDS, CORE_COLORS, contrastRatio, getBrand } from "@/lib/brand/tokens"
import en from "@/messages/en/brand.json"

const publicFile = (src: string) => path.join(__dirname, "../../../public", src)

describe("brand patterns", () => {
  it("has five or six per brand, each with a light and a dark variant", () => {
    for (const b of BRANDS) {
      const own = PATTERNS.filter((p) => p.brand === b.id)
      expect(own.length, b.id).toBeGreaterThanOrEqual(5)
      expect(own.length, b.id).toBeLessThanOrEqual(6)
      // A quiet texture, a bolder graphic or edge, for every brand.
      expect(own.some((p) => p.kind === "texture"), b.id).toBe(true)
      expect(own.some((p) => p.kind === "edge"), b.id).toBe(true)
    }
    for (const p of PATTERNS) expect(p.variants.map((v) => v.id)).toEqual(["light", "dark"])
    expect(new Set(PATTERNS.map((p) => p.id)).size).toBe(PATTERNS.length)
    expect(getPattern("agents").id).toBe("agents-hours")
    expect(getPatternById("claw-chat").brand).toBe("claw")
  })

  it("has a name and a story in the messages for each pattern", () => {
    for (const p of PATTERNS) {
      expect((en.patterns.rows.names as Record<string, string>)[p.id], p.id).toBeTruthy()
      expect((en.patterns.rows.stories as Record<string, string>)[p.id], p.id).toBeTruthy()
    }
  })

  it("only uses colours from the brand's own palette or the core colours", () => {
    const core = Object.values(CORE_COLORS) as string[]
    for (const p of PATTERNS) {
      const b = getBrand(p.brand)
      const palette = [b.accent, b.pale, b.ink, ...b.neutrals, ...core]
      for (const v of p.variants) {
        expect(palette, `${p.id} ${v.id} background`).toContain(v.background)
        expect(palette, `${p.id} ${v.id} ink`).toContain(v.ink)
        if (v.feature) expect(palette, `${p.id} ${v.id} feature`).toContain(v.feature)
        if (v.accent) expect(palette, `${p.id} ${v.id} accent`).toContain(v.accent)
      }
    }
  })

  it("stays quiet: low ink opacity, and the background keeps text readable", () => {
    for (const p of PATTERNS)
      for (const v of p.variants) {
        expect(v.inkOpacity).toBeGreaterThan(0)
        expect(v.inkOpacity).toBeLessThanOrEqual(0.4)
        const dark = getBrand(p.brand).neutrals[7]
        const best = Math.max(contrastRatio(dark, v.background), contrastRatio("#FFFFFF", v.background))
        expect(best, `${p.id} ${v.id}`).toBeGreaterThanOrEqual(4.5)
      }
  })

  it("builds a tile of the stated size and a square background", () => {
    for (const p of PATTERNS) {
      expect(patternTileSvg(p, "light")).toContain(`width="${p.tile.width}" height="${p.tile.height}"`)
      expect(patternTileSvg(p, "dark", { transparent: true })).not.toContain(`fill="${p.variants[1].background}"`)
      const poster = patternPosterSvg(p, "dark")
      expect(poster).toContain(`width="${PATTERN_SIZE}" height="${PATTERN_SIZE}"`)
      expect(poster.includes('mask="url(#m)"'), p.id).toBe(p.kind === "edge")
    }
  })

  it("has downloads that match the current definitions", () => {
    for (const p of PATTERNS)
      for (const v of p.variants) {
        const files = patternFiles(p, v.id)
        expect(existsSync(publicFile(files.png)), files.png).toBe(true)
        expect(existsSync(publicFile(files.svg)), files.svg).toBe(true)
        // A stale SVG means the asset script was not run after a change.
        expect(readFileSync(publicFile(files.svg), "utf8")).toBe(patternTileSvg(p, v.id))
      }
  })

  it("draws a loss curve that falls", () => {
    const pts = lossCurvePoints()
    expect(pts[0][1]).toBeGreaterThan(pts[pts.length - 1][1] + 0.5)
  })
})
