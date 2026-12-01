import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import {
  PATTERNS,
  PATTERN_SIZE,
  getPattern,
  lossCurvePoints,
  patternFiles,
  patternPosterSvg,
  patternTileSvg,
} from "@/lib/brand/patterns"
import { BRANDS, CORE_COLORS, contrastRatio, getBrand } from "@/lib/brand/tokens"

const publicFile = (src: string) => path.join(__dirname, "../../../public", src)

describe("brand patterns", () => {
  it("has one pattern per brand, with a light and a dark variant", () => {
    expect(PATTERNS.map((p) => p.brand).sort()).toEqual(BRANDS.map((b) => b.id).sort())
    for (const p of PATTERNS) expect(p.variants.map((v) => v.id)).toEqual(["light", "dark"])
    expect(getPattern("agents").id).toBe("agents-hours")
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
      }
    }
  })

  it("stays quiet: low ink opacity, and the background keeps text readable", () => {
    for (const p of PATTERNS)
      for (const v of p.variants) {
        expect(v.inkOpacity).toBeGreaterThan(0)
        expect(v.inkOpacity).toBeLessThanOrEqual(0.3)
        const dark = getBrand(p.brand).neutrals[7]
        const best = Math.max(contrastRatio(dark, v.background), contrastRatio("#FFFFFF", v.background))
        expect(best, `${p.id} ${v.id}`).toBeGreaterThanOrEqual(4.5)
      }
  })

  it("builds a tile of the stated size and a square background", () => {
    for (const p of PATTERNS) {
      const tile = patternTileSvg(p, "light")
      expect(tile).toContain(`width="${p.tile.width}" height="${p.tile.height}"`)
      expect(patternTileSvg(p, "dark", { transparent: true })).not.toContain(`fill="${p.variants[1].background}"`)
      expect(patternPosterSvg(p, "dark")).toContain(`width="${PATTERN_SIZE}" height="${PATTERN_SIZE}"`)
    }
  })

  it("has downloads that match the current definitions", () => {
    for (const p of PATTERNS)
      for (const v of p.variants) {
        const files = patternFiles(p, v.id)
        expect(existsSync(publicFile(files.png)), files.png).toBe(true)
        expect(existsSync(publicFile(files.svg)), files.svg).toBe(true)
        // Stale SVG files mean the asset script was not run after a change.
        expect(readFileSync(publicFile(files.svg), "utf8")).toBe(patternTileSvg(p, v.id))
      }
  })

  it("draws a loss curve that falls", () => {
    const pts = lossCurvePoints()
    expect(pts[0][1]).toBeGreaterThan(pts[pts.length - 1][1] + 0.5)
  })
})
