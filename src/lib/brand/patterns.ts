/**
 * Background patterns: five or six per brand, each drawn from the brand's
 * story rather than from its logo. Calm on purpose: a texture to put text
 * on, never the focus. Names and one-line stories live in the `brand`
 * messages (patterns.rows.names / .stories).
 *
 * Each pattern is a seamless tile (plain SVG markup, so apps can use it as a
 * CSS background or an SVG <pattern>), plus an optional one-off "feature"
 * drawn once over a large background (the Agents "now" line), and "edge"
 * patterns that fade out toward the top left, where a headline goes. The
 * asset script turns them into downloads under public/brand/patterns/.
 *
 * Plain data and string builders only, like tokens.ts: no React, no CSS.
 */

import { CORE_COLORS, getBrand, hexToRgb, type Brand, type BrandId, type Hex } from "./tokens"

export type PatternVariantId = "light" | "dark"

export interface PatternVariant {
  id: PatternVariantId
  /** Short name shown in the guide, e.g. "Paper" or "Deep". Also used in
   * download file names. */
  label: string
  background: Hex
  /** Colour of the lines, dots or grain. */
  ink: Hex
  /** Opacity of the ink, 0 to 1. Kept low so text on top stays readable. */
  inkOpacity: number
  /** A second colour some patterns use (the now line, the loss curve). */
  feature?: Hex
  /** The brand colour on this background, for filled shapes (calendar). */
  accent?: Hex
}

/** Texture: quiet, full bleed. Graphic: bolder, for a feature background.
 * Edge: fades out toward the top left, where the headline goes. */
export type PatternKind = "texture" | "graphic" | "edge"

export interface BrandPattern {
  id: string
  brand: BrandId
  /** English name, also used in download file names. */
  name: string
  kind: PatternKind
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

/** A small seeded random generator, so organic patterns are the same every
 * time they are drawn. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const stroke = (v: PatternVariant, width: number, k = 1, color = v.ink) =>
  `fill="none" stroke="${color}" stroke-opacity="${r(Math.min(1, v.inkOpacity * k))}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`
const fill = (v: PatternVariant, k = 1, color = v.ink) =>
  `fill="${color}" fill-opacity="${r(Math.min(1, v.inkOpacity * k))}"`

/** A closed smooth blob around (cx, cy): a circle with a few slow bumps. */
function blob(cx: number, cy: number, radius: number, next: () => number, points = 9, wobble = 0.22) {
  const pts: [number, number][] = []
  const phase = next() * Math.PI * 2
  const bumps = [next(), next(), next()]
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2
    const k =
      1 +
      wobble *
        (bumps[0] * Math.sin(2 * a + phase) + bumps[1] * Math.sin(3 * a + phase * 2) * 0.6 + bumps[2] * Math.cos(a + phase) * 0.5)
    pts.push([cx + Math.cos(a) * radius * k, cy + Math.sin(a) * radius * k])
  }
  // Catmull-Rom through the points, as cubic Béziers.
  let d = `M${r(pts[0][0])} ${r(pts[0][1])}`
  for (let i = 0; i < points; i++) {
    const p0 = pts[(i - 1 + points) % points]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % points]
    const p3 = pts[(i + 2) % points]
    d += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`
  }
  return `${d}Z`
}

/** A horizontal wave across a tile `w` wide, periodic so it tiles. */
function wave(w: number, y0: number, a: number, b: number, p: number, step = 8) {
  const pts: string[] = []
  for (let x = 0; x <= w; x += step) {
    const t = (x / w) * Math.PI * 2
    pts.push(`${x} ${r(y0 + a * Math.sin(t + p) + b * Math.sin(2 * t + p * 1.7))}`)
  }
  return `M${pts.join("L")}`
}

/* ------------------------------------------------------------------ */
/* RantAI: "rantai" is Indonesian for chain                            */
/* ------------------------------------------------------------------ */

function chainRows(v: PatternVariant) {
  const W = 192
  const H = 224
  const s = stroke(v, 5)
  const row = (y: number, x0: number) =>
    wrapped(
      W,
      H,
      (dx, dy) =>
        // Flat link, seen from the front, and an edge-on link through the
        // ends of its neighbours.
        `<rect x="${x0 - 56 + dx}" y="${y - 22 + dy}" width="112" height="44" rx="22" ${s}/>` +
        `<rect x="${x0 + 40 + dx}" y="${y - 7 + dy}" width="112" height="14" rx="7" ${s}/>`
    )
  return row(56, 48) + row(168, 144)
}

function chainDiagonal(v: PatternVariant) {
  const W = 256
  const s = stroke(v, 5)
  return wrapped(
    W,
    W,
    (dx, dy) =>
      `<g transform="translate(${dx} ${dy}) rotate(45)"><rect x="-110" y="-22" width="220" height="44" rx="22" ${s}/></g>` +
      `<g transform="translate(${128 + dx} ${128 + dy}) rotate(45)"><rect x="-90" y="-8" width="180" height="16" rx="8" ${s}/></g>`
  )
}

function chainMail(v: PatternVariant) {
  const W = 128
  const s = stroke(v, 4)
  return wrapped(
    W,
    W,
    (dx, dy) =>
      `<rect x="${-18 + dx}" y="${16 + dy}" width="100" height="32" rx="16" ${s}/>` +
      `<rect x="${80 + dx}" y="${46 + dy}" width="32" height="100" rx="16" ${s}/>`
  )
}

function chainLong(v: PatternVariant) {
  const W = 512
  const s = stroke(v, 9, 1.4)
  return wrapped(
    W,
    W,
    (dx, dy) =>
      `<rect x="${-22 + dx}" y="${201 + dy}" width="300" height="110" rx="55" ${s}/>` +
      `<rect x="${254 + dx}" y="${238 + dy}" width="260" height="36" rx="18" ${s}/>`
  )
}

function chainDots(v: PatternVariant) {
  const W = 112
  const s = stroke(v, 3.5, 1.3)
  return wrapped(
    W,
    W,
    (dx, dy) =>
      `<rect x="${14 + dx}" y="${22 + dy}" width="28" height="12" rx="6" ${s}/>` +
      `<rect x="${70 + dx}" y="${78 + dy}" width="28" height="12" rx="6" ${s}/>`
  )
}

/* ------------------------------------------------------------------ */
/* Agents: a work day, with a person who says yes                      */
/* ------------------------------------------------------------------ */

function hours(v: PatternVariant) {
  const W = 384
  const H = 128
  return (
    `<path d="M0 1H${W}" ${stroke(v, 2)}/>` +
    `<path d="M0 ${H / 2 + 1}H${W}" ${stroke(v, 2, 0.55)} stroke-dasharray="6 10"/>` +
    `<path d="M1 0V${H}" ${stroke(v, 2, 0.55)}/>`
  )
}

/** The hour grid drawn bolder, for the edge composition, where it has to
 * read in a corner on its own. */
function hoursBold(v: PatternVariant) {
  const W = 384
  const H = 128
  return (
    `<path d="M0 2H${W}" ${stroke(v, 4)}/>` +
    `<path d="M0 ${H / 2 + 2}H${W}" ${stroke(v, 3, 0.6)} stroke-dasharray="8 12"/>` +
    `<path d="M2 0V${H}" ${stroke(v, 3, 0.6)}/>`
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

function calendar(v: PatternVariant) {
  const W = 768
  const H = 512
  const col = W / 4
  const color = v.accent ?? v.ink
  const blocks: [number, number, number][] = [
    [0, 40, 120],
    [0, 300, 80],
    [1, 120, 160],
    [1, 400, 70],
    [2, 24, 70],
    [2, 216, 110],
    [3, 160, 90],
    [3, 360, 120],
  ]
  let out = ""
  for (let i = 0; i < 4; i++) out += `<path d="M${i * col + 1} 0V${H}" ${stroke(v, 2, 0.6)}/>`
  for (const [c, y, h] of blocks)
    out +=
      `<rect x="${c * col + 14}" y="${y}" width="${col - 28}" height="${h}" rx="10" ${fill(v, 0.55, color)}/>` +
      `<rect x="${c * col + 14}" y="${y}" width="8" height="${h}" rx="4" ${fill(v, 1.6, color)}/>`
  return out
}

function checkpoints(v: PatternVariant) {
  const W = 576
  const H = 384
  const row = (y: number, xs: number[], done: number) =>
    `<path d="M0 ${y}H${W}" ${stroke(v, 3)}/>` +
    xs
      .map((x, i) =>
        wrapped(W, H, (dx, dy) =>
          i < done
            ? `<circle cx="${x + dx}" cy="${y + dy}" r="14" ${fill(v, 1.4)}/>`
            : `<circle cx="${x + dx}" cy="${y + dy}" r="13" ${stroke(v, 3, 1.4)}/>`
        )
      )
      .join("")
  return row(96, [48, 240, 432], 2) + row(288, [144, 336, 528], 1)
}

function checks(v: PatternVariant) {
  const W = 192
  const s = stroke(v, 6, 1.2)
  const check = (x: number, y: number) => `<path d="M${x - 16} ${y}L${x - 5} ${y + 11}L${x + 17} ${y - 13}" ${s}/>`
  return wrapped(W, W, (dx, dy) => check(48 + dx, 52 + dy) + check(144 + dx, 148 + dy))
}

/* ------------------------------------------------------------------ */
/* Claw: clay on warm paper, an agent that chats in your apps          */
/* ------------------------------------------------------------------ */

function paper(v: PatternVariant) {
  const W = 512
  const ink = hexToRgb(v.ink)
  const matrix = (alpha: number) =>
    `0 0 0 0 ${r(ink[0] / 255)} 0 0 0 0 ${r(ink[1] / 255)} 0 0 0 0 ${r(ink[2] / 255)} 0 0 0 ${alpha} 0`
  const next = rng(11)
  let fibres = ""
  for (let i = 0; i < 26; i++) {
    const x = next() * W
    const y = next() * W
    const a = next() * Math.PI
    const len = 14 + next() * 30
    const bend = (next() - 0.5) * 10
    const x2 = x + Math.cos(a) * len
    const y2 = y + Math.sin(a) * len
    const d = `M${r(x)} ${r(y)}Q${r((x + x2) / 2 + bend)} ${r((y + y2) / 2 - bend)} ${r(x2)} ${r(y2)}`
    fibres += wrapped(W, W, (dx, dy) => `<path transform="translate(${dx} ${dy})" d="${d}" ${stroke(v, 1.6, 1.1)}/>`)
  }
  return (
    `<filter id="g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" stitchTiles="stitch"/>` +
    `<feColorMatrix values="${matrix(r(v.inkOpacity * 5.4))}"/>` +
    `<feComponentTransfer><feFuncA type="discrete" tableValues="0 0 0 0.5 1"/></feComponentTransfer>` +
    `</filter>` +
    `<rect width="${W}" height="${W}" filter="url(#g)"/>` +
    fibres
  )
}

function clay(v: PatternVariant) {
  const W = 768
  const next = rng(5)
  let out = ""
  for (let i = 0; i < 7; i++) {
    const cx = next() * W
    const cy = next() * W
    const rad = 34 + next() * 70
    const d = blob(0, 0, rad, next)
    const k = 0.7 + next() * 0.8
    out += wrapped(W, W, (dx, dy) => `<path transform="translate(${r(cx + dx)} ${r(cy + dy)})" d="${d}" ${fill(v, k)}/>`)
  }
  return out
}

function bubbles(v: PatternVariant) {
  const W = 640
  const H = 432
  const s = stroke(v, 4, 1.2)
  const bubble = (x: number, y: number, w: number, h: number, side: "in" | "out") => {
    // A rounded bubble with a small tail at the bottom corner.
    const tail =
      side === "in"
        ? `M${x + 6} ${y + h - 10}L${x - 10} ${y + h + 6}L${x + 22} ${y + h - 2}`
        : `M${x + w - 6} ${y + h - 10}L${x + w + 10} ${y + h + 6}L${x + w - 22} ${y + h - 2}`
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${s}/><path d="${tail}" ${s}/>`
  }
  return wrapped(
    W,
    H,
    (dx, dy) =>
      bubble(48 + dx, 40 + dy, 248, 72, "in") +
      bubble(344 + dx, 164 + dy, 232, 64, "out") +
      bubble(48 + dx, 300 + dy, 184, 64, "in")
  )
}

function prompt(v: PatternVariant) {
  const W = 256
  const H = 192
  const s = stroke(v, 6, 1.2)
  const mark = (x: number, y: number) =>
    `<path d="M${x} ${y - 14}L${x + 14} ${y}L${x} ${y + 14}" ${s}/><path d="M${x + 26} ${y + 14}H${x + 50}" ${s}/>`
  return wrapped(W, H, (dx, dy) => mark(36 + dx, 52 + dy) + mark(164 + dx, 148 + dy))
}

function topo(v: PatternVariant) {
  const W = 768
  let out = ""
  for (const [cx, cy, seed] of [
    [200, 220, 23],
    [580, 600, 29],
  ]) {
    for (let ring = 1; ring <= 5; ring++) {
      const d = blob(0, 0, ring * 46, rng(seed), 10, 0.18)
      out += wrapped(W, W, (dx, dy) => `<path transform="translate(${cx + dx} ${cy + dy})" d="${d}" ${stroke(v, 3)}/>`)
    }
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Lakehouse: water, depth and layers                                  */
/* ------------------------------------------------------------------ */

function depth(v: PatternVariant) {
  const W = 512
  const H = 256
  const lines = [
    { y: 32, a: 10, b: 5, p: 0 },
    { y: 96, a: 14, b: 4, p: 1.4 },
    { y: 160, a: 9, b: 6, p: 2.6 },
    { y: 224, a: 13, b: 3, p: 4.1 },
  ]
  return lines
    .map(({ y, a, b, p }) => [-H, 0, H].map((dy) => `<path d="${wave(W, y + dy, a, b, p)}" ${stroke(v, 3)}/>`).join(""))
    .join("")
}

function ripples(v: PatternVariant) {
  const W = 768
  let out = ""
  for (const [cx, cy] of [
    [192, 200],
    [584, 576],
  ])
    [44, 100, 168, 246].forEach((rad, i) => {
      out += wrapped(W, W, (dx, dy) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="${rad}" ${stroke(v, 3, 1.3 - i * 0.22)}/>`)
    })
  return out
}

function risingBubbles(v: PatternVariant) {
  const W = 512
  const next = rng(31)
  let out = ""
  for (let i = 0; i < 22; i++) {
    const x = next() * W
    const y = next() * W
    const rad = 4 + next() * next() * 18
    out += wrapped(W, W, (dx, dy) => `<circle cx="${r(x + dx)}" cy="${r(y + dy)}" r="${r(rad)}" ${stroke(v, 2.5, 1.4)}/>`)
  }
  return out
}

function strata(v: PatternVariant) {
  const W = 512
  // Bronze, Silver, Gold: three layers, each a little denser than the last.
  const edges = [
    { y: 0, a: 10, b: 4, p: 0.3 },
    { y: 128, a: 14, b: 5, p: 1.9 },
    { y: 256, a: 12, b: 6, p: 3.3 },
    { y: 384, a: 10, b: 4, p: 0.3 },
  ]
  const pts = (e: (typeof edges)[number]) =>
    wave(W, e.y, e.a, e.b, e.p, 16)
      .slice(1)
      .split("L")
  let out = ""
  for (let i = 0; i < 3; i++) {
    const top = pts(edges[i])
    const bottom = pts(edges[i + 1]).reverse()
    out += `<path d="M${top.join("L")}L${bottom.join("L")}Z" ${fill(v, 0.35 + i * 0.45)}/>`
  }
  return out
}

function caustics(v: PatternVariant) {
  const W = 512
  let out = ""
  for (const [y, a, b, p] of [
    [40, 26, 10, 0],
    [168, 30, 8, 2.2],
    [296, 24, 12, 4],
    [424, 28, 9, 1.1],
  ] as const) {
    out += [-W, 0, W].map((dy) => `<path d="${wave(W, y + dy, a, b, p)}" ${stroke(v, 3)}/>`).join("")
    // The same waves turned on their side cross them into soft cells.
    out += [-W, 0, W]
      .map((dx) => `<path transform="translate(${W + dx} 0) rotate(90)" d="${wave(W, y, a, b, p + 1)}" ${stroke(v, 3)}/>`)
      .join("")
  }
  return out
}

/* ------------------------------------------------------------------ */
/* LLMOps: the lab, where models are trained and scored                */
/* ------------------------------------------------------------------ */

function plot(v: PatternVariant) {
  const W = 256
  const dots: string[] = []
  for (let x = 32; x < W; x += 64) for (let y = 32; y < W; y += 64) dots.push(`<circle cx="${x}" cy="${y}" r="3.5"/>`)
  return (
    `<g ${fill(v)}>${dots.join("")}</g>` +
    `<path d="M0 0H12M0 0V12M${W} 0H${W - 12}M${W} 0V12M0 ${W}H12M0 ${W}V${W - 12}M${W} ${W}H${W - 12}M${W} ${W}V${W - 12}" ${stroke(v, 3, 1.6)}/>`
  )
}

/** A falling training-loss curve, as [x, loss] pairs in 0..1 (loss 1 is the
 * top of the plot). Also used by the example posts. */
export function lossCurvePoints(steps = 48, rate = 4.2, seed = 1): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const x = i / steps
    const wobble = 0.012 * Math.sin(i * 1.9 * seed) + 0.008 * Math.sin(i * 4.3 * seed)
    pts.push([x, 0.08 + 0.78 * Math.exp(-rate * x) + wobble * (1 - x * 0.6)])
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

function runs(v: PatternVariant) {
  const cells: [number, number, number, number][] = [
    [0, 0, 3.4, 1],
    [256, 0, 5.6, 1.3],
    [0, 192, 2.6, 0.8],
    [256, 192, 4.4, 1.7],
  ]
  return cells
    .map(([x, y, rate, seed]) => {
      const d = lossCurvePoints(24, rate, seed)
        .map(([px, py], i) => `${i ? "L" : "M"}${r(x + 36 + px * 184)} ${r(y + 24 + (1 - py) * 128)}`)
        .join("")
      return `<path d="M${x + 36} ${y + 24}V${y + 160}H${x + 220}" ${stroke(v, 2, 0.7)}/><path d="${d}" ${stroke(v, 3.5, 1.3)}/>`
    })
    .join("")
}

function dotMatrix(v: PatternVariant) {
  const next = rng(41)
  let out = ""
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const rad = 2 + next() * next() * 9
      out += `<circle cx="${16 + i * 32}" cy="${16 + j * 32}" r="${r(rad)}"/>`
    }
  return `<g ${fill(v, 1.2)}>${out}</g>`
}

function steps(v: PatternVariant) {
  const H = 256
  // A step learning-rate schedule: drops at fixed points, then holds.
  const d = `M0 40H192V96H384V140H576V176H768`
  return (
    [-H, 0, H].map((dy) => `<path transform="translate(0 ${dy})" d="${d}" ${stroke(v, 4, 1.2)}/>`).join("") +
    [-H, 0, H]
      .map((dy) => `<path transform="translate(0 ${dy + 128})" d="${d}" ${stroke(v, 2, 0.6)} stroke-dasharray="2 10"/>`)
      .join("")
  )
}

function lattice(v: PatternVariant) {
  const W = 512
  const cols = [
    { x: 64, ys: [72, 192, 312] },
    { x: 256, ys: [48, 144, 240, 336] },
    { x: 448, ys: [72, 192, 312] },
  ]
  const edges = (a: { x: number; ys: number[] }, b: { x: number; ys: number[] }) =>
    a.ys.flatMap((y1) => b.ys.map((y2) => `<path d="M${a.x} ${y1}L${b.x} ${y2}" ${stroke(v, 1.6, 0.55)}/>`)).join("")
  let out = edges(cols[0], cols[1]) + edges(cols[1], cols[2])
  // Into the next tile's first column, and from the previous tile's last.
  out += edges(cols[2], { x: cols[0].x + W, ys: cols[0].ys })
  out += edges({ x: cols[2].x - W, ys: cols[2].ys }, cols[0])
  for (const c of cols) for (const y of c.ys) out += `<circle cx="${c.x}" cy="${y}" r="9" ${fill(v, 1.6)}/>`
  return out
}

function evalGrid(v: PatternVariant) {
  const next = rng(53)
  let out = ""
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = 12 + i * 64
      const y = 12 + j * 64
      out +=
        next() < 0.62
          ? `<rect x="${x}" y="${y}" width="40" height="40" rx="8" ${fill(v, 1.1)}/>`
          : `<rect x="${x + 1.5}" y="${y + 1.5}" width="37" height="37" rx="7" ${stroke(v, 3, 1.1)}/>`
    }
  return out
}

/* ------------------------------------------------------------------ */
/* The list                                                            */
/* ------------------------------------------------------------------ */

/** Each brand's two backgrounds and what the ink is on each. */
function variants(brand: Brand, light: number, dark: number): readonly [PatternVariant, PatternVariant] {
  switch (brand.id) {
    case "rantai":
      return [
        { id: "light", label: "White", background: brand.neutrals[0], ink: brand.neutrals[7], inkOpacity: light },
        { id: "dark", label: "Black", background: brand.neutrals[7], ink: brand.neutrals[0], inkOpacity: dark },
      ]
    case "agents":
      return [
        {
          id: "light",
          label: "White",
          background: brand.neutrals[0],
          ink: brand.neutrals[4],
          inkOpacity: light,
          feature: CORE_COLORS.navy,
          accent: brand.accent,
        },
        {
          id: "dark",
          label: "Blue",
          background: brand.accent,
          ink: CORE_COLORS.white,
          inkOpacity: dark,
          feature: CORE_COLORS.white,
          accent: CORE_COLORS.white,
        },
      ]
    case "claw":
      return [
        { id: "light", label: "Paper", background: brand.neutrals[0], ink: brand.ink, inkOpacity: light },
        { id: "dark", label: "Clay", background: brand.accent, ink: brand.neutrals[0], inkOpacity: dark },
      ]
    case "lakehouse":
      return [
        { id: "light", label: "Surface", background: brand.neutrals[0], ink: brand.accent, inkOpacity: light },
        { id: "dark", label: "Deep", background: brand.neutrals[6], ink: brand.neutrals[2], inkOpacity: dark },
      ]
    case "llmops":
      return [
        {
          id: "light",
          label: "White",
          background: brand.neutrals[0],
          ink: brand.accent,
          inkOpacity: light,
          feature: brand.accent,
        },
        {
          id: "dark",
          label: "Indigo",
          background: brand.accent,
          ink: CORE_COLORS.white,
          inkOpacity: dark,
          feature: CORE_COLORS.white,
        },
      ]
  }
}

type Def = Omit<BrandPattern, "variants" | "brand"> & { opacity: [number, number] }

const t = (width: number, height = width) => ({ width, height })

const DEFS: Record<BrandId, Def[]> = {
  rantai: [
    { id: "rantai-chain", name: "Chain", kind: "texture", tile: t(192, 224), opacity: [0.055, 0.07], draw: chainRows },
    { id: "rantai-chain-diagonal", name: "Diagonal chain", kind: "texture", tile: t(256), opacity: [0.06, 0.08], draw: chainDiagonal },
    { id: "rantai-chain-mail", name: "Chain mail", kind: "texture", tile: t(128), opacity: [0.05, 0.065], draw: chainMail },
    { id: "rantai-link-dots", name: "Link dots", kind: "texture", tile: t(112), opacity: [0.09, 0.11], draw: chainDots },
    { id: "rantai-long-chain", name: "Long chain", kind: "graphic", tile: t(512), opacity: [0.08, 0.1], draw: chainLong },
    { id: "rantai-chain-edge", name: "Chain edge", kind: "edge", tile: t(192, 224), opacity: [0.17, 0.18], draw: chainRows },
  ],
  agents: [
    { id: "agents-hours", name: "Work hours", kind: "texture", tile: t(384, 128), opacity: [0.28, 0.16], draw: hours, feature: nowLine },
    { id: "agents-calendar", name: "Calendar", kind: "graphic", tile: t(768, 512), opacity: [0.1, 0.1], draw: calendar },
    { id: "agents-checkpoints", name: "Checkpoints", kind: "texture", tile: t(576, 384), opacity: [0.2, 0.14], draw: checkpoints },
    { id: "agents-checks", name: "Approvals", kind: "texture", tile: t(192), opacity: [0.2, 0.12], draw: checks },
    { id: "agents-hours-edge", name: "Hours edge", kind: "edge", tile: t(384, 128), opacity: [0.4, 0.28], draw: hoursBold, feature: nowLine },
  ],
  claw: [
    { id: "claw-paper", name: "Paper", kind: "texture", tile: t(512), opacity: [0.1, 0.09], draw: paper },
    { id: "claw-clay", name: "Clay", kind: "graphic", tile: t(768), opacity: [0.07, 0.09], draw: clay },
    { id: "claw-chat", name: "Chat", kind: "texture", tile: t(640, 432), opacity: [0.1, 0.12], draw: bubbles },
    { id: "claw-prompt", name: "Prompt", kind: "texture", tile: t(256, 192), opacity: [0.1, 0.12], draw: prompt },
    { id: "claw-topo", name: "Topography", kind: "texture", tile: t(768), opacity: [0.1, 0.12], draw: topo },
    { id: "claw-clay-edge", name: "Clay edge", kind: "edge", tile: t(768), opacity: [0.16, 0.18], draw: clay },
  ],
  lakehouse: [
    { id: "lakehouse-depth", name: "Depth lines", kind: "texture", tile: t(512, 256), opacity: [0.14, 0.1], draw: depth },
    { id: "lakehouse-ripples", name: "Ripples", kind: "texture", tile: t(768), opacity: [0.1, 0.1], draw: ripples },
    { id: "lakehouse-bubbles", name: "Bubbles", kind: "texture", tile: t(512), opacity: [0.1, 0.11], draw: risingBubbles },
    { id: "lakehouse-strata", name: "Strata", kind: "graphic", tile: t(512, 384), opacity: [0.05, 0.06], draw: strata },
    { id: "lakehouse-caustics", name: "Caustics", kind: "texture", tile: t(512), opacity: [0.07, 0.07], draw: caustics },
    { id: "lakehouse-depth-edge", name: "Depth edge", kind: "edge", tile: t(512, 256), opacity: [0.24, 0.22], draw: depth },
  ],
  llmops: [
    { id: "llmops-plot", name: "Training plot", kind: "texture", tile: t(256), opacity: [0.27, 0.2], draw: plot, feature: lossCurve },
    { id: "llmops-runs", name: "Runs", kind: "texture", tile: t(512, 384), opacity: [0.12, 0.13], draw: runs },
    { id: "llmops-dot-matrix", name: "Dot matrix", kind: "texture", tile: t(384), opacity: [0.12, 0.13], draw: dotMatrix },
    { id: "llmops-steps", name: "Steps", kind: "texture", tile: t(768, 256), opacity: [0.12, 0.13], draw: steps },
    { id: "llmops-lattice", name: "Lattice", kind: "graphic", tile: t(512, 384), opacity: [0.14, 0.15], draw: lattice },
    { id: "llmops-eval-edge", name: "Eval edge", kind: "edge", tile: t(320), opacity: [0.15, 0.17], draw: evalGrid },
  ],
}

export const PATTERNS: readonly BrandPattern[] = (Object.keys(DEFS) as BrandId[]).flatMap((id) => {
  const brand = getBrand(id)
  return DEFS[id].map(({ opacity, ...def }) => ({ ...def, brand: id, variants: variants(brand, opacity[0], opacity[1]) }))
})

/** The brand's signature pattern (its first). */
export function getPattern(brand: BrandId): BrandPattern {
  const pattern = PATTERNS.find((p) => p.brand === brand)
  if (!pattern) throw new Error(`No pattern for ${brand}`)
  return pattern
}

export function getPatternById(id: string): BrandPattern {
  const pattern = PATTERNS.find((p) => p.id === id)
  if (!pattern) throw new Error(`Unknown pattern: ${id}`)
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

/** The large square background: the tile repeated, plus the feature. Edge
 * patterns are at full strength in the bottom-right corner and fade to clean
 * space toward the top left, where the headline goes. */
export function patternPosterSvg(pattern: BrandPattern, variant: PatternVariantId, side: number = PATTERN_SIZE) {
  const v = getVariant(pattern, variant)
  const { width: w, height: h } = pattern.tile
  const edge = pattern.kind === "edge"
  const fade = edge
    ? `<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0.18" stop-color="#fff" stop-opacity="0"/><stop offset="0.6" stop-color="#fff"/></linearGradient>` +
      `<mask id="m" maskContentUnits="userSpaceOnUse"><rect width="${side}" height="${side}" fill="url(#f)"/></mask>`
    : ""
  const layer = `<rect width="${side}" height="${side}" fill="url(#t)"/>` + (pattern.feature ? pattern.feature(v, side) : "")
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">` +
    `<defs><pattern id="t" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${pattern.draw(v)}</pattern>${fade}</defs>` +
    `<rect width="${side}" height="${side}" fill="${v.background}"/>` +
    (edge ? `<g mask="url(#m)">${layer}</g>` : layer) +
    `</svg>`
  )
}

/** An SVG string as a CSS url() value. */
export function svgUrl(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** An SVG string as an <img> src. */
export function svgDataUri(svg: string) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
