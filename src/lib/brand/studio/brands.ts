/**
 * The brands a Studio design can take: the company and its four products,
 * plus **No brand**, for posts and blog covers that are not about any of
 * them. No brand lives only in Studio: the brand guide, its tokens and its
 * patterns don't know it.
 *
 * A No-brand design carries no logo, no product name and no site. It is
 * drawn in RantAI's neutral greys with Geist and the same type scale, on a
 * few plain patterns that mean nothing about any product.
 *
 * Plain data and string builders, like tokens.ts: no React, no CSS.
 */

import { PATTERNS, type BrandPattern, type PatternVariant, type PatternVariantId } from "../patterns"
import { BRANDS, CORE_COLORS, getBrand, type BrandId, type Hex, type NeutralScale } from "../tokens"

export const NO_BRAND = "none" as const

export type StudioBrand = BrandId | typeof NO_BRAND

/** The company and the products, in the guide's order. */
export const PRODUCT_BRANDS: readonly BrandId[] = BRANDS.map((b) => b.id)

/** Every brand a design can take; No brand last. */
export const STUDIO_BRANDS: readonly StudioBrand[] = [...PRODUCT_BRANDS, NO_BRAND]

export const isStudioBrand = (value: string): value is StudioBrand => (STUDIO_BRANDS as readonly string[]).includes(value)

/** A brand with a logo, a name and a site (everything but No brand). */
export const isProductBrand = (brand: StudioBrand): brand is BrandId => brand !== NO_BRAND

/** The colours a design draws with. */
export interface StudioLook {
  accent: Hex
  pale: Hex
  ink: Hex
  neutrals: NeutralScale
}

/** No brand: RantAI's neutral greys, with graphite as its "brand colour". */
const NEUTRAL_LOOK: StudioLook = (() => {
  const r = getBrand("rantai")
  return { accent: r.neutrals[6], pale: r.pale, ink: r.ink, neutrals: r.neutrals }
})()

export function lookOf(brand: StudioBrand): StudioLook {
  return isProductBrand(brand) ? getBrand(brand) : NEUTRAL_LOOK
}

/* ------------------------------------------------------------------ */
/* Patterns                                                            */
/* ------------------------------------------------------------------ */

/** A pattern a design can lie on: a brand's own, or a neutral one. */
export type StudioPattern = Pick<BrandPattern, "id" | "name" | "kind" | "tile" | "variants" | "draw"> & { brand: StudioBrand }

const r2 = (n: number) => Math.round(n * 100) / 100

function neutralVariants(light: number, dark: number): readonly [PatternVariant, PatternVariant] {
  const n = NEUTRAL_LOOK.neutrals
  return [
    { id: "light", label: "White", background: n[0], ink: n[7], inkOpacity: light },
    { id: "dark", label: "Black", background: n[7], ink: CORE_COLORS.white as Hex, inkOpacity: dark },
  ]
}

/** An even grid of small dots. */
function dotGrid(v: PatternVariant) {
  const step = 48
  return `<g fill="${v.ink}" fill-opacity="${r2(v.inkOpacity)}"><circle cx="${step / 2}" cy="${step / 2}" r="2.6"/></g>`
}

/** Fine squared lines, like graph paper. */
function lineGrid(v: PatternVariant) {
  const s = 96
  return `<path d="M0 0.75H${s}M0.75 0V${s}" fill="none" stroke="${v.ink}" stroke-opacity="${r2(v.inkOpacity)}" stroke-width="1.5"/>`
}

/** Plain textures with no story in them: safe on any post that isn't about a product. */
export const NEUTRAL_PATTERNS: readonly StudioPattern[] = [
  { id: "none-dots", brand: NO_BRAND, name: "Dot grid", kind: "texture", tile: { width: 48, height: 48 }, variants: neutralVariants(0.22, 0.24), draw: dotGrid },
  { id: "none-grid", brand: NO_BRAND, name: "Grid", kind: "texture", tile: { width: 96, height: 96 }, variants: neutralVariants(0.09, 0.11), draw: lineGrid },
  { id: "none-grid-edge", brand: NO_BRAND, name: "Grid edge", kind: "edge", tile: { width: 96, height: 96 }, variants: neutralVariants(0.26, 0.26), draw: lineGrid },
]

/** Every pattern Studio can draw: the brands' and the neutral ones. */
export const STUDIO_PATTERNS: readonly StudioPattern[] = [...PATTERNS, ...NEUTRAL_PATTERNS]

/** The patterns a design of this brand may use: its own, or for No brand
 * any of them (the neutral ones first). None of them draws a logo. */
export const patternsOf = (brand: StudioBrand): readonly StudioPattern[] =>
  isProductBrand(brand) ? STUDIO_PATTERNS.filter((p) => p.brand === brand) : [...NEUTRAL_PATTERNS, ...PATTERNS]

/** The pattern's tile size and kind, for drawing; null for none or an unknown id. */
export function patternInfo(id: string | null): StudioPattern | null {
  if (!id) return null
  return STUDIO_PATTERNS.find((p) => p.id === id) ?? null
}

/** One seamless tile, ink only, to lay over the design's background. */
export function patternTile(pattern: StudioPattern, variant: PatternVariantId) {
  const v = pattern.variants.find((x) => x.id === variant) ?? pattern.variants[0]
  const { width: w, height: h } = pattern.tile
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pattern.draw(v)}</svg>`
}
