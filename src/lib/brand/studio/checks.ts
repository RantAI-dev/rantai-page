/**
 * The checks run on a drawn post: headline and sub line length, text in an
 * app's own interface or past the safe margin, a visual squeezed too small,
 * contrast and banned words. The editor measures the post in the browser
 * (`components/admin/studio/measure.ts`); this file only decides, so it can
 * be tested without a browser.
 *
 * Each warning names a message key (`studio.checks.<kind>`) and its values;
 * the editor writes the sentence.
 */

import { BANNED_COPY } from "../examples"
import type { AvoidZone } from "../tokens"
import { COVER_CROPS, cropRect, getStudioFormat, isSplit, type CoverCropId } from "./formats"
import { subContrast } from "./palette"
import { TEMPLATES, type Design } from "./templates"

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** One part of the post, measured in design px. */
export interface MeasuredSlot {
  /** "headline", "sub", "eyebrow", "logo", "visual", "url", "note", "commands", "slides.1.headline"… */
  slot: string
  rect: Rect
  /** Lines of text, for text slots. */
  lines?: number
  empty?: boolean
}

export interface Measurement {
  slots: MeasuredSlot[]
  /** How far the visual was scaled down to fit, 0–1; null without one. */
  visualScale: number | null
}

export type WarningKind =
  | "headlineEmpty"
  | "headlineLines"
  | "subLines"
  | "zone"
  | "safe"
  | "visualSmall"
  | "contrast"
  | "voice"

export interface Warning {
  id: string
  kind: WarningKind
  /** The slot to outline on the post. */
  slot: string | null
  values: Record<string, string | number>
  rect: Rect | null
  zone?: AvoidZone
  /** A one-click fix the editor knows how to apply. */
  fix?: "subStrong"
}

export const MAX_SUB_LINES = 2
export const MIN_VISUAL_SCALE = 0.55
export const MIN_CONTRAST = 4.5

/** The part name a warning shows ("Headline", "Sub line"…) as a key. */
export function slotPart(slot: string): string {
  return slot.split(".").pop() ?? slot
}

const TOLERANCE = 3

function overlaps(r: Rect, z: AvoidZone) {
  return (
    r.x < z.x + z.width - TOLERANCE &&
    r.x + r.w > z.x + TOLERANCE &&
    r.y < z.y + z.height - TOLERANCE &&
    r.y + r.h > z.y + TOLERANCE
  )
}

/** Banned words in the design's words, the first one found. */
export function bannedWord(design: Pick<Design, "slots" | "slides">): string | null {
  const words = [
    design.slots.headline,
    design.slots.sub,
    design.slots.eyebrow,
    ...(design.slides ?? []).flatMap((s) => [s.headline, s.sub, s.kicker]),
  ]
    .join(" ")
    .toLowerCase()
  const hit = BANNED_COPY.find((w) => words.includes(w))
  return hit ? hit.replace(/-$/, "") : null
}

export function checkDesign(design: Design, m: Measurement): Warning[] {
  const out: Warning[] = []
  const f = getStudioFormat(design.format)
  const tpl = TEMPLATES[design.template]
  const maxLines = isSplit(f) ? tpl.splitMaxLines : tpl.maxLines
  const find = (part: string) => m.slots.find((s) => slotPart(s.slot) === part)

  const head = find("headline")
  if (head) {
    if (head.empty) {
      out.push({ id: "headline-empty", kind: "headlineEmpty", slot: head.slot, values: {}, rect: head.rect })
    } else if ((head.lines ?? 1) > maxLines) {
      out.push({ id: "headline-lines", kind: "headlineLines", slot: head.slot, values: { lines: head.lines!, max: maxLines }, rect: head.rect })
    }
  }

  const sub = find("sub")
  if (sub && !sub.empty && (sub.lines ?? 1) > MAX_SUB_LINES) {
    out.push({ id: "sub-lines", kind: "subLines", slot: sub.slot, values: { lines: sub.lines!, max: MAX_SUB_LINES }, rect: sub.rect })
  }

  // App zones (a story's profile bar, a video's length badge) and the safe margin.
  const seen = new Set<string>()
  for (const s of m.slots) {
    if (s.empty) continue
    if (s.rect.w < 1 || s.rect.h < 1) continue
    const part = slotPart(s.slot)
    for (const z of f.avoid) {
      const key = `${part}:${z.label}`
      if (overlaps(s.rect, z) && !seen.has(key)) {
        seen.add(key)
        out.push({ id: `zone-${key}`, kind: "zone", slot: s.slot, values: { part, zone: z.label }, rect: s.rect, zone: z })
      }
    }
    if (!f.avoid.length) {
      const safe = f.safe
      const past = s.rect.y + s.rect.h > f.height - safe.bottom + 4 || s.rect.x + s.rect.w > f.width - safe.right + 4
      if (past && !seen.has(`${part}:safe`)) {
        seen.add(`${part}:safe`)
        out.push({ id: `safe-${part}`, kind: "safe", slot: s.slot, values: { part }, rect: s.rect })
      }
    }
  }

  if (m.visualScale !== null && m.visualScale < MIN_VISUAL_SCALE && design.template !== "carousel") {
    const vis = find("visual")
    out.push({
      id: "visual-small",
      kind: "visualSmall",
      slot: "visual",
      values: { percent: Math.round(m.visualScale * 100) },
      rect: vis?.rect ?? null,
    })
  }

  const hasSub = Boolean(design.slots.sub) || Boolean(design.slides)
  const c = subContrast(design)
  if (hasSub && c !== null && c < MIN_CONTRAST) {
    out.push({
      id: "contrast",
      kind: "contrast",
      slot: sub?.slot ?? null,
      values: { ratio: c.toFixed(1), min: MIN_CONTRAST },
      rect: sub?.rect ?? null,
      fix: design.style.subStrong ? undefined : "subStrong",
    })
  }

  const word = bannedWord(design)
  if (word) out.push({ id: "voice", kind: "voice", slot: null, values: { word }, rect: null })

  return out
}

/** What a crop of the cover cuts off: the parts (headline, logo…) not wholly inside it. */
export interface CropCheck {
  id: CoverCropId
  rect: Rect
  cut: string[]
}

export function coverCropChecks(design: Design, m: Measurement): CropCheck[] {
  const f = getStudioFormat(design.format)
  return COVER_CROPS.map((c) => {
    const rect = cropRect(f, c.width / c.height)
    const cut = new Set<string>()
    for (const s of m.slots) {
      const part = slotPart(s.slot)
      if (s.empty || part === "visual" || s.rect.w < 1) continue
      const inside =
        s.rect.x >= rect.x - TOLERANCE &&
        s.rect.y >= rect.y - TOLERANCE &&
        s.rect.x + s.rect.w <= rect.x + rect.w + TOLERANCE &&
        s.rect.y + s.rect.h <= rect.y + rect.h + TOLERANCE
      if (!inside) cut.add(part)
    }
    return { id: c.id, rect, cut: [...cut] }
  })
}
