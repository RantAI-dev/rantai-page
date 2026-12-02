import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import path from "node:path"

import {
  BRANDS,
  CORE_COLORS,
  MONO_COLORS,
  SOCIAL_FORMATS,
  STATUS,
  contrastGrade,
  contrastRatio,
  getBrand,
  socialSizes,
} from "@/lib/brand/tokens"

const publicFile = (src: string) => path.join(__dirname, "../../../public", src)

describe("brand tokens", () => {
  it("has the company and four products with full names", () => {
    expect(BRANDS.map((b) => b.name)).toEqual([
      "RantAI",
      "RantAI Agents",
      "RantAI Claw",
      "RantAI Lakehouse",
      "RantAI LLMOps",
    ])
    expect(getBrand("claw").accent).toBe("#B4532A")
  })

  it("uses six-digit uppercase hex everywhere", () => {
    const all = BRANDS.flatMap((b) => [b.accent, b.pale, b.ink, ...b.neutrals])
    for (const hex of all) expect(hex).toMatch(/^#[0-9A-F]{6}$/)
  })

  it("passes AA for white on every accent and ink on every pale", () => {
    for (const b of BRANDS) {
      expect(contrastRatio("#FFFFFF", b.accent)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(b.ink, b.pale)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrastRatio("#FFFFFF", CORE_COLORS.navy)).toBeGreaterThanOrEqual(7)
  })

  it("passes AA for every status pair", () => {
    for (const s of Object.values(STATUS))
      expect(contrastRatio(s.text, s.background)).toBeGreaterThanOrEqual(4.5)
  })

  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5)
    expect(contrastRatio("#777777", "#777777")).toBe(1)
    expect(contrastGrade(4.6)).toBe("AA")
    expect(contrastGrade(3.2)).toBe("AA large")
  })

  it("groups social formats by size", () => {
    const sizes = socialSizes()
    expect(sizes.reduce((n, s) => n + s.formats.length, 0)).toBe(SOCIAL_FORMATS.length)
    expect(sizes.find((s) => s.width === 1080 && s.height === 1350)?.formats).toHaveLength(3)
  })

  it("points at files that exist", () => {
    for (const b of BRANDS) {
      const files = [
        b.logo.src,
        ...Object.values(b.downloads.png),
        ...Object.values(b.downloads.tilePng),
        ...(b.downloads.tileSvg ? [b.downloads.tileSvg] : []),
      ]
      for (const f of files) expect(existsSync(publicFile(f)), f).toBe(true)
    }
    for (const s of socialSizes()) expect(existsSync(publicFile(s.guide)), s.guide).toBe(true)
  })

  it("has white and black mono logos for every brand, and nothing else", () => {
    expect(MONO_COLORS).toEqual({ white: "#FFFFFF", black: "#000000" })
    for (const b of BRANDS) {
      expect(Object.keys(b.downloads.mono).sort()).toEqual(["black", "white"])
      for (const color of ["white", "black"] as const) {
        const m = b.downloads.mono[color]
        const files = [...Object.values(m.png), ...(m.svg ? [m.svg] : [])]
        expect(files.length, `${b.id} ${color}`).toBeGreaterThan(0)
        for (const f of files) expect(existsSync(publicFile(f)), f).toBe(true)
        // An SVG source gives an SVG mono file filled with one colour only.
        if (b.logo.format === "svg") {
          expect(m.svg).toBeDefined()
          const svg = readFileSync(publicFile(m.svg!), "utf8")
          const fills = new Set([...svg.matchAll(/fill="(#[0-9A-Fa-f]{3,8})"/g)].map((x) => x[1].toUpperCase()))
          expect([...fills]).toEqual([MONO_COLORS[color]])
        }
      }
    }
  })
})
