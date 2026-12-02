/**
 * The sizes Brand Studio draws in: the social formats of the brand guide
 * (`SOCIAL_FORMATS`, with their safe areas, app zones and logo corners), and
 * the blog cover the site shows on articles, cards and link previews.
 *
 * Plain data, no React: shared by the editor, the checks and the tests.
 */

import { POST_TYPE, SOCIAL_FORMATS, type SocialFormat } from "../tokens"

export type StudioFormat = SocialFormat

export const BLOG_COVER_ID = "blog-cover"

/**
 * A blog post's cover, 1920 × 1080: the article shows it whole (16:9). Cards
 * crop it to 16:10, phone rows to 4:3 and link previews to 1.91:1, so the
 * safe area keeps text inside all of them.
 */
export const BLOG_COVER: StudioFormat = {
  id: BLOG_COVER_ID,
  platform: "Blog",
  name: "cover",
  width: 1920,
  height: 1080,
  safe: { top: 96, right: 240, bottom: 96, left: 240 },
  avoid: [],
  logoCorner: "bottom-left",
  logoTile: 112,
}

export const SOCIAL_FORMAT_IDS: readonly string[] = SOCIAL_FORMATS.map((f) => f.id)

export const STUDIO_FORMATS: readonly StudioFormat[] = [...SOCIAL_FORMATS, BLOG_COVER]

export function getStudioFormat(id: string): StudioFormat {
  return STUDIO_FORMATS.find((f) => f.id === id) ?? STUDIO_FORMATS[0]
}

export const isStudioFormat = (id: string) => STUDIO_FORMATS.some((f) => f.id === id)

const COVER_TYPE = { headline: 120, body: 38, small: 30 }

/** Type sizes in design px for a format (headline, body, small). */
export function typeFor(format: StudioFormat) {
  if (format.id === BLOG_COVER_ID) return COVER_TYPE
  return POST_TYPE[`${format.width}x${format.height}`] ?? POST_TYPE["1080x1350"]
}

/** Landscape enough to put the text beside the visual instead of above it. */
export const isSplit = (format: StudioFormat) => format.width > format.height * 1.2

/** Where the logo goes when the design leaves it to the format. */
export const formatLogoPosition = (format: StudioFormat): "top" | "bottom" =>
  format.logoCorner === "top-left" ? "top" : "bottom"

/** Where the site shows a blog cover, and the shape it crops it to. */
export const COVER_CROPS = [
  { id: "article", width: 16, height: 9 },
  { id: "card", width: 16, height: 10 },
  { id: "row", width: 4, height: 3 },
  { id: "link", width: 1200, height: 630 },
] as const

export type CoverCropId = (typeof COVER_CROPS)[number]["id"]

/** The part of a format a centred "cover" crop to this shape keeps, in design px. */
export function cropRect(format: StudioFormat, ratio: number) {
  const r = format.width / format.height
  if (ratio >= r) {
    const h = format.width / ratio
    return { x: 0, y: (format.height - h) / 2, w: format.width, h }
  }
  const w = format.height * ratio
  return { x: (format.width - w) / 2, y: 0, w, h: format.height }
}
