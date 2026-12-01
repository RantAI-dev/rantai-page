/**
 * The brand tokens in the W3C Design Tokens Community Group format
 * (https://tr.designtokens.org/format/): every token is an object with
 * `$value` and `$type`. Built from tokens.ts on the fly, so it cannot drift.
 * Served at /admin/brand/tokens.json; apps can import `designTokens()` too.
 */

import {
  BRANDS,
  CORE_COLORS,
  LOGO_RULES,
  NEUTRAL_STEPS,
  POST_TYPE,
  RADIUS,
  SOCIAL_FORMATS,
  STATUS,
  TYPOGRAPHY,
  type Hex,
} from "./tokens"

type Token =
  | { $type: "color"; $value: Hex; $description?: string }
  | { $type: "dimension"; $value: string; $description?: string }
  | { $type: "fontFamily"; $value: string[] }
  | { $type: "fontWeight"; $value: number }
  | { $type: "number"; $value: number; $description?: string }
  | {
      $type: "typography"
      $value: {
        fontFamily: string
        fontSize: string
        fontWeight: number
        letterSpacing: string
        lineHeight: number
      }
      $description?: string
    }

export interface TokenGroup {
  $description?: string
  [key: string]: Token | TokenGroup | string | undefined
}

const color = (hex: Hex, description?: string): Token =>
  description ? { $type: "color", $value: hex, $description: description } : { $type: "color", $value: hex }
const px = (n: number, description?: string): Token =>
  description ? { $type: "dimension", $value: `${n}px`, $description: description } : { $type: "dimension", $value: `${n}px` }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

export function designTokens(): TokenGroup {
  const brand: TokenGroup = {}
  for (const b of BRANDS) {
    const grey: TokenGroup = {}
    b.neutrals.forEach((hex, i) => (grey[NEUTRAL_STEPS[i]] = color(hex)))
    brand[b.id] = {
      $description: b.name,
      accent: color(b.accent, "Signature colour. White text on it passes WCAG AA."),
      pale: color(b.pale, "Pale tint for chips and highlights."),
      ink: color(b.ink, "Text colour on the pale tint."),
      grey,
    }
  }

  const status: TokenGroup = {}
  for (const [id, s] of Object.entries(STATUS))
    status[id] = { text: color(s.text), background: color(s.background) }

  const radius: TokenGroup = {}
  for (const [id, n] of Object.entries(RADIUS)) radius[id] = px(n)

  const scale: TokenGroup = {}
  for (const st of TYPOGRAPHY.scale)
    scale[slug(st.name)] = {
      $type: "typography",
      $value: {
        fontFamily: "{font.family.sans}",
        fontSize: `${st.size}px`,
        fontWeight: st.weight,
        letterSpacing: `${st.letterSpacing}em`,
        lineHeight: st.lineHeight,
      },
      $description: st.use,
    }

  const weight: TokenGroup = {}
  for (const w of TYPOGRAPHY.weights) weight[w.name.toLowerCase()] = { $type: "fontWeight", $value: w.weight }

  const social: TokenGroup = {}
  for (const f of SOCIAL_FORMATS) {
    const type = POST_TYPE[`${f.width}x${f.height}`]
    social[f.id] = {
      $description: `${f.platform} ${f.name}`,
      width: px(f.width),
      height: px(f.height),
      safe: {
        top: px(f.safe.top),
        right: px(f.safe.right),
        bottom: px(f.safe.bottom),
        left: px(f.safe.left),
      },
      logoTile: px(f.logoTile, `Logo tile side, ${f.logoCorner}`),
      ...(type
        ? { type: { headline: px(type.headline), body: px(type.body), small: px(type.small) } }
        : {}),
    }
  }

  return {
    $description:
      "RantAI design tokens: the company and its four products. Source: src/lib/brand/tokens.ts in rantai-page.",
    color: {
      core: {
        navy: color(CORE_COLORS.navy, "Logo navy. Primary buttons in every product."),
        sky: color(CORE_COLORS.sky, "Logo sky blue. Inside the logos only."),
        white: color(CORE_COLORS.white),
      },
      brand,
      status,
    },
    radius,
    font: {
      family: {
        sans: { $type: "fontFamily", $value: [TYPOGRAPHY.family.sans, TYPOGRAPHY.family.sansFallback, "sans-serif"] },
        mono: { $type: "fontFamily", $value: [TYPOGRAPHY.family.mono, TYPOGRAPHY.family.monoFallback, "monospace"] },
      },
      weight,
    },
    typography: scale,
    logo: {
      clearSpace: { $type: "number", $value: LOGO_RULES.clearSpace, $description: "Share of the logo height kept clear" },
      minHeight: px(LOGO_RULES.minHeightPx),
      minTile: px(LOGO_RULES.minTilePx),
      tileRadius: { $type: "number", $value: LOGO_RULES.tile.radius, $description: "Corner radius as a share of the tile side" },
      tileContent: { $type: "number", $value: LOGO_RULES.tile.content, $description: "Share of the tile side the logo fits in" },
    },
    social,
  }
}
