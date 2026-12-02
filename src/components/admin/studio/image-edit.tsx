"use client"

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { useTranslations } from "next-intl"
import { FlipHorizontal2, FlipVertical2, Loader2, RotateCcw, RotateCcwSquare, RotateCwSquare, ZoomIn } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  MAX_STRAIGHTEN,
  MAX_ZOOM,
  aspectRatio,
  aspectsFor,
  coverScale,
  defaultCrop,
  flipped,
  maxRect,
  moved,
  rotated,
  viewAspect,
  withRatio,
  withZoom,
  zoomOf,
  type CropAspect,
  type ImageCrop,
  type ImageFrame,
} from "@/lib/brand/studio/image"
import { cn } from "@/lib/utils"

/*
 * Crop mode for an uploaded picture: the whole picture with the crop drawn
 * on it. Drag inside to move it, drag a corner to resize, pinch, scroll or
 * use the slider to zoom; turn, flip and straighten. Nothing is cut from
 * the file: Done hands back the numbers the post draws with. Esc cancels,
 * Enter applies.
 */

type Corner = "tl" | "tr" | "bl" | "br"
type Drag =
  | { kind: "move"; x: number; y: number; start: ImageCrop }
  | { kind: "corner"; corner: Corner; start: ImageCrop }
  | { kind: "pinch"; d0: number; zoom0: number; start: ImageCrop }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function ImageEditor({
  src,
  frame,
  crop: initial,
  onDone,
  onCancel,
}: {
  src: string
  frame: ImageFrame
  crop: ImageCrop | null
  onDone: (crop: ImageCrop) => void
  onCancel: () => void
}) {
  const t = useTranslations("studio.image")
  const [natural, setNatural] = useState<number | null>(null)
  const [c, setC] = useState<ImageCrop | null>(initial)
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const drag = useRef<Drag | null>(null)
  const done = useRef<HTMLButtonElement>(null)

  // The picture's own shape, once loaded; a first crop if it has none.
  useEffect(() => {
    let live = true
    const img = new Image()
    img.onload = () => {
      if (!live || !img.naturalWidth) return
      const A = img.naturalWidth / img.naturalHeight
      setNatural(A)
      setC((x) => x ?? defaultCrop(A, frame))
    }
    img.src = src
    return () => {
      live = false
    }
  }, [src, frame])

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Esc cancels and Enter applies, before the editor behind sees the key.
  const latest = useRef({ c, onDone, onCancel })
  useEffect(() => {
    latest.current = { c, onDone, onCancel }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        latest.current.onCancel()
      } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement) && latest.current.c) {
        e.preventDefault()
        latest.current.onDone(latest.current.c)
      }
    }
    document.addEventListener("keydown", onKey, true)
    done.current?.focus({ preventScroll: true })
    return () => document.removeEventListener("keydown", onKey, true)
  }, [])

  const fixed = c ? aspectRatio(c.aspect, frame) : null
  const A = c ? viewAspect(c) : 1
  // The whole (turned) picture, as large as the stage allows, with room for the handles.
  const pad = 24
  const availW = Math.max(0, box.w - pad * 2)
  const availH = Math.max(0, box.h - pad * 2)
  const dispW = Math.min(availW, availH * A)
  const dispH = dispW / A

  function point(e: { clientX: number; clientY: number }) {
    const r = stage.current!.getBoundingClientRect()
    const left = (r.width - dispW) / 2
    const top = (r.height - dispH) / 2
    return { x: (e.clientX - r.left - left) / dispW, y: (e.clientY - r.top - top) / dispH }
  }

  function onDown(e: ReactPointerEvent, target: "move" | Corner) {
    if (!c) return
    e.preventDefault()
    e.stopPropagation()
    stage.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      drag.current = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom0: zoomOf(c), start: c }
      return
    }
    const p = point(e)
    drag.current = target === "move" ? { kind: "move", x: p.x, y: p.y, start: c } : { kind: "corner", corner: target, start: c }
  }

  function onMove(e: ReactPointerEvent) {
    const g = drag.current
    if (!g || !pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (g.kind === "pinch") {
      const [a, b] = [...pointers.current.values()]
      if (!b) return
      setC(withZoom(g.start, (g.zoom0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0))
      return
    }
    const p = point(e)
    if (g.kind === "move") {
      setC(moved(g.start, p.x - g.x, p.y - g.y))
      return
    }
    setC(resize(g.start, g.corner, p, fixed))
  }

  function onUp(e: ReactPointerEvent) {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0) drag.current = null
    else if (drag.current?.kind === "pinch" && c) {
      // One finger left: carry on moving from here.
      const [only] = [...pointers.current.values()]
      const p = point({ clientX: only.x, clientY: only.y })
      drag.current = { kind: "move", x: p.x, y: p.y, start: c }
    }
  }

  function setAspect(aspect: CropAspect) {
    if (!c) return
    const r = aspectRatio(aspect, frame)
    setC(r === null ? { ...c, aspect } : withRatio(c, r, aspect))
  }

  function turn(dir: 1 | -1) {
    if (!c) return
    const r = rotated(c, dir)
    setC(fixed === null ? r : withRatio(r, fixed))
  }

  const aspects = aspectsFor(frame)
  const zoom = c ? zoomOf(c) : 1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
      className="fixed inset-0 z-[60] grid grid-rows-[52px_minmax(0,1fr)_auto] bg-background animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none md:absolute md:z-40"
    >
      <div className="flex items-center gap-2 px-3 md:px-4">
        <span className="mr-auto truncate text-sm font-medium">{t("title")}</span>
        <Button variant="ghost" onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button ref={done} onClick={() => c && onDone(c)} disabled={!c}>
          {t("done")}
        </Button>
      </div>

      <div
        ref={stage}
        className="relative touch-none overflow-hidden bg-muted/50 select-none"
        onPointerDown={(e) => {
          // A second finger anywhere on the picture starts a pinch.
          if (pointers.current.size === 1) onDown(e, "move")
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => c && setC(withZoom(c, zoom * Math.exp(-e.deltaY / 400)))}
      >
        {!c || !natural || !dispW ? (
          <div className="grid h-full place-items-center text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : (
          <div className="absolute" style={{ left: (box.w - dispW) / 2, top: (box.h - dispH) / 2, width: dispW, height: dispH }}>
            <Picture src={src} crop={c} w={dispW} h={dispH} />
            {/* The crop: everything outside it dimmed, thirds inside, a handle on each corner. */}
            <div
              className="absolute cursor-move outline-1 outline-white/90 [box-shadow:0_0_0_9999px_rgba(10,10,10,.58)]"
              style={{ left: c.x * dispW, top: c.y * dispH, width: c.w * dispW, height: c.h * dispH }}
              onPointerDown={(e) => onDown(e, "move")}
            >
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33.2%,rgba(255,255,255,.35)_33.3%,transparent_33.5%,transparent_66.5%,rgba(255,255,255,.35)_66.6%,transparent_66.8%),linear-gradient(to_bottom,transparent_33.2%,rgba(255,255,255,.35)_33.3%,transparent_33.5%,transparent_66.5%,rgba(255,255,255,.35)_66.6%,transparent_66.8%)]" />
              {(["tl", "tr", "bl", "br"] as Corner[]).map((k) => (
                <span
                  key={k}
                  aria-hidden="true"
                  onPointerDown={(e) => onDown(e, k)}
                  className={cn(
                    "absolute grid size-8 place-items-center",
                    k === "tl" && "-top-4 -left-4 cursor-nwse-resize",
                    k === "tr" && "-top-4 -right-4 cursor-nesw-resize",
                    k === "bl" && "-bottom-4 -left-4 cursor-nesw-resize",
                    k === "br" && "-right-4 -bottom-4 cursor-nwse-resize"
                  )}
                >
                  <span
                    className={cn(
                      "block size-4 border-white",
                      k === "tl" && "translate-x-1 translate-y-1 border-t-[3px] border-l-[3px]",
                      k === "tr" && "-translate-x-1 translate-y-1 border-t-[3px] border-r-[3px]",
                      k === "bl" && "translate-x-1 -translate-y-1 border-b-[3px] border-l-[3px]",
                      k === "br" && "-translate-x-1 -translate-y-1 border-r-[3px] border-b-[3px]"
                    )}
                  />
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t bg-background px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] md:items-center md:px-4">
        {aspects.length > 1 ? (
          <div role="radiogroup" aria-label={t("aspect")} className="flex flex-wrap justify-center gap-1">
            {aspects.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={c?.aspect === a}
                onClick={() => setAspect(a)}
                className={cn(
                  "h-8 rounded-lg px-2.5 text-sm transition-colors duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  c?.aspect === a ? "bg-brand-1/15 font-medium text-[#0A5A94] dark:text-[#A5D7FB]" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {a === "frame" ? t("aspectFrame") : a === "free" ? t("aspectFree") : a}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-center text-xs text-muted-foreground">{t("phoneShape")}</p>
        )}
        <div className="grid w-full max-w-[720px] grid-cols-1 items-center gap-x-6 gap-y-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 text-xs text-muted-foreground">
            <ZoomIn className="size-4 shrink-0" aria-hidden="true" />
            <span className="w-16 shrink-0">{t("zoom")}</span>
            <Slider
              aria-label={t("zoom")}
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={[zoom]}
              onValueChange={([z]) => c && setC(withZoom(c, z))}
              disabled={!c}
            />
          </label>
          <label className="flex items-center gap-3 text-xs text-muted-foreground">
            <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
            <span className="w-16 shrink-0">{t("straighten")}</span>
            <CentredSlider
              label={t("straighten")}
              max={MAX_STRAIGHTEN}
              value={c?.straighten ?? 0}
              onChange={(v) => c && setC({ ...c, straighten: Math.abs(v) < 0.25 ? 0 : v })}
              disabled={!c}
            />
            <span className="w-9 shrink-0 text-right tabular-nums">{(c?.straighten ?? 0).toFixed(1)}°</span>
          </label>
        </div>
        <div className="flex items-center justify-center gap-1">
          <Tool label={t("rotateLeft")} onClick={() => turn(-1)} disabled={!c}>
            <RotateCcwSquare />
          </Tool>
          <Tool label={t("rotateRight")} onClick={() => turn(1)} disabled={!c}>
            <RotateCwSquare />
          </Tool>
          <Tool label={t("flipH")} onClick={() => c && setC(flipped(c, "x"))} disabled={!c}>
            <FlipHorizontal2 />
          </Tool>
          <Tool label={t("flipV")} onClick={() => c && setC(flipped(c, "y"))} disabled={!c}>
            <FlipVertical2 />
          </Tool>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <Button variant="ghost" onClick={() => natural && setC(defaultCrop(natural, frame))} disabled={!natural}>
            {t("reset")}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** A slider centred on 0: the fill runs from the middle to the knob, either way. */
function CentredSlider({ label, max, value, onChange, disabled }: { label: string; max: number; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const p = ((value + max) / (max * 2)) * 100
  return (
    <span className="relative flex w-full items-center">
      {/* Drawn under the slider (its own track is clear): the track, the centre mark, the fill from it. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-muted-foreground/50" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
        style={{ left: `${Math.min(50, p)}%`, width: `${Math.abs(p - 50)}%` }}
      />
      <Slider
        aria-label={label}
        min={-max}
        max={max}
        step={0.5}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        disabled={disabled}
        className="[&_[data-slot=slider-range]]:opacity-0 [&_[data-slot=slider-track]]:bg-transparent"
      />
    </span>
  )
}

function Tool({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} onClick={onClick} disabled={disabled}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** The whole turned, flipped picture in a `w` × `h` box, straightened about the crop's centre as the post draws it. */
function Picture({ src, crop: c, w, h }: { src: string; crop: ImageCrop; w: number; h: number }) {
  const turned = c.rotate === 90 || c.rotate === 270
  const iw = turned ? h : w
  const ih = turned ? w : h
  const s = c.straighten ? coverScale(c.straighten, c.ratio) : 1
  return (
    <div
      className="absolute inset-0"
      style={{
        transformOrigin: `${(c.x + c.w / 2) * w}px ${(c.y + c.h / 2) * h}px`,
        transform: c.straighten ? `rotate(${c.straighten}deg) scale(${s})` : undefined,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="absolute block max-w-none"
        style={{
          left: (w - iw) / 2,
          top: (h - ih) / 2,
          width: iw,
          height: ih,
          transform: `scale(${c.flipX ? -1 : 1},${c.flipY ? -1 : 1}) rotate(${c.rotate}deg)`,
        }}
      />
    </div>
  )
}

/** A corner dragged to `p` (view fractions); a fixed ratio keeps its shape. */
function resize(s: ImageCrop, corner: Corner, p: { x: number; y: number }, ratio: number | null): ImageCrop {
  const A = viewAspect(s)
  const right = corner === "tr" || corner === "br"
  const bottom = corner === "bl" || corner === "br"
  // The opposite corner stays where it is.
  const ax = right ? s.x : s.x + s.w
  const ay = bottom ? s.y : s.y + s.h
  const roomW = right ? 1 - ax : ax
  const roomH = bottom ? 1 - ay : ay
  let w = clamp(right ? p.x - ax : ax - p.x, 0.04, roomW)
  let h = clamp(bottom ? p.y - ay : ay - p.y, 0.04, roomH)
  if (ratio !== null) {
    // The larger of the two pulls; the other follows the shape, within the picture.
    w = Math.max(w, (h * ratio) / A)
    w = Math.min(w, roomW, (roomH * ratio) / A)
    const min = maxRect(A, ratio).w / MAX_ZOOM
    w = Math.max(w, Math.min(min, roomW))
    h = (w * A) / ratio
  }
  return {
    ...s,
    w,
    h,
    x: right ? ax : ax - w,
    y: bottom ? ay : ay - h,
    ratio: ratio ?? (w * A) / h,
  }
}
