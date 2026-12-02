/**
 * The brand the guide is showing. Every brand page shows one brand at a
 * time, chosen in the sidebar's brand switcher: the `?brand=` search param
 * (shareable links) wins, then the last choice (the `brand-guide-brand`
 * cookie, read on the server so the first paint is right), then RantAI.
 *
 * Also the per-brand lists the pages and the Markdown draw from, so both
 * filter the same way.
 */

import { EXAMPLE_POSTS, type ExamplePost } from "./examples"
import { PATTERNS, type BrandPattern } from "./patterns"
import { BRANDS, type BrandId } from "./tokens"
import { BRAND_VIDEOS, type BrandVideo } from "./videos"

export const GUIDE_BRAND_PARAM = "brand"
export const GUIDE_BRAND_COOKIE = "brand-guide-brand"
export const DEFAULT_GUIDE_BRAND: BrandId = "rantai"
/** A year: the choice is a preference. */
export const GUIDE_BRAND_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function isBrandId(value: unknown): value is BrandId {
  return typeof value === "string" && BRANDS.some((b) => b.id === value)
}

/** The param when it names a brand, else the cookie, else RantAI. */
export function resolveGuideBrand(
  param: string | string[] | null | undefined,
  cookie: string | null | undefined
): BrandId {
  const value = Array.isArray(param) ? param[0] : param
  if (isBrandId(value)) return value
  if (isBrandId(cookie)) return cookie
  return DEFAULT_GUIDE_BRAND
}

/** A guide path with the brand kept, e.g. /admin/brand/logos?brand=claw. */
export function withGuideBrand(path: string, brand: BrandId | undefined) {
  if (!brand) return path
  const [base, hash] = path.split("#")
  const sep = base.includes("?") ? "&" : "?"
  return `${base}${sep}${GUIDE_BRAND_PARAM}=${brand}${hash ? `#${hash}` : ""}`
}

export const patternsFor = (brand: BrandId): BrandPattern[] => PATTERNS.filter((p) => p.brand === brand)
export const examplesFor = (brand: BrandId): ExamplePost[] => EXAMPLE_POSTS.filter((p) => p.brand === brand)
export const videosFor = (brand: BrandId): BrandVideo[] => BRAND_VIDEOS.filter((v) => v.brand === brand)
