import type { Measurement, MeasuredSlot } from "@/lib/brand/studio/checks"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import type { Design } from "@/lib/brand/studio/templates"

const NON_TEXT = new Set(["logo", "visual"])

/** Measures a drawn post (any display size) in design px, for the checks. */
export function measurePost(post: HTMLElement, design: Design): Measurement {
  const f = getStudioFormat(design.format)
  const box = post.getBoundingClientRect()
  if (!box.width) return { slots: [], visualScale: null }
  const k = f.width / box.width
  const slots: MeasuredSlot[] = []
  post.querySelectorAll<HTMLElement>("[data-slot]").forEach((el) => {
    const slot = el.dataset.slot!
    const r = el.getBoundingClientRect()
    const rect = { x: (r.left - box.left) * k, y: (r.top - box.top) * k, w: r.width * k, h: r.height * k }
    const part = slot.split(".").pop()!
    if (NON_TEXT.has(part)) {
      slots.push({ slot, rect })
      return
    }
    const empty = !(el.textContent ?? "").trim()
    const lh = Number(el.dataset.lh)
    let lines: number | undefined
    if (lh && !empty) {
      const fs = parseFloat(getComputedStyle(el).fontSize)
      lines = Math.max(1, Math.round(r.height / (fs * lh)))
    }
    slots.push({ slot, rect, lines, empty })
  })
  const fit = post.querySelector<HTMLElement>("[data-fit]")
  const visualScale = fit?.dataset.k ? Number(fit.dataset.k) : null
  return { slots, visualScale }
}
