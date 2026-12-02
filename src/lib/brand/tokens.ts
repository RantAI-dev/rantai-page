/**
 * RantAI design source.
 *
 * The one place where RantAI's brand values live: the company and its four
 * products (RantAI Agents, RantAI Claw, RantAI Lakehouse, RantAI LLMOps).
 * The brand guide at /admin/brand is drawn from this file, and the product
 * sites and apps should take their colours, radius, fonts and logo paths from
 * here instead of keeping their own copies.
 *
 * Keep this file plain data plus small pure helpers: no React, no Next.js, no
 * CSS. That way it can later move into its own package unchanged.
 *
 * Colours are sRGB hex (what Canva, Figma and CSS all accept). Asset paths are
 * relative to the site root (`public/` in this repo).
 *
 * Decided by the owner on 2026-12-01 (see DESIGN.md §5, "Design system satu
 * ekosistem"). Change values here only with the owner's approval.
 */

export type Hex = `#${string}`

export type BrandId = "rantai" | "agents" | "claw" | "lakehouse" | "llmops"

/** Eight neutral steps, lightest to darkest. */
export type NeutralScale = readonly [Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex]

export interface LogoAsset {
  /** Official full-colour file. Never whitened or recoloured. */
  src: string
  format: "svg" | "png"
  /** Intrinsic size of the artwork, for aspect ratio. */
  width: number
  height: number
}

export interface BrandDownloads {
  /** Transparent PNGs, long side in px → path. */
  png: Readonly<Record<number, string>>
  /** Logo centred on a square white tile with rounded corners. */
  tileSvg?: string
  tilePng: Readonly<Record<number, string>>
  /** One-colour versions of the official shape: pure white and pure black.
   * Special cases only (small video watermark, logo over a photo, print or
   * emboss); the full-colour logo stays the default. */
  mono: Readonly<Record<MonoColor, MonoDownloads>>
}

export type MonoColor = "white" | "black"

export interface MonoDownloads {
  svg?: string
  /** Transparent PNGs, long side in px → path. */
  png: Readonly<Record<number, string>>
}

/** The only two colours a one-colour logo may take. */
export const MONO_COLORS: Readonly<Record<MonoColor, Hex>> = {
  white: "#FFFFFF",
  black: "#000000",
}

const mono = (slug: string, sizes: number[], withSvg = true): Record<MonoColor, MonoDownloads> => {
  const one = (color: MonoColor): MonoDownloads => ({
    svg: withSvg ? `/brand/logos/${slug}-mono-${color}.svg` : undefined,
    png: Object.fromEntries(sizes.map((n) => [n, `/brand/logos/${slug}-mono-${color}-${n}.png`])),
  })
  return { white: one("white"), black: one("black") }
}

export interface Brand {
  id: BrandId
  /** Full name, always written this way. */
  name: string
  kind: "company" | "product"
  /** One line describing it, taken from rantai.dev. */
  tagline: string
  /** A short, real headline used for sample posts. */
  sampleHeadline: string
  /** Signature colour. White text on it passes WCAG AA. */
  accent: Hex
  /** Pale tint for chips and highlights. */
  pale: Hex
  /** Text colour on the pale tint. */
  ink: Hex
  neutrals: NeutralScale
  logo: LogoAsset
  downloads: BrandDownloads
  site: string
}

/** Role of each neutral step, lightest to darkest. */
export const NEUTRAL_STEPS = [
  "0",
  "50",
  "100",
  "200",
  "400",
  "500",
  "700",
  "950",
] as const

const assets = (slug: string, withSvgTile = true): BrandDownloads => ({
  png: {
    512: `/brand/logos/${slug}-512.png`,
    1024: `/brand/logos/${slug}-1024.png`,
  },
  tileSvg: withSvgTile ? `/brand/logos/${slug}-tile.svg` : undefined,
  tilePng: {
    512: `/brand/logos/${slug}-tile-512.png`,
    1024: `/brand/logos/${slug}-tile-1024.png`,
  },
  mono: mono(slug, [512, 1024], withSvgTile),
})

export const BRANDS: readonly Brand[] = [
  {
    id: "rantai",
    name: "RantAI",
    kind: "company",
    tagline: "AI systems for real-world operations.",
    sampleHeadline: "AI systems for real-world operations.",
    accent: "#0A0A0A",
    pale: "#F5F5F5",
    ink: "#0A0A0A",
    neutrals: [
      "#FFFFFF",
      "#FAFAFA",
      "#F5F5F5",
      "#E5E5E5",
      "#A3A3A3",
      "#737373",
      "#404040",
      "#0A0A0A",
    ],
    // No official SVG of the company mark exists yet; the 500 px PNG is the
    // source, so it is not exported larger than that.
    logo: { src: "/rant-ai.png", format: "png", width: 500, height: 500 },
    downloads: {
      png: { 500: "/rant-ai.png" },
      tilePng: {
        512: "/brand/logos/rantai-tile-512.png",
      },
      mono: mono("rantai", [512], false),
    },
    site: "https://rantai.dev",
  },
  {
    id: "agents",
    name: "RantAI Agents",
    kind: "product",
    tagline: "Deploy AI agents that handle real work, not just demos.",
    sampleHeadline: "Nothing risky happens until you say yes.",
    accent: "#1A6FD6",
    pale: "#E8F0FB",
    ink: "#1558B0",
    neutrals: [
      "#FFFFFF",
      "#F6F7F7",
      "#F1F3F3",
      "#E3E7E8",
      "#8A979B",
      "#5A6A6E",
      "#2F3C40",
      "#090B0C",
    ],
    logo: {
      src: "/logo/RantAI Agents Light.svg",
      format: "svg",
      width: 130,
      height: 100,
    },
    downloads: assets("rantai-agents"),
    site: "https://agents.rantai.dev",
  },
  {
    id: "claw",
    name: "RantAI Claw",
    kind: "product",
    tagline: "A lightweight multi-agent runtime written in Rust.",
    sampleHeadline: "Speaks to Telegram, Slack and WhatsApp.",
    accent: "#B4532A",
    pale: "#F7ECE3",
    ink: "#8A3C1C",
    neutrals: [
      "#F7F7F4",
      "#EFEFEA",
      "#E7E7E1",
      "#DEDED7",
      "#A8A69C",
      "#6F6D63",
      "#3B4157",
      "#0B1026",
    ],
    logo: {
      src: "/logo/RantAIClaw Light.svg",
      format: "svg",
      width: 106,
      height: 100,
    },
    downloads: assets("rantai-claw"),
    site: "https://claw.rantai.dev",
  },
  {
    id: "lakehouse",
    name: "RantAI Lakehouse",
    kind: "product",
    tagline: "A sovereign, AI-native lakehouse from raw data to BI-ready insight.",
    sampleHeadline: "Your data has a home now.",
    accent: "#0B3F6B",
    pale: "#E4EEF6",
    ink: "#0B3F6B",
    neutrals: [
      "#F4F9FD",
      "#E6F3FC",
      "#C9DFF0",
      "#9FB0C4",
      "#5F7690",
      "#1B3350",
      "#0B1A2D",
      "#020514",
    ],
    logo: {
      src: "/logo/RantAI Lakehouse Light.svg",
      format: "svg",
      width: 196,
      height: 167,
    },
    downloads: assets("rantai-lakehouse"),
    site: "https://lakehouse.rantai.dev",
  },
  {
    id: "llmops",
    name: "RantAI LLMOps",
    kind: "product",
    tagline: "Fine-tune, evaluate, and serve models on hardware you control.",
    sampleHeadline: "Fine-tune and serve models on hardware you control.",
    accent: "#5B3FD1",
    pale: "#EFEAFD",
    ink: "#3A2896",
    neutrals: [
      "#FBFAFF",
      "#F4F2FB",
      "#EBE8F5",
      "#D9D5E8",
      "#9A95AD",
      "#625D78",
      "#2F2B42",
      "#0D0B18",
    ],
    logo: {
      src: "/logo/RantAI LLMOps Light.svg",
      format: "svg",
      width: 130,
      height: 130,
    },
    downloads: assets("rantai-llmops"),
    site: "https://llmops.rantai.dev",
  },
]

export function getBrand(id: BrandId): Brand {
  const brand = BRANDS.find((b) => b.id === id)
  if (!brand) throw new Error(`Unknown brand: ${id}`)
  return brand
}

/** Colours shared by every brand. */
export const CORE_COLORS = {
  /** Logo navy. Also the primary button on every site and app, for now. */
  navy: "#050A30",
  /** Logo sky blue. Lives in the logos only. */
  sky: "#5CB6F9",
  white: "#FFFFFF",
} as const satisfies Record<string, Hex>

export const BUTTON = {
  /** Primary buttons are navy everywhere (owner, 2026-12-01). They may later
   * follow each product's accent. */
  primaryBackground: CORE_COLORS.navy,
  primaryText: CORE_COLORS.white,
  shape: "pill",
} as const

export type StatusId = "success" | "waiting" | "error" | "info"

/** Status: text on a pale tint. Every pair passes WCAG AA. */
export const STATUS: Readonly<
  Record<StatusId, { label: string; text: Hex; background: Hex }>
> = {
  success: { label: "Success", text: "#0C7D4D", background: "#E3F3EA" },
  waiting: { label: "Waiting", text: "#9A5200", background: "#FDF1E2" },
  error: { label: "Error", text: "#C42B1C", background: "#FCECEA" },
  info: { label: "Info", text: "#1558B0", background: "#E8F0FB" },
}

/** Corner radius in px. */
export const RADIUS = {
  input: 8,
  window: 10,
  card: 16,
  panel: 24,
  /** Fully rounded ends. */
  button: 9999,
} as const

export interface TypeStyle {
  name: string
  /** px */
  size: number
  lineHeight: number
  /** em */
  letterSpacing: number
  weight: 400 | 500 | 600
  use: string
}

export const TYPOGRAPHY = {
  family: {
    sans: "Geist",
    mono: "Geist Mono",
    /** Fallbacks when Geist is not available (for example in Canva). */
    sansFallback: "Inter",
    monoFallback: "Roboto Mono",
  },
  /** Geist Mono is for code and terminals only. */
  monoUse: "Code and terminals only",
  /** The Lakehouse landing keeps Inter Tight for headings, for now. */
  exceptions: [{ brand: "lakehouse", role: "Landing headings", family: "Inter Tight" }],
  weights: [
    { weight: 400, name: "Regular", use: "Body text" },
    { weight: 500, name: "Medium", use: "Headings" },
    { weight: 600, name: "Semibold", use: "Labels and small titles" },
  ],
  licence: {
    name: "SIL Open Font License 1.1",
    download: "https://vercel.com/font",
    googleFonts: "https://fonts.google.com/specimen/Geist",
    googleFontsMono: "https://fonts.google.com/specimen/Geist+Mono",
  },
  scale: [
    { name: "Display", size: 64, lineHeight: 1, letterSpacing: -0.045, weight: 500, use: "Hero and post headlines" },
    { name: "Heading 1", size: 44, lineHeight: 1.05, letterSpacing: -0.04, weight: 500, use: "Page titles" },
    { name: "Heading 2", size: 30, lineHeight: 1.12, letterSpacing: -0.03, weight: 500, use: "Section titles" },
    { name: "Heading 3", size: 20, lineHeight: 1.3, letterSpacing: -0.015, weight: 600, use: "Card titles" },
    { name: "Body", size: 16, lineHeight: 1.55, letterSpacing: 0, weight: 400, use: "Paragraphs" },
    { name: "Small", size: 13, lineHeight: 1.45, letterSpacing: 0, weight: 400, use: "Captions and helper text" },
  ] satisfies TypeStyle[],
} as const

export const LOGO_RULES = {
  /** Empty space around the logo, as a share of the logo's height. */
  clearSpace: 0.25,
  /** Smallest logo height on screen, px. */
  minHeightPx: 24,
  /** Smallest white tile, px. */
  minTilePx: 48,
  tile: {
    background: CORE_COLORS.white,
    /** Corner radius as a share of the tile's side. */
    radius: 0.22,
    /** The logo fits inside this share of the tile's side. */
    content: 0.62,
  },
} as const

export interface Inset {
  top: number
  right: number
  bottom: number
  left: number
}

export interface AvoidZone {
  label: string
  x: number
  y: number
  width: number
  height: number
}

export interface SocialFormat {
  id: string
  platform: string
  name: string
  width: number
  height: number
  /** Keep text and the logo inside these margins, px. */
  safe: Inset
  /** Areas covered by the app's own interface. */
  avoid: readonly AvoidZone[]
  /** Corner for the logo tile. */
  logoCorner: "top-left" | "bottom-left"
  /** Logo tile side, px. */
  logoTile: number
}

const even = (n: number): Inset => ({ top: n, right: n, bottom: n, left: n })

export const SOCIAL_FORMATS: readonly SocialFormat[] = [
  {
    id: "instagram-portrait",
    platform: "Instagram",
    name: "feed 4:5",
    width: 1080,
    height: 1350,
    safe: even(72),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 120,
  },
  {
    id: "instagram-square",
    platform: "Instagram",
    name: "feed 1:1",
    width: 1080,
    height: 1080,
    safe: even(72),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 120,
  },
  {
    id: "instagram-story",
    platform: "Instagram",
    name: "Story and Reels",
    width: 1080,
    height: 1920,
    safe: { top: 250, right: 140, bottom: 380, left: 72 },
    avoid: [
      { label: "Profile bar", x: 0, y: 0, width: 1080, height: 250 },
      { label: "Caption and reply", x: 0, y: 1540, width: 1080, height: 380 },
      { label: "Buttons", x: 940, y: 900, width: 140, height: 640 },
    ],
    logoCorner: "top-left",
    logoTile: 120,
  },
  {
    id: "linkedin-post",
    platform: "LinkedIn",
    name: "post",
    width: 1200,
    height: 627,
    safe: even(56),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 88,
  },
  {
    id: "linkedin-carousel",
    platform: "LinkedIn",
    name: "carousel",
    width: 1080,
    height: 1350,
    safe: even(72),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 120,
  },
  {
    id: "youtube-thumbnail",
    platform: "YouTube",
    name: "thumbnail",
    width: 1280,
    height: 720,
    safe: even(56),
    avoid: [{ label: "Video length", x: 1060, y: 630, width: 220, height: 90 }],
    logoCorner: "top-left",
    logoTile: 96,
  },
  {
    id: "x-post",
    platform: "X",
    name: "post",
    width: 1600,
    height: 900,
    safe: even(72),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 112,
  },
  {
    id: "threads-post",
    platform: "Threads",
    name: "post",
    width: 1080,
    height: 1350,
    safe: even(72),
    avoid: [],
    logoCorner: "bottom-left",
    logoTile: 120,
  },
]

export function getFormat(id: string): SocialFormat {
  const format = SOCIAL_FORMATS.find((f) => f.id === id)
  if (!format) throw new Error(`Unknown social format: ${id}`)
  return format
}

export interface SocialSize {
  width: number
  height: number
  formats: SocialFormat[]
  /** Transparent PNG with the safe area and logo slot marked. */
  guide: string
}

/** Formats grouped by pixel size, in the order they first appear. Formats
 * that share a size share one safe area. */
export function socialSizes(): SocialSize[] {
  const sizes: SocialSize[] = []
  for (const format of SOCIAL_FORMATS) {
    const found = sizes.find(
      (s) => s.width === format.width && s.height === format.height
    )
    if (found) found.formats.push(format)
    else
      sizes.push({
        width: format.width,
        height: format.height,
        formats: [format],
        guide: `/brand/layout-guides/rantai-layout-${format.width}x${format.height}.png`,
      })
  }
  return sizes
}

/** Type sizes in design px for posts of each size, as used by the example
 * posts. Keyed by "<width>x<height>"; formats that share a size share these. */
export const POST_TYPE: Readonly<
  Record<string, { headline: number; body: number; small: number }>
> = {
  "1080x1350": { headline: 88, body: 32, small: 26 },
  "1080x1080": { headline: 92, body: 30, small: 26 },
  "1080x1920": { headline: 112, body: 34, small: 28 },
  "1200x627": { headline: 54, body: 23, small: 20 },
  "1280x720": { headline: 80, body: 26, small: 22 },
  "1600x900": { headline: 104, body: 34, small: 26 },
}

export const postTypeFor = (width: number, height: number) => POST_TYPE[`${width}x${height}`]

/** "#0B3F6B" → [11, 63, 107]. */
export function hexToRgb(hex: Hex): [number, number, number] {
  const v = hex.replace("#", "")
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]
}

export type ColorRole = "accent" | "pale" | "ink"

/** CSS custom property name for a brand colour, e.g. --lakehouse-accent or
 * --agents-grey-500. The same names are used in tokens.json. */
export function cssVar(brand: BrandId, role: ColorRole | `grey-${(typeof NEUTRAL_STEPS)[number]}`) {
  return `--${brand}-${role}`
}

/** Every colour of a brand as [css var, hex], accent first. */
export function brandColorVars(brand: Brand): [string, Hex][] {
  return [
    [cssVar(brand.id, "accent"), brand.accent],
    [cssVar(brand.id, "pale"), brand.pale],
    [cssVar(brand.id, "ink"), brand.ink],
    ...brand.neutrals.map((hex, i): [string, Hex] => [cssVar(brand.id, `grey-${NEUTRAL_STEPS[i]}`), hex]),
  ]
}

/** WCAG relative luminance of a hex colour. */
export function relativeLuminance(hex: Hex): number {
  const value = hex.replace("#", "")
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrastRatio(a: Hex, b: Hex): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** "AAA", "AA", "AA large" or "Fail" for normal-size text. */
export function contrastGrade(ratio: number): "AAA" | "AA" | "AA large" | "Fail" {
  if (ratio >= 7) return "AAA"
  if (ratio >= 4.5) return "AA"
  if (ratio >= 3) return "AA large"
  return "Fail"
}
