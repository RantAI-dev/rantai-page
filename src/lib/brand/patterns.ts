/**
 * Background patterns: one per brand, drawn from its story rather than from
 * its logo. Calm on purpose: a texture to put text on, never the focus.
 *
 * Each pattern is a seamless tile (plain SVG markup, so apps can use it as a
 * CSS background or an SVG <pattern>) plus an optional one-off "feature"
 * drawn once over a large background, such as the Agents "now" line. The
 * asset script turns both into downloads under public/brand/patterns/.
 *
 * Plain data and string builders only, like tokens.ts: no React, no CSS.
 */

import { CORE_COLORS, getBrand, type BrandId, type Hex } from "./tokens"

export type PatternVariantId = "light" | "dark"

export interface PatternVariant {
  id: PatternVariantId
  /** Short name shown in the guide, e.g. "Paper" or "Deep". */
  label: string
  background: Hex
  /** Colour of the lines, dots or grain. */
  ink: Hex
  /** Opacity of the ink, 0 to 1. Kept low so text on top stays readable. */
  inkOpacity: number
  /** Colour of the one-off feature (now line, training curve), if any. */
  feature?: Hex
}

export interface BrandPattern {
  id: string
  brand: BrandId
  name: string
  /** Why it looks this way, in one line. */
  story: string
  /** Tile size in px at the 2048 px scale of the large background. */
  tile: { width: number; height: number }
  variants: readonly [PatternVariant, PatternVariant]
  /** Inner SVG markup of one tile, drawn at 0,0. Seamless at the edges. */
  draw: (v: PatternVariant) => string
  /** Markup drawn once over a square background of the given side. */
  feature?: (v: PatternVariant, side: number) => string
}

/** Side of the large background PNG, px. */
export const PATTERN_SIZE = 2048

const r = (n: number) => Math.round(n * 100) / 100

/** Draws a shape at its place and once more across each edge it may cross,
 * so a tile repeats without a seam. */
function wrapped(w: number, h: number, shape: (dx: number, dy: number) => string) {
  const out: string[] = []
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) out.push(shape(dx, dy))
  return out.join("")
}

// RantAI: "rantai" is Indonesian for chain. Rows of flat and edge-on links.
function chain(v: PatternVariant) {
  const W = 192
  const H = 224
  const sw = 5
  const stroke = `fill="none" stroke="${v.ink}" stroke-opacity="${v.inkOpacity}" stroke-width="${sw}"`
  const row = (y: number, x0: number) =>
    wrapped(
      W,
      H,
      (dx, dy) =>
        // Flat link, seen from the front.
        `<rect x="${x0 - 56 + dx}" y="${y - 22 + dy}" width="112" height="44" rx="22" ${stroke}/>` +
        // Edge-on link through the ends of its neighbours.
        `<rect x="${x0 + 40 + dx}" y="${y - 7 + dy}" width="112" height="14" rx="7" ${stroke}/>`
    )
  return row(56, 48) + row(168, 144)
}

// Agents: the hour grid of a work day, as behind the agents.rantai.dev hero.
function hours(v: PatternVariant) {
  const W = 384
  const H = 128
  const line = `stroke="${v.ink}" stroke-opacity="${v.inkOpacity}"`
  const half = `stroke="${v.ink}" stroke-opacity="${r(v.inkOpacity * 0.55)}"`
  return (
    `<path d="M0 1H${W}" ${line} stroke-width="2"/>` +
    `<path d="M0 ${H / 2 + 1}H${W}" ${half} stroke-width="2" stroke-dasharray="6 10"/>` +
    `<path d="M1 0V${H}" ${half} stroke-width="2"/>`
  )
}

function nowLine(v: PatternVariant, side: number) {
  const y = Math.round(side * 0.375) // an hour line plus a quarter: 09:15 on a 08:00 start
  const color = v.feature ?? CORE_COLORS.navy
  return (
    `<path d="M0 ${y}H${side}" stroke="${color}" stroke-width="4"/>` +
    `<circle cx="${Math.round(side * 0.09)}" cy="${y}" r="10" fill="${color}"/>`
  )
}

// Claw: clay on warm paper. Fine grain plus a slow, uneven wash.
function grain(v: PatternVariant) {
  const W = 512
  const ink = hexToRgb(v.ink)
  const matrix = (alpha: number) =>
    `0 0 0 0 ${r(ink[0] / 255)} 0 0 0 0 ${r(ink[1] / 255)} 0 0 0 0 ${r(ink[2] / 255)} 0 0 0 ${alpha} 0`
  return (
    `<filter id="g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/>` +
    `<feColorMatrix values="${matrix(r(v.inkOpacity * 4.5))}"/>` +
    `<feComponentTransfer><feFuncA type="discrete" tableValues="0 0 0.35 0.6 1"/></feComponentTransfer>` +
    `</filter>` +
    `<filter id="w" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.00390625" numOctaves="3" seed="3" stitchTiles="stitch"/>` +
    `<feColorMatrix values="${matrix(r(v.inkOpacity * 0.7))}"/>` +
    `</filter>` +
    `<rect width="${W}" height="${W}" filter="url(#w)"/>` +
    `<rect width="${W}" height="${W}" filter="url(#g)"/>`
  )
}

// Lakehouse: depth lines, like the contours of a lake bed.
function depth(v: PatternVariant) {
  const W = 512
  const H = 256
  const lines = [
    { y: 32, a: 10, b: 5, p: 0 },
    { y: 96, a: 14, b: 4, p: 1.4 },
    { y: 160, a: 9, b: 6, p: 2.6 },
    { y: 224, a: 13, b: 3, p: 4.1 },
  ]
  const wave = (y0: number, a: number, b: number, p: number) => {
    const pts: string[] = []
    for (let x = 0; x <= W; x += 8) {
      const t = (x / W) * Math.PI * 2
      pts.push(`${x} ${r(y0 + a * Math.sin(t + p) + b * Math.sin(2 * t + p * 1.7))}`)
    }
    return `M${pts.join("L")}`
  }
  const stroke = `fill="none" stroke="${v.ink}" stroke-opacity="${v.inkOpacity}" stroke-width="3" stroke-linecap="round"`
  return lines
    .map(({ y, a, b, p }) =>
      [-H, 0, H].map((dy) => `<path d="${wave(y + dy, a, b, p)}" ${stroke}/>`).join("")
    )
    .join("")
}

// LLMOps: the plot area of a training run. A quiet dot grid with a tick
// every fourth dot.
function plot(v: PatternVariant) {
  const W = 256
  const dots: string[] = []
  for (let x = 32; x < W; x += 64)
    for (let y = 32; y < W; y += 64)
      dots.push(`<circle cx="${x}" cy="${y}" r="3.5"/>`)
  const tick = `stroke="${v.ink}" stroke-width="3" stroke-linecap="round"`
  return (
    `<g fill="${v.ink}" fill-opacity="${v.inkOpacity}">${dots.join("")}</g>` +
    `<g stroke-opacity="${r(Math.min(1, v.inkOpacity * 1.6))}"><path d="M0 0H12M0 0V12M${W} 0H${W - 12}M${W} 0V12M0 ${W}H12M0 ${W}V${W - 12}M${W} ${W}H${W - 12}M${W} ${W}V${W - 12}" ${tick}/></g>`
  )
}

/** A falling training-loss curve, as [x, loss] pairs in 0..1 (loss 1 is the
 * top of the plot). Also used by the example posts. */
export function lossCurvePoints(steps = 48): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const x = i / steps
    const wobble = 0.012 * Math.sin(i * 1.9) + 0.008 * Math.sin(i * 4.3)
    pts.push([x, 0.08 + 0.78 * Math.exp(-4.2 * x) + wobble * (1 - x * 0.6)])
  }
  return pts
}

function lossCurve(v: PatternVariant, side: number) {
  const color = v.feature ?? v.ink
  const top = side * 0.5
  const height = side * 0.36
  const d = lossCurvePoints()
    .map(([x, y], i) => `${i ? "L" : "M"}${r(x * side)} ${r(top + (1 - y) * height)}`)
    .join("")
  return `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="0.32" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`
}

function hexToRgb(hex: Hex): [number, number, number] {
  const v = hex.replace("#", "")
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]
}

const rantai = getBrand("rantai")
const agents = getBrand("agents")
const claw = getBrand("claw")
const lakehouse = getBrand("lakehouse")
const llmops = getBrand("llmops")

export const PATTERNS: readonly BrandPattern[] = [
  {
    id: "rantai-chain",
    brand: "rantai",
    name: "Chain",
    story: "“Rantai” means chain: links that hold each other.",
    tile: { width: 192, height: 224 },
    variants: [
      { id: "light", label: "White", background: rantai.neutrals[0], ink: rantai.neutrals[7], inkOpacity: 0.055 },
      { id: "dark", label: "Black", background: rantai.neutrals[7], ink: rantai.neutrals[0], inkOpacity: 0.07 },
    ],
    draw: chain,
  },
  {
    id: "agents-hours",
    brand: "agents",
    name: "Work hours",
    story: "The hours of a work day, with a line at now.",
    tile: { width: 384, height: 128 },
    variants: [
      { id: "light", label: "White", background: agents.neutrals[0], ink: agents.neutrals[4], inkOpacity: 0.28, feature: CORE_COLORS.navy },
      { id: "dark", label: "Blue", background: agents.accent, ink: CORE_COLORS.white, inkOpacity: 0.16, feature: CORE_COLORS.white },
    ],
    draw: hours,
    feature: nowLine,
  },
  {
    id: "claw-paper",
    brand: "claw",
    name: "Paper",
    story: "Clay on warm paper: made by hand, not by a machine.",
    tile: { width: 512, height: 512 },
    variants: [
      { id: "light", label: "Paper", background: claw.neutrals[0], ink: claw.ink, inkOpacity: 0.05 },
      { id: "dark", label: "Clay", background: claw.accent, ink: claw.neutrals[7], inkOpacity: 0.07 },
    ],
    draw: grain,
  },
  {
    id: "lakehouse-depth",
    brand: "lakehouse",
    name: "Depth lines",
    story: "Contours of a lake bed: the deeper, the darker.",
    tile: { width: 512, height: 256 },
    variants: [
      { id: "light", label: "Surface", background: lakehouse.neutrals[0], ink: lakehouse.accent, inkOpacity: 0.1 },
      { id: "dark", label: "Deep", background: lakehouse.neutrals[6], ink: lakehouse.neutrals[2], inkOpacity: 0.1 },
    ],
    draw: depth,
  },
  {
    id: "llmops-plot",
    brand: "llmops",
    name: "Training plot",
    story: "The plot of a training run: a grid and a falling loss curve.",
    tile: { width: 256, height: 256 },
    variants: [
      { id: "light", label: "White", background: llmops.neutrals[0], ink: llmops.accent, inkOpacity: 0.2, feature: llmops.accent },
      { id: "dark", label: "Indigo", background: llmops.accent, ink: CORE_COLORS.white, inkOpacity: 0.2, feature: CORE_COLORS.white },
    ],
    draw: plot,
    feature: lossCurve,
  },
]

export function getPattern(brand: BrandId): BrandPattern {
  const pattern = PATTERNS.find((p) => p.brand === brand)
  if (!pattern) throw new Error(`No pattern for ${brand}`)
  return pattern
}

export function getVariant(pattern: BrandPattern, id: PatternVariantId): PatternVariant {
  return pattern.variants.find((v) => v.id === id) ?? pattern.variants[0]
}

/** Download paths for one variant. */
export function patternFiles(pattern: BrandPattern, variant: PatternVariantId) {
  const base = `/brand/patterns/${pattern.id}-${variant}`
  return { svg: `${base}-tile.svg`, png: `${base}-${PATTERN_SIZE}.png` }
}

/** One seamless tile, with its background, as a standalone SVG file. Pass
 * `transparent` for the ink alone, to lay over any colour. */
export function patternTileSvg(
  pattern: BrandPattern,
  variant: PatternVariantId,
  { transparent = false }: { transparent?: boolean } = {}
) {
  const v = getVariant(pattern, variant)
  const { width: w, height: h } = pattern.tile
  const bg = transparent ? "" : `<rect width="${w}" height="${h}" fill="${v.background}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg}${pattern.draw(v)}</svg>`
}

/** The large square background: the tile repeated, plus the feature. */
export function patternPosterSvg(
  pattern: BrandPattern,
  variant: PatternVariantId,
  side: number = PATTERN_SIZE
) {
  const v = getVariant(pattern, variant)
  const { width: w, height: h } = pattern.tile
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">` +
    `<defs><pattern id="t" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${pattern.draw(v)}</pattern></defs>` +
    `<rect width="${side}" height="${side}" fill="${v.background}"/>` +
    `<rect width="${side}" height="${side}" fill="url(#t)"/>` +
    (pattern.feature ? pattern.feature(v, side) : "") +
    `</svg>`
  )
}

/** An SVG string as a CSS url() value. */
export function svgUrl(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
