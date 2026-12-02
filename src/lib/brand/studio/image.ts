/**
 * An uploaded picture's frame and its non-destructive edits: crop, zoom and
 * pan (one rectangle), quarter turns, flips and a fine straighten. The
 * original file is never changed; the post draws it through these numbers
 * on screen and in the export alike.
 *
 * Coordinates: the crop is a rectangle in the picture *as seen* after its
 * quarter turn and flips, as fractions (0–1) of that view. `ratio` is the
 * crop's width / height in pixels, so the post can lay it out without
 * knowing the file's size.
 *
 * Plain data and pure functions: tested without a browser.
 */

import { z } from "zod"

export const FRAMES = ["browser", "window", "phone", "card", "none"] as const
export type ImageFrame = (typeof FRAMES)[number]

export const ASPECTS = ["frame", "free", "16:9", "4:3", "1:1", "9:16"] as const
export type CropAspect = (typeof ASPECTS)[number]

export type QuarterTurn = 0 | 90 | 180 | 270

export interface ImageCrop {
  x: number
  y: number
  w: number
  h: number
  /** Width / height of the crop in pixels. */
  ratio: number
  aspect: CropAspect
  rotate: QuarterTurn
  flipX: boolean
  flipY: boolean
  /** Fine turn in degrees, −15 to 15. */
  straighten: number
}

export const MAX_STRAIGHTEN = 15
export const MAX_ZOOM = 8
const MIN_SIDE = 0.02

/** The shape a frame shows a picture in, when the crop follows the frame. */
export const FRAME_RATIO: Readonly<Record<ImageFrame, number>> = {
  browser: 900 / 560,
  window: 900 / 560,
  card: 900 / 600,
  none: 900 / 600,
  phone: 9 / 19.5,
}

/** The ratio a preset asks for, or null for Free. */
export function aspectRatio(aspect: CropAspect, frame: ImageFrame): number | null {
  switch (aspect) {
    case "free":
      return null
    case "frame":
      return FRAME_RATIO[frame]
    default: {
      const [a, b] = aspect.split(":").map(Number)
      return a / b
    }
  }
}

/** A phone shows its screen's shape only: its crop always follows the frame. */
export const aspectsFor = (frame: ImageFrame): readonly CropAspect[] => (frame === "phone" ? ["frame"] : ASPECTS)

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const round = (v: number) => Math.round(v * 1e6) / 1e6

/** The picture's own width / height as seen (a quarter turn swaps them), from a crop. */
export const viewAspect = (c: Pick<ImageCrop, "ratio" | "w" | "h">) => (c.ratio * c.h) / c.w

/** The largest rectangle of a ratio inside a view of aspect `A`. */
export function maxRect(A: number, ratio: number) {
  const w = Math.min(1, ratio / A)
  return { w, h: (w * A) / ratio }
}

/** A rectangle moved back inside the picture. */
function inside<T extends { x: number; y: number; w: number; h: number }>(r: T): T {
  const w = clamp(r.w, MIN_SIDE, 1)
  const h = clamp(r.h, MIN_SIDE, 1)
  return { ...r, w: round(w), h: round(h), x: round(clamp(r.x, 0, 1 - w)), y: round(clamp(r.y, 0, 1 - h)) }
}

/** The crop a picture starts with: the frame's shape, as large as it goes, from the top left (what the post showed before any edit). */
export function defaultCrop(A: number, frame: ImageFrame): ImageCrop {
  const ratio = FRAME_RATIO[frame]
  const { w, h } = maxRect(A, ratio)
  // A phone screenshot keeps its middle; anything else its top left, where an app's interface starts.
  const x = frame === "phone" ? (1 - w) / 2 : 0
  return { x: round(x), y: 0, w: round(w), h: round(h), ratio, aspect: "frame", rotate: 0, flipX: false, flipY: false, straighten: 0 }
}

/** The same crop at another ratio: as large as it was where it can be, around the same centre. */
export function withRatio(c: ImageCrop, ratio: number, aspect: CropAspect = c.aspect): ImageCrop {
  const A = viewAspect(c)
  const max = maxRect(A, ratio)
  // Keep the zoom: the new rectangle's area follows the old one's.
  const k = Math.min(1, Math.sqrt((c.w * c.h) / (max.w * max.h)))
  const w = max.w * k
  const h = max.h * k
  const cx = c.x + c.w / 2
  const cy = c.y + c.h / 2
  return inside({ ...c, ratio, aspect, w, h, x: cx - w / 2, y: cy - h / 2 })
}

/** The crop in another frame: a crop that follows the frame takes the new
 * frame's shape (a phone always does); other presets keep theirs. */
export function cropForFrame(c: ImageCrop | null, frame: ImageFrame): ImageCrop | null {
  if (!c) return null
  if (frame === "phone" || c.aspect === "frame") return withRatio(c, FRAME_RATIO[frame], "frame")
  return c
}

/** How far the crop is zoomed in: 1 when it is as large as its ratio allows. */
export function zoomOf(c: ImageCrop): number {
  return maxRect(viewAspect(c), c.ratio).w / c.w
}

/** The crop at a zoom, around its centre. */
export function withZoom(c: ImageCrop, zoom: number): ImageCrop {
  const z = clamp(zoom, 1, MAX_ZOOM)
  const max = maxRect(viewAspect(c), c.ratio)
  const w = max.w / z
  const h = max.h / z
  return inside({ ...c, w, h, x: c.x + c.w / 2 - w / 2, y: c.y + c.h / 2 - h / 2 })
}

/** The crop moved by a fraction of the view. */
export const moved = (c: ImageCrop, dx: number, dy: number): ImageCrop => inside({ ...c, x: c.x + dx, y: c.y + dy })

/** A quarter turn, clockwise (`dir` 1) or not (−1): the crop turns with the picture. */
export function rotated(c: ImageCrop, dir: 1 | -1): ImageCrop {
  const rect =
    dir === 1 ? { x: 1 - (c.y + c.h), y: c.x, w: c.h, h: c.w } : { x: c.y, y: 1 - (c.x + c.w), w: c.h, h: c.w }
  // Turning a flipped picture: the flips trade axes (R·F = F'·R).
  const next: ImageCrop = {
    ...c,
    ...rect,
    ratio: 1 / c.ratio,
    rotate: ((((c.rotate + dir * 90) % 360) + 360) % 360) as QuarterTurn,
    flipX: c.flipY,
    flipY: c.flipX,
  }
  return inside(next)
}

/** A flip across the view's vertical axis (`x`) or horizontal axis (`y`); the crop mirrors with it. */
export function flipped(c: ImageCrop, axis: "x" | "y"): ImageCrop {
  return axis === "x" ? { ...c, flipX: !c.flipX, x: round(1 - c.x - c.w) } : { ...c, flipY: !c.flipY, y: round(1 - c.y - c.h) }
}

/** How much a straightened picture grows so a box of `ratio` stays covered. */
export function coverScale(degrees: number, ratio: number): number {
  const a = (Math.abs(degrees) * Math.PI) / 180
  return Math.cos(a) + Math.sin(a) * Math.max(ratio, 1 / ratio)
}

/**
 * Where to draw the picture so the crop fills a box `vw` × `vh` (design px):
 * the layer holds the whole turned picture, the image inside it is turned
 * and flipped, and the layer is straightened about the crop's centre.
 */
export function imageLayout(c: ImageCrop, vw: number, vh: number) {
  const lw = vw / c.w
  const lh = vh / c.h
  const turned = c.rotate === 90 || c.rotate === 270
  return {
    layer: { left: -c.x * lw, top: -c.y * lh, width: lw, height: lh },
    origin: { x: (c.x + c.w / 2) * lw, y: (c.y + c.h / 2) * lh },
    straighten: c.straighten,
    scale: c.straighten ? coverScale(c.straighten, vw / vh) : 1,
    /** The image element, before its turn: a quarter turn swaps its sides. */
    image: { width: turned ? lh : lw, height: turned ? lw : lh },
    transform: `scale(${c.flipX ? -1 : 1},${c.flipY ? -1 : 1}) rotate(${c.rotate}deg)`,
  }
}

/** The box a frame shows the picture in, design px: about the same area whatever the shape. */
export function viewportFor(frame: ImageFrame, ratio: number) {
  if (frame === "phone") return { w: 400, h: 400 / FRAME_RATIO.phone }
  const w = Math.min(900, Math.sqrt(900 * 560 * ratio))
  return { w, h: w / ratio }
}

const unit = z.number().min(0).max(1)

export const cropSchema = z
  .object({
    x: unit,
    y: unit,
    w: z.number().min(MIN_SIDE / 2).max(1),
    h: z.number().min(MIN_SIDE / 2).max(1),
    ratio: z.number().min(0.05).max(20),
    aspect: z.enum(ASPECTS),
    rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
    flipX: z.boolean(),
    flipY: z.boolean(),
    straighten: z.number().min(-MAX_STRAIGHTEN).max(MAX_STRAIGHTEN),
  })
  .refine((c) => c.x + c.w <= 1.0001 && c.y + c.h <= 1.0001, "Crop runs past the picture")
