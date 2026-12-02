/**
 * The colours of one design: its background (one of five per brand) and the
 * text, card and chip colours that go on it. One brand's colours only.
 */

import { CORE_COLORS, contrastRatio, hexToRgb, relativeLuminance, type Hex } from "../tokens"
import { isProductBrand, lookOf, type StudioBrand } from "./brands"
import type { Background, Design } from "./templates"

export const NAVY = CORE_COLORS.navy as Hex

/** Whose colours a design draws with: its brand's, or the brand a No-brand
 * design borrows from (neutral greys when it borrows none). */
export function colourSource(design: Pick<Design, "brand" | "style">): StudioBrand {
  return !isProductBrand(design.brand) && design.style.palette ? design.style.palette : design.brand
}

export function backgroundHex(brand: StudioBrand, bg: Background): Hex {
  const b = lookOf(brand)
  const map: Record<Background, Hex> = {
    light: b.neutrals[0],
    pale: b.pale,
    grey: b.neutrals[3],
    accent: b.accent,
    dark: b.neutrals[7],
  }
  return map[bg]
}

/** a over b, `t` of a. */
export function mix(a: Hex, b: Hex, t: number): Hex {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  const out = x.map((v, i) => Math.round(v * t + y[i] * (1 - t)))
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}` as Hex
}

export interface Palette {
  bg: Hex
  dark: boolean
  head: Hex
  sub: Hex
  subOpacity: number
  faint: Hex
  chip: string
  chipText: Hex
}

export function paletteOf(design: Pick<Design, "brand" | "style">): Palette {
  const source = colourSource(design)
  const b = lookOf(source)
  const bg = backgroundHex(source, design.style.bg)
  const dark = relativeLuminance(bg) < 0.3
  const white = "#FFFFFF" as Hex
  return {
    bg,
    dark,
    head: dark ? white : b.neutrals[7],
    sub: dark
      ? design.style.bg === "accent"
        ? white
        : mix(white, bg, 0.72)
      : design.style.subStrong
        ? b.neutrals[6]
        : b.neutrals[5],
    subOpacity: dark && design.style.bg === "accent" ? 0.88 : 1,
    faint: dark ? mix(white, bg, 0.55) : b.neutrals[4],
    // The neutral pale is a grey that vanishes on light backgrounds: a faint ink tint reads on all of them.
    chip: dark ? "rgba(255,255,255,.14)" : isProductBrand(source) ? b.pale : "rgba(10,10,10,.07)",
    chipText: dark ? white : b.ink,
  }
}

/** Contrast of the sub line on its background (light backgrounds only; on
 * dark ones it is white or near white). */
export function subContrast(design: Pick<Design, "brand" | "style">): number | null {
  const p = paletteOf(design)
  return p.dark ? null : contrastRatio(p.sub, p.bg)
}
