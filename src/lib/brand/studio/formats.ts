/**
 * The sizes Brand Studio draws in. Stage 1 is the social formats of the
 * brand guide (`SOCIAL_FORMATS`, with their safe areas, app zones and logo
 * corners); the blog cover joins them when the Thumbnail page moves in.
 *
 * Plain data, no React: shared by the editor, the checks and the tests.
 */

import { POST_TYPE, SOCIAL_FORMATS, type SocialFormat } from "../tokens"

export type StudioFormat = SocialFormat

export const STUDIO_FORMATS: readonly StudioFormat[] = SOCIAL_FORMATS

export function getStudioFormat(id: string): StudioFormat {
  return STUDIO_FORMATS.find((f) => f.id === id) ?? STUDIO_FORMATS[0]
}

export const isStudioFormat = (id: string) => STUDIO_FORMATS.some((f) => f.id === id)

/** Type sizes in design px for a format (headline, body, small). */
export function typeFor(format: StudioFormat) {
  return POST_TYPE[`${format.width}x${format.height}`] ?? POST_TYPE["1080x1350"]
}

/** Landscape enough to put the text beside the visual instead of above it. */
export const isSplit = (format: StudioFormat) => format.width > format.height * 1.2

/** Where the logo goes when the design leaves it to the format. */
export const formatLogoPosition = (format: StudioFormat): "top" | "bottom" =>
  format.logoCorner === "top-left" ? "top" : "bottom"
