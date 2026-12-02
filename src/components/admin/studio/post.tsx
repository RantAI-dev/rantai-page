"use client"

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react"

import { svgDataUri, type PatternVariantId } from "@/lib/brand/patterns"
import { isProductBrand, lookOf, patternInfo, patternTile } from "@/lib/brand/studio/brands"
import { formatLogoPosition, getStudioFormat, isSplit, typeFor } from "@/lib/brand/studio/formats"
import { FRAME_RATIO, imageLayout, viewportFor } from "@/lib/brand/studio/image"
import { NAVY, paletteOf, type Palette } from "@/lib/brand/studio/palette"
import { siteOf, type Design } from "@/lib/brand/studio/templates"
import { getBrand, type BrandId } from "@/lib/brand/tokens"

/*
 * One post, drawn from a design. Lengths are design pixels passed through
 * `u`: container units on screen (exact at any width), real px in the
 * export. Only inline styles and plain elements: the export copies this
 * markup into an SVG image, where the page's stylesheets don't apply.
 */

export type PostMode = "fluid" | "px"
type U = (px: number) => string

/** Where a post's images come from: same-origin paths on screen, data URLs in the export. */
export interface PostAssets {
  logo: (brand: BrandId) => string
  pattern: (id: string, variant: PatternVariantId) => string
}

const patternCache = new Map<string, string>()
export function patternUri(id: string, variant: PatternVariantId): string {
  const key = `${id}:${variant}`
  let uri = patternCache.get(key)
  if (!uri) {
    const p = patternInfo(id)
    uri = p ? svgDataUri(patternTile(p, variant)) : ""
    patternCache.set(key, uri)
  }
  return uri
}

export const previewAssets: PostAssets = {
  logo: (brand) => encodeURI(getBrand(brand).logo.src),
  pattern: patternUri,
}

export interface PostProps {
  design: Design
  mode?: PostMode
  slide?: number
  editable?: boolean
  onEdit?: (path: string, value: string) => void
  assets?: PostAssets
  /** Placeholder text for empty slots while editing, by part. */
  placeholders?: Partial<Record<"eyebrow" | "headline" | "sub" | "url" | "note" | "commands" | "image", string>>
  /** An empty slot to keep on the post while it is being written (just added, or emptied while focused). */
  pinned?: string | null
  /** Which slot has the caret, or null. */
  onSlotFocus?: (path: string | null) => void
  /** While editing: the uploaded image was clicked (opens its crop). */
  onImage?: () => void
}

const TRAFFIC = ["#FF5F57", "#FEBC2E", "#28C840"]

const ICONS: Record<string, string> = {
  headset:
    '<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
}

function Icon({ name, size, color, u, stroke = 2 }: { name: string; size: number; color: string; u: U; stroke?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ width: u(size), height: u(size), flex: "none", fill: "none", stroke: color, strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round" }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  )
}

function Dots({ u, size }: { u: U; size: number }) {
  return (
    <>
      {TRAFFIC.map((c) => (
        <span key={c} style={{ width: u(size), height: u(size), borderRadius: "50%", background: c, display: "block" }} />
      ))}
    </>
  )
}

/** A word joined by a hyphen ("real-world", "air-gapped.", "GPL-3.0"). */
const HYPHENATED = /\S*[^\s-]-[^\s-]\S*/

/**
 * Text with every hyphenated word kept on one line: a line may break between
 * words, never inside "real-world". The same rule on screen and in the export,
 * so the line checks measure what gets downloaded.
 */
export function keepWords(text: string): ReactNode {
  if (!text.includes("-")) return text
  return text.split(/(\s+)/).map((w, i) =>
    HYPHENATED.test(w) ? (
      <span key={i} style={{ whiteSpace: "nowrap" }}>
        {w}
      </span>
    ) : (
      w
    )
  )
}

/** The same, written into an element being edited (no React there, so the caret stays put). */
function writeKeepingWords(el: HTMLElement, text: string) {
  const nodes = text.split(/(\s+)/).map((w) => {
    if (!HYPHENATED.test(w)) return document.createTextNode(w)
    const span = document.createElement("span")
    span.style.whiteSpace = "nowrap"
    span.textContent = w
    return span
  })
  el.replaceChildren(...nodes)
}

/**
 * A slot of text the user can change in place. While editing, the DOM owns
 * the text (React writes it only when it differs and the field isn't being
 * typed in), so the caret never jumps.
 */
function Editable({
  path,
  value,
  editable,
  onEdit,
  placeholder,
  lineHeight,
  style,
  multiline = false,
  onSlotFocus,
}: {
  path: string
  value: string
  editable: boolean
  onSlotFocus?: (path: string | null) => void
  onEdit?: (path: string, value: string) => void
  placeholder?: string
  lineHeight?: number
  style: CSSProperties
  multiline?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !editable) return
    const current = multiline ? el.innerText.replace(/\n$/, "") : el.textContent
    // The text is written here, not as children, so React never resets the caret.
    if (current !== value && (document.activeElement !== el || el.textContent === "")) {
      if (multiline) el.textContent = value
      else writeKeepingWords(el, value)
    }
  })
  if (!editable) {
    return (
      <div data-slot={path} data-lh={lineHeight} style={style}>
        {keepWords(value)}
      </div>
    )
  }
  return (
    <div
      ref={ref}
      data-slot={path}
      data-lh={lineHeight}
      data-ph={placeholder}
      data-edit=""
      role="textbox"
      aria-label={placeholder}
      aria-multiline={multiline}
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      style={{ ...style, outline: "none", cursor: "text" }}
      onFocus={() => onSlotFocus?.(path)}
      onBlur={(e) => {
        // Re-set the finished text so new hyphenated words stay whole too.
        if (!multiline) writeKeepingWords(e.currentTarget, e.currentTarget.textContent ?? "")
        onSlotFocus?.(null)
      }}
      onInput={(e) => {
        const el = e.currentTarget
        const text = multiline ? el.innerText.replace(/\n$/, "") : (el.textContent ?? "")
        onEdit?.(path, text)
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !(multiline && !e.metaKey && !e.ctrlKey)) {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === "Escape") e.currentTarget.blur()
      }}
      onPaste={(e) => {
        // Plain text only, on one line unless the slot takes several.
        e.preventDefault()
        const raw = e.clipboardData.getData("text/plain")
        const clean = multiline ? raw : raw.replace(/\s*\n\s*/g, " ")
        document.execCommand("insertText", false, clean)
      }}
    />
  )
}

/**
 * The visual, scaled down to the room the text leaves it. Lengths are
 * proportional, so the scale is the same at any display size; the scale is
 * written to `data-k` for the checks.
 */
function Fit({ children, align, width, u }: { children: ReactNode; align: "center" | "start"; width: number; u: U }) {
  const wrap = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const w = wrap.current
    const v = inner.current
    if (!w || !v) return
    const fit = () => {
      const ww = w.clientWidth
      const wh = w.clientHeight
      const vw = v.offsetWidth
      const vh = v.offsetHeight
      if (!vw || !vh || !ww) return
      const k = Math.max(0.05, Math.min(1, ww / vw, wh / vh))
      v.style.transform = `${align === "center" ? "translate(-50%,-50%) " : ""}scale(${k.toFixed(4)})`
      w.dataset.k = k.toFixed(3)
    }
    fit()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(fit)
    ro.observe(w)
    ro.observe(v)
    return () => ro.disconnect()
  })
  return (
    <div ref={wrap} data-fit="" style={{ position: "relative", flex: "1 1 0", minHeight: 0, minWidth: 0 }}>
      <div
        ref={inner}
        data-slot="visual"
        style={{
          position: "absolute",
          width: u(width),
          ...(align === "center"
            ? { left: "50%", top: "50%", transformOrigin: "center", transform: "translate(-50%,-50%)" }
            : { left: 0, top: 0, transformOrigin: "top left" }),
        }}
      >
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Visuals                                                             */
/* ------------------------------------------------------------------ */

/** Syntax colours for one shell line; long words break only after "/". */
function shellLine(line: string) {
  let command = true
  return line.split(/(\s+)/).map((w, i) => {
    if (/^\s+$/.test(w)) return w
    let color = "#F7F7F4"
    if (w === "|" || w === "&&") {
      command = true
      color = "#6F6D63"
    } else if (command) {
      color = "#F7F7F4"
      command = false
    } else if (w.startsWith("-")) color = "#F2B661"
    else if (/:\/\/|\//.test(w)) color = "#A8D69B"
    else color = "#F08A5D"
    const parts = w.split("/")
    return (
      <span key={i} style={{ color }}>
        {parts.map((p, j) => (
          // Each piece stays whole (never broken at a hyphen); a line may break only after "/".
          <span key={j} style={{ whiteSpace: "nowrap" }}>
            {p}
            {j < parts.length - 1 ? (
              <>
                /<wbr />
              </>
            ) : null}
          </span>
        ))}
      </span>
    )
  })
}

function lossPoints() {
  let s = 7
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280
  const pts: string[] = []
  for (let i = 0; i <= 60; i++) {
    const y = 0.86 * Math.exp(-i / 13) + 0.1 + (rnd() - 0.5) * 0.035 * Math.exp(-i / 40)
    pts.push(`${(i / 60) * 600},${(300 - y * 300).toFixed(1)}`)
  }
  return pts.join(" ")
}
const LOSS = lossPoints()

function BrowserBar({ u, title, url }: { u: U; title: string; url: string }) {
  return (
    <>
      <div style={{ height: u(52), background: "#DFE1E5", display: "flex", alignItems: "flex-end", padding: `0 ${u(18)}` }}>
        <div style={{ display: "flex", gap: u(12), alignSelf: "center" }}>
          <Dots u={u} size={18} />
        </div>
        <div
          style={{
            height: u(40),
            marginLeft: u(22),
            padding: `0 ${u(22)}`,
            background: "#fff",
            borderRadius: `${u(12)} ${u(12)} 0 0`,
            display: "flex",
            alignItems: "center",
            fontSize: u(20),
            color: "#3C4043",
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ height: u(52), display: "flex", alignItems: "center", padding: `0 ${u(16)}`, background: "#fff" }}>
        <div
          style={{
            flex: 1,
            height: u(36),
            borderRadius: 999,
            background: "#F1F3F4",
            display: "flex",
            alignItems: "center",
            padding: `0 ${u(18)}`,
            fontSize: u(19),
            color: "#5F6368",
          }}
        >
          {url}
        </div>
      </div>
    </>
  )
}

function LakeTable({ u, step }: { u: U; step: number }) {
  const card = "#134C7C"
  type Mark = "warn" | "dup" | "err" | undefined
  const cell = (t: string, mark?: Mark, right = false) => (
    <span
      style={{
        display: "block",
        padding: u(14),
        borderRadius: u(8),
        textAlign: right ? "right" : "left",
        ...(mark === "warn"
          ? { background: "rgba(255,255,255,.1)", color: "#F5C48B" }
          : mark === "dup"
            ? { background: "rgba(255,255,255,.09)" }
            : mark === "err"
              ? { background: "rgba(255,120,100,.14)", color: "#FF9B85" }
              : {}),
      }}
    >
      {t}
    </span>
  )
  const chip = (color: string, label: string) => (
    <span
      key={label}
      style={{
        height: u(44),
        padding: `0 ${u(18)}`,
        borderRadius: 999,
        background: "rgba(255,255,255,.08)",
        display: "inline-flex",
        alignItems: "center",
        gap: u(10),
        fontSize: u(21),
        color: "#E6F3FC",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: u(12), height: u(12), borderRadius: "50%", background: color }} />
      {label}
    </span>
  )

  if (step === 2) {
    const bars: [string, number][] = [
      ["Jakarta", 205000],
      ["Bandung", 64000],
      ["Surabaya", 51000],
    ]
    return (
      <div style={{ width: u(936), background: card, borderRadius: u(32), padding: `${u(40)} ${u(44)}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: u(28), fontWeight: 600, color: "#fff" }}>Orders by city</span>
          <span style={{ fontSize: u(22), color: "#9FB0C4" }}>Gold table</span>
        </div>
        <div style={{ display: "grid", gap: u(22), marginTop: u(34) }}>
          {bars.map(([n, v]) => (
            <div
              key={n}
              style={{ display: "grid", gridTemplateColumns: `${u(170)} 1fr ${u(150)}`, alignItems: "center", gap: u(18), fontSize: u(25), color: "#E6F3FC" }}
            >
              <span>{n}</span>
              <span style={{ height: u(30), borderRadius: u(8), background: "#5CB6F9", width: `${(v / 205000) * 100}%` }} />
              <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{v.toLocaleString("en-US")}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: u(10), marginTop: u(34) }}>{chip("#6FD3A2", "Fresh · within your lag")}</div>
      </div>
    )
  }

  const raw = step === 0
  const rows: [string, Mark][][] = raw
    ? [
        [["#1001", undefined], ["Jakarta", undefined], ["2 Mar", undefined], ["120,000", undefined]],
        [["#1002", undefined], ["jakarta", "warn"], ["03/03", undefined], ["85,000", undefined]],
        [["#1002", "dup"], ["jakarta", "dup"], ["03/03", "dup"], ["85,000", "dup"]],
        [["#1003", undefined], ["JKT", "warn"], ["4.3.", undefined], ["empty", "err"]],
        [["#1004", undefined], ["Bandung", undefined], ["5-3", undefined], ["64,000", undefined]],
      ]
    : [
        [["#1001", undefined], ["Jakarta", undefined], ["2 Mar", undefined], ["120,000", undefined]],
        [["#1002", undefined], ["Jakarta", undefined], ["3 Mar", undefined], ["85,000", undefined]],
        [["#1003", undefined], ["Jakarta", undefined], ["4 Mar", undefined], ["held", "warn"]],
        [["#1004", undefined], ["Bandung", undefined], ["5 Mar", undefined], ["64,000", undefined]],
      ]
  const legend: [string, string][] = raw
    ? [
        ["#F5C48B", "Spelling varies"],
        ["#9FB0C4", "Arrived twice"],
        ["#FF9B85", "Missing"],
      ]
    : [
        ["#6FD3A2", "Names fixed"],
        ["#6FD3A2", "Duplicate removed"],
        ["#F5C48B", "1 row held for review"],
      ]
  const cols = "1fr 1.2fr 1fr 1fr"
  return (
    <div style={{ width: u(936), background: card, borderRadius: u(32), padding: `${u(32)} ${u(32)} ${u(30)}`, color: "#E6F3FC" }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, fontSize: u(22), color: "#9FB0C4", paddingBottom: u(8) }}>
        {["Order", "City", "Date", "Amount"].map((h, i) => (
          <span key={h} style={{ padding: `0 ${u(14)}`, textAlign: i === 3 ? "right" : "left" }}>
            {h}
          </span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: cols, fontSize: u(25), gap: u(4), marginTop: u(4) }}>
          {r.map(([t, mark], j) => (
            <span key={j}>{cell(t, mark, j === 3)}</span>
          ))}
        </div>
      ))}
      <div style={{ display: "flex", gap: u(10), marginTop: u(22), flexWrap: "wrap" }}>{legend.map(([c, t]) => chip(c, t))}</div>
    </div>
  )
}

/**
 * The uploaded picture, cropped, turned and flipped as the design says, in
 * its frame: a browser window, an app window (traffic lights on the
 * picture, no title bar), a phone, a card, or nothing. Answers the element
 * and its natural width in design px.
 */
function framedImage(d: Design, u: U, pal: Palette, onImage?: () => void, label?: string): [ReactNode, number] {
  const src = d.style.image
  const frame = d.style.frame
  const crop = d.style.crop
  const vp = viewportFor(frame, crop?.ratio ?? FRAME_RATIO[frame])
  const ring = pal.dark ? `0 0 0 ${u(1.5)} rgba(255,255,255,.16), ` : ""
  const shadow = `${ring}0 ${u(24)} ${u(70)} rgba(0,0,0,${pal.dark ? 0.4 : 0.2}), 0 ${u(2)} ${u(6)} rgba(0,0,0,.08)`

  let picture: ReactNode
  if (!src) {
    picture = <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#F6F7F7", color: "#8A979B", fontSize: u(26) }}>Screenshot</div>
  } else if (!crop) {
    picture = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: frame === "phone" ? "top center" : "top left" }} />
    )
  } else {
    const L = imageLayout(crop, vp.w, vp.h)
    picture = (
      <div
        style={{
          position: "absolute",
          left: u(L.layer.left),
          top: u(L.layer.top),
          width: u(L.layer.width),
          height: u(L.layer.height),
          transformOrigin: `${u(L.origin.x)} ${u(L.origin.y)}`,
          transform: L.straighten ? `rotate(${L.straighten}deg) scale(${L.scale.toFixed(4)})` : undefined,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          style={{
            position: "absolute",
            display: "block",
            maxWidth: "none",
            left: u((L.layer.width - L.image.width) / 2),
            top: u((L.layer.height - L.image.height) / 2),
            width: u(L.image.width),
            height: u(L.image.height),
            transform: L.transform,
          }}
        />
      </div>
    )
  }

  const radius = { browser: 0, window: 20, phone: 54, card: 28, none: 0 }[frame]
  const viewport = (
    <div
      data-image=""
      {...(onImage && src
        ? {
            "data-edit": "",
            role: "button",
            tabIndex: 0,
            "aria-label": label,
            onClick: onImage,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onImage()
              }
            },
          }
        : {})}
      style={{
        position: "relative",
        overflow: "hidden",
        width: u(vp.w),
        height: u(vp.h),
        borderRadius: u(radius),
        background: "#F6F7F7",
        cursor: onImage && src ? "pointer" : undefined,
        ...(frame === "card" ? { boxShadow: shadow } : {}),
      }}
    >
      {picture}
      {frame === "window" ? (
        // An app's own window: the traffic lights sit on its content, no title bar.
        <div style={{ position: "absolute", top: u(22), left: u(22), display: "flex", gap: u(10), pointerEvents: "none" }}>
          <Dots u={u} size={15} />
        </div>
      ) : null}
    </div>
  )

  if (frame === "browser") {
    return [
      <div key="u" style={{ width: u(vp.w), background: "#fff", borderRadius: u(20), overflow: "hidden", boxShadow: shadow }}>
        <BrowserBar u={u} title={isProductBrand(d.brand) ? getBrand(d.brand).name : ""} url={siteOf(d.brand)} />
        {viewport}
      </div>,
      vp.w,
    ]
  }
  if (frame === "window") {
    return [
      <div key="u" style={{ width: u(vp.w), borderRadius: u(20), overflow: "hidden", boxShadow: `${shadow}, inset 0 0 0 ${u(1)} rgba(0,0,0,.08)` }}>
        {viewport}
      </div>,
      vp.w,
    ]
  }
  if (frame === "phone") {
    const bezel = 14
    return [
      <div
        key="u"
        style={{
          position: "relative",
          padding: u(bezel),
          background: "#0E0E10",
          borderRadius: u(radius + bezel),
          boxShadow: `${shadow}, inset 0 0 0 ${u(2)} #2A2A2E`,
        }}
      >
        {viewport}
        {/* The island, over the top of the screen. */}
        <div style={{ position: "absolute", top: u(bezel + 16), left: "50%", width: u(118), height: u(34), marginLeft: u(-59), borderRadius: 999, background: "#000" }} />
      </div>,
      vp.w + bezel * 2,
    ]
  }
  return [<div key="u">{viewport}</div>, vp.w]
}

/** The visual for a design: [element, natural width in design px, alignment], or null. */
function visualFor(
  d: Design,
  u: U,
  pal: Palette,
  slide: number,
  assets: PostAssets,
  edit: {
    editable: boolean
    onImage?: () => void
    onEdit?: (p: string, v: string) => void
    onSlotFocus?: (p: string | null) => void
    placeholders: PostProps["placeholders"]
    pinned: string | null
  }
): [ReactNode, number, "center" | "start"] | null {

  if (d.template === "terminal") {
    const lines = d.slots.commands.split("\n").filter((l) => l.trim())
    return [
      <div key="t" style={{ width: u(868) }}>
        <div style={{ background: "#0B1026", borderRadius: u(20), overflow: "hidden", boxShadow: `0 ${u(24)} ${u(60)} rgba(11,16,38,.22)` }}>
          <div style={{ height: u(56), background: "#151B36", display: "flex", alignItems: "center", gap: u(14), paddingLeft: u(22) }}>
            <Dots u={u} size={20} />
          </div>
          {edit.editable && edit.pinned === "commands" ? (
            <Editable
              path="commands"
              value={d.slots.commands}
              editable
              multiline
              onEdit={edit.onEdit}
              onSlotFocus={edit.onSlotFocus}
              placeholder={edit.placeholders?.commands}
              lineHeight={1.6}
              style={{
                padding: `${u(36)} ${u(40)} ${u(40)}`,
                fontFamily: "'Geist Mono', ui-monospace, monospace",
                fontSize: u(30),
                lineHeight: 1.6,
                color: "#F7F7F4",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            />
          ) : (
            // Shown with its colours; a click turns it into plain text to edit.
            <div
              data-slot="commands"
              {...(edit.editable
                ? {
                    "data-edit": "",
                    role: "button",
                    tabIndex: 0,
                    "aria-label": edit.placeholders?.commands,
                    onClick: () => edit.onSlotFocus?.("commands"),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        edit.onSlotFocus?.("commands")
                      }
                    },
                  }
                : {})}
              style={{
                cursor: edit.editable ? "text" : undefined,
                padding: `${u(36)} ${u(40)} ${u(40)}`,
                display: "grid",
                gap: u(34),
                fontFamily: "'Geist Mono', ui-monospace, monospace",
                fontSize: u(30),
                lineHeight: 1.6,
                color: "#F7F7F4",
              }}
            >
              {lines.map((l, i) => (
                <div key={i} style={{ display: "flex", gap: u(22) }}>
                  <span style={{ color: "#6F6D63" }}>$</span>
                  <span style={{ minWidth: 0 }}>{shellLine(l)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: u(16), marginTop: u(40), fontSize: u(28), color: pal.sub }}>
          Install <Icon name="arrow" size={22} color={pal.sub} u={u} /> Talk to it <Icon name="arrow" size={22} color={pal.sub} u={u} /> Go live
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: u(26), marginTop: u(56) }}>
          <Editable
            path="url"
            value={d.slots.url}
            editable={edit.editable}
            onEdit={edit.onEdit}
            onSlotFocus={edit.onSlotFocus}
            placeholder={edit.placeholders?.url}
            style={{
              height: u(84),
              padding: `0 ${u(44)}`,
              borderRadius: 999,
              background: NAVY,
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              fontSize: u(30),
              fontWeight: 500,
              letterSpacing: "-0.02em",
              whiteSpace: "nowrap",
            }}
          />
          <Editable
            path="note"
            value={d.slots.note}
            editable={edit.editable}
            onEdit={edit.onEdit}
            onSlotFocus={edit.onSlotFocus}
            placeholder={edit.placeholders?.note}
            style={{ fontSize: u(25), color: pal.sub, whiteSpace: "nowrap" }}
          />
        </div>
      </div>,
      868,
      "start",
    ]
  }

  if (d.template === "carousel") {
    if (d.brand === "rantai" && d.slides) {
      return [
        <div key="c" style={{ width: u(860), display: "grid", gap: u(8) }}>
          {d.slides.map((s, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: u(28),
                padding: `${u(26)} ${u(32)}`,
                borderRadius: u(22),
                background: i === slide ? (pal.dark ? "rgba(255,255,255,.1)" : "#FFFFFF") : "transparent",
                boxShadow: i === slide && !pal.dark ? `0 ${u(10)} ${u(40)} rgba(0,0,0,.08)` : undefined,
              }}
            >
              <span style={{ fontSize: u(30), fontWeight: 500, color: i === slide ? pal.head : pal.faint, fontVariantNumeric: "tabular-nums" }}>{s.kicker}</span>
              <span style={{ fontSize: u(34), fontWeight: 500, letterSpacing: "-0.02em", color: i === slide ? pal.head : pal.faint }}>{s.headline}</span>
            </div>
          ))}
        </div>,
        860,
        "center",
      ]
    }
    return [<LakeTable key="l" u={u} step={slide} />, 936, "center"]
  }

  if (d.style.visual === "upload") {
    const [el, width] = framedImage(d, u, pal, edit.onImage, edit.placeholders?.image)
    return [el, width, "center"]
  }

  if (d.style.visual !== "mock") return null

  if (d.brand === "agents") {
    return [
      <div
        key="a"
        style={{
          width: u(816),
          background: "#fff",
          borderRadius: u(40),
          padding: u(44),
          boxShadow: `0 ${u(30)} ${u(80)} rgba(9,11,12,.12), 0 ${u(2)} ${u(6)} rgba(9,11,12,.05)`,
          color: "#090B0C",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: u(22) }}>
          <span style={{ width: u(80), height: u(80), borderRadius: "50%", background: "#E8F0FB", display: "grid", placeItems: "center" }}>
            <Icon name="headset" size={38} color="#1558B0" u={u} />
          </span>
          <div>
            <div style={{ fontSize: u(30), fontWeight: 600, letterSpacing: "-0.015em" }}>Customer Support Agent</div>
            <div style={{ fontSize: u(23), color: "#5A6A6E", marginTop: u(4) }}>Support · 09:15</div>
          </div>
        </div>
        <div style={{ fontSize: u(46), fontWeight: 500, letterSpacing: "-0.03em", marginTop: u(40) }}>Send this reply to a customer?</div>
        <div style={{ marginTop: u(26), background: "#F1F3F3", borderRadius: u(20), padding: `${u(26)} ${u(28)}`, fontSize: u(27), lineHeight: 1.4 }}>
          Hi, your refund is approved. You&rsquo;ll see it on your card soon.
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: u(14), marginTop: u(26), fontSize: u(23), color: "#5A6A6E" }}>
          <Icon name="book" size={26} color="#5A6A6E" u={u} />
          Messages to customers are high risk.
        </div>
        <div style={{ display: "flex", gap: u(16), marginTop: u(34) }}>
          <span style={{ height: u(76), padding: `0 ${u(44)}`, borderRadius: 999, background: NAVY, color: "#fff", display: "inline-flex", alignItems: "center", fontSize: u(28), fontWeight: 500 }}>
            Approve
          </span>
          <span
            style={{
              height: u(76),
              padding: `0 ${u(44)}`,
              borderRadius: 999,
              boxShadow: `inset 0 0 0 ${u(2)} #E3E7E8`,
              display: "inline-flex",
              alignItems: "center",
              fontSize: u(28),
              fontWeight: 500,
            }}
          >
            Reject
          </span>
        </div>
      </div>,
      816,
      "center",
    ]
  }

  if (d.brand === "claw") {
    return [
      <div key="w" style={{ width: u(668), background: "#F7F7F4", borderRadius: u(20), overflow: "hidden", boxShadow: `0 ${u(30)} ${u(80)} rgba(11,16,38,.28)` }}>
        <div style={{ height: u(56), background: "#EFEFEA", position: "relative", display: "flex", alignItems: "center", gap: u(14), paddingLeft: u(22) }}>
          <Dots u={u} size={20} />
          <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: u(22), color: "#6F6D63", fontWeight: 500 }}>Agent</span>
        </div>
        <div style={{ padding: u(36), display: "grid", gap: u(24) }}>
          <div
            style={{
              justifySelf: "end",
              background: "#0B1026",
              color: "#fff",
              borderRadius: u(28),
              padding: `${u(18)} ${u(24)}`,
              fontSize: u(28),
              display: "flex",
              alignItems: "baseline",
              gap: u(14),
            }}
          >
            still up? <span style={{ fontSize: u(20), opacity: 0.7 }}>23:58</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: u(16) }}>
            <span style={{ width: u(60), height: u(60), borderRadius: "50%", background: "#EDE6DA", display: "grid", placeItems: "center", flex: "none" }}>
              <Icon name="bot" size={28} color="#6F6D63" u={u} />
            </span>
            <div style={{ background: "#E7E7E1", borderRadius: u(28), padding: `${u(24)} ${u(26)}`, fontSize: u(27), lineHeight: 1.42, color: "#0B1026" }}>
              Always. Set me up and I&rsquo;ll be here in the morning:
              <div
                style={{
                  marginTop: u(18),
                  background: "#F7F7F4",
                  borderRadius: u(16),
                  padding: `${u(18)} ${u(20)}`,
                  fontFamily: "'Geist Mono', ui-monospace, monospace",
                  fontSize: u(19),
                  lineHeight: 1.6,
                  color: "#2E6B2E",
                }}
              >
                curl <span style={{ color: "#A35A1F" }}>-fsSL</span> https://
                <wbr />
                raw.githubusercontent.com/
                <wbr />
                RantAI-dev/
                <wbr />
                RantAIClaw/
                <wbr />
                main/
                <wbr />
                scripts/
                <wbr />
                bootstrap.sh <span style={{ color: "#6F6D63" }}>|</span> <span style={{ color: "#0B1026" }}>bash</span>
              </div>
              <div style={{ textAlign: "right", fontSize: u(19), color: "#6F6D63", marginTop: u(12) }}>23:58</div>
            </div>
          </div>
        </div>
      </div>,
      668,
      "center",
    ]
  }

  if (d.brand === "lakehouse") return [<LakeTable key="l" u={u} step={0} />, 936, "center"]

  if (d.brand === "llmops") {
    const chip = (t: string, done: boolean) => (
      <span
        key={t}
        style={{
          height: u(46),
          padding: `0 ${u(18)} 0 ${u(12)}`,
          borderRadius: 999,
          display: "inline-flex",
          alignItems: "center",
          gap: u(10),
          fontSize: u(19),
          fontWeight: 500,
          background: done ? "#EFEAFD" : "#fff",
          color: done ? "#3A2896" : "#625D78",
          boxShadow: done ? undefined : `inset 0 0 0 ${u(2)} #D9D5E8`,
        }}
      >
        <span style={{ width: u(24), height: u(24), borderRadius: "50%", background: done ? "#5B3FD1" : "#D9D5E8", display: "grid", placeItems: "center" }}>
          {done ? <Icon name="check" size={15} color="#fff" u={u} stroke={3} /> : null}
        </span>
        {t}
      </span>
    )
    return [
      <div key="o" style={{ width: u(640), background: "#fff", borderRadius: u(20), overflow: "hidden", boxShadow: `0 ${u(30)} ${u(80)} rgba(13,11,24,.3)` }}>
        <BrowserBar u={u} title="Fine-tune · RantAI LLMOps" url="llmops.internal/finetune" />
        <div style={{ background: "#F4F2FB", padding: `${u(20)} ${u(22)} ${u(24)}` }}>
          <div style={{ display: "flex", gap: u(8), flexWrap: "wrap" }}>
            {chip("Dataset", true)}
            {chip("Fine-tune", true)}
            {chip("Evaluate", true)}
            {chip("Serve", false)}
          </div>
          <div style={{ marginTop: u(18), background: "#fff", borderRadius: u(14), padding: `${u(20)} ${u(22)}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: u(19), fontWeight: 600, color: "#0D0B18" }}>Training loss</span>
              <span style={{ fontSize: u(16), color: "#625D78" }}>SFT · LoRA r16 on Qwen3-4B</span>
            </div>
            <svg viewBox="0 0 600 300" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: u(250), marginTop: u(14) }}>
              {[0, 75, 150, 225, 300].map((y) => (
                <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#E4E1EF" strokeWidth="2" />
              ))}
              <polyline points={LOSS} fill="none" stroke="#5B3FD1" strokeWidth="4" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>,
      640,
      "center",
    ]
  }

  // RantAI: the four products, one line each from their sites.
  const items: [BrandId, string][] = [
    ["agents", "Open-source AI employees"],
    ["claw", "Lightweight AI agents"],
    ["lakehouse", "One lakehouse, dashboards built in"],
    ["llmops", "LLMOps for open models"],
  ]
  return [
    <div key="r" style={{ width: u(860), display: "grid", gridTemplateColumns: "1fr 1fr", gap: u(28) }}>
      {items.map(([id, line]) => (
        <div
          key={id}
          style={{
            aspectRatio: "1.02",
            borderRadius: u(36),
            padding: u(40),
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: pal.dark ? "#1A1A1A" : "#FFFFFF",
            boxShadow: pal.dark ? undefined : `0 ${u(14)} ${u(50)} rgba(0,0,0,.08)`,
          }}
        >
          <div
            style={{
              width: u(108),
              height: u(108),
              borderRadius: u(24),
              background: "#fff",
              display: "grid",
              placeItems: "center",
              boxShadow: pal.dark ? undefined : "inset 0 0 0 1px #E5E5E5",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={assets.logo(id)} alt="" style={{ width: u(66), height: u(66), objectFit: "contain" }} />
          </div>
          <div>
            <div style={{ fontSize: u(38), fontWeight: 500, letterSpacing: "-0.02em", color: pal.head, whiteSpace: "nowrap" }}>{getBrand(id).name}</div>
            <div style={{ fontSize: u(26), color: pal.faint, marginTop: u(6), lineHeight: 1.3 }}>{keepWords(line)}</div>
          </div>
        </div>
      ))}
    </div>,
    860,
    "center",
  ]
}

/* ------------------------------------------------------------------ */
/* Post                                                                */
/* ------------------------------------------------------------------ */

function LogoMark({ brand, size, onDark, u, src }: { brand: BrandId; size: number; onDark: boolean; u: U; src: string }) {
  const png = getBrand(brand).logo.format === "png"
  if (onDark) {
    const inner = png ? 0.78 : 0.62
    return (
      <span style={{ width: u(size), height: u(size), borderRadius: u(size * 0.22), background: "#fff", display: "grid", placeItems: "center", flex: "none" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" style={{ width: u(size * inner), height: u(size * inner), objectFit: "contain" }} />
      </span>
    )
  }
  const h = png ? size * 0.86 : size * 0.64
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" style={{ height: u(h), width: "auto", flex: "none", display: "block" }} />
}

export function Post({
  design: d,
  mode = "fluid",
  slide = 0,
  editable = false,
  onEdit,
  assets = previewAssets,
  placeholders,
  pinned = null,
  onSlotFocus,
  onImage,
}: PostProps) {
  const f = getStudioFormat(d.format)
  const W = f.width
  const H = f.height
  const u: U = mode === "px" ? (v) => `${Math.round(v * 100) / 100}px` : (v) => `${((v / W) * 100).toFixed(4)}cqw`
  const T = typeFor(f)
  const pal = paletteOf(d)
  const split = isSplit(f)
  const look = lookOf(d.brand)
  const s = f.safe
  const logoPos = d.style.logo === "auto" ? formatLogoPosition(f) : d.style.logo
  const cw = W - s.left - s.right
  const slideIndex = d.template === "carousel" ? Math.min(2, Math.max(0, slide)) : 0
  const current = d.slides ? d.slides[slideIndex] : null
  const S = current ? { eyebrow: current.kicker, headline: current.headline, sub: current.sub } : d.slots
  const path = (k: "eyebrow" | "headline" | "sub") => (current ? `slides.${slideIndex}.${k === "eyebrow" ? "kicker" : k}` : k)
  const hs = d.template === "statement" ? 1.18 : d.template === "announce" ? 1.06 : 1
  const announce = d.template === "announce"
  const show = (v: string, at: string) => v !== "" || (editable && pinned === at)
  const ed = { editable, onEdit, onSlotFocus, placeholders, pinned, onImage: editable ? onImage : undefined }
  const edProps = { editable, onEdit, onSlotFocus }

  // Pattern
  let pattern: ReactNode = null
  const p = patternInfo(d.style.pattern)
  if (p) {
    const variant: PatternVariantId = pal.dark ? "dark" : "light"
    const sc = Math.max(W, H) / 2048
    const mask = p.kind === "edge" ? "linear-gradient(135deg, transparent 34%, #000 78%)" : undefined
    pattern = (
      <div
        data-layer="pattern"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url("${assets.pattern(p.id, variant)}")`,
          backgroundSize: `${u(p.tile.width * sc)} ${u(p.tile.height * sc)}`,
          WebkitMaskImage: mask,
          maskImage: mask,
        }}
      />
    )
  }

  const rootStyle: CSSProperties = {
    ...(mode === "px" ? { width: W, height: H } : { width: "100%", aspectRatio: `${W} / ${H}`, containerType: "inline-size" }),
    position: "relative",
    overflow: "hidden",
    background: pal.bg,
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif",
    color: pal.head,
    WebkitFontSmoothing: "antialiased",
    lineHeight: 1.2,
    textAlign: "left",
    boxSizing: "border-box",
  }

  // A cover with no words: the brand's logo on its tile, centred on the pattern.
  if (d.template === "coverMark" && isProductBrand(d.brand)) {
    const side = Math.round(H * 0.3)
    return (
      <div data-post={f.id} style={rootStyle}>
        {pattern}
        <div data-slot="logo" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", boxShadow: `0 ${u(24)} ${u(70)} rgba(0,0,0,.18)`, borderRadius: u(side * 0.22) }}>
          <LogoMark brand={d.brand} size={side} onDark u={u} src={assets.logo(d.brand)} />
        </div>
      </div>
    )
  }

  // Text block
  const text: ReactNode[] = []
  if (d.template !== "statement" && d.template !== "terminal" && d.template !== "carousel" && show(S.eyebrow, path("eyebrow"))) {
    text.push(
      announce ? (
        <div key="e" style={{ marginBottom: u(T.small * 1.1), display: "flex" }}>
          <Editable
            path={path("eyebrow")}
            value={S.eyebrow}
            {...edProps}
            placeholder={placeholders?.eyebrow}
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: u(T.small * 2),
              padding: `0 ${u(T.small * 0.8)}`,
              borderRadius: 999,
              background: pal.chip,
              color: pal.chipText,
              fontSize: u(T.small),
              fontWeight: 500,
              whiteSpace: "nowrap",
            }}
          />
        </div>
      ) : (
        <Editable
          key="e"
          path={path("eyebrow")}
          value={S.eyebrow}
          {...edProps}
          placeholder={placeholders?.eyebrow}
          style={{ fontSize: u(T.small), fontWeight: 500, color: pal.sub, opacity: pal.subOpacity, marginBottom: u(T.small * 0.75), letterSpacing: "-0.01em" }}
        />
      )
    )
  }
  if (d.template === "carousel" && current && show(current.kicker, path("eyebrow"))) {
    text.push(
      <Editable
        key="k"
        path={path("eyebrow")}
        value={current.kicker}
        {...edProps}
        placeholder={placeholders?.eyebrow}
        style={{ fontSize: u(T.small), fontWeight: 500, color: pal.sub, opacity: pal.subOpacity, marginBottom: u(T.small * 0.75) }}
      />
    )
  }
  text.push(
    <Editable
      key="h"
      path={path("headline")}
      value={S.headline}
      {...edProps}
      placeholder={placeholders?.headline}
      lineHeight={1.02}
      style={{
        fontSize: u(T.headline * hs),
        lineHeight: 1.02,
        letterSpacing: "-0.045em",
        fontWeight: 500,
        color: pal.head,
        textWrap: "balance",
      }}
    />
  )
  if (show(S.sub, path("sub"))) {
    text.push(
      <Editable
        key="s"
        path={path("sub")}
        value={S.sub}
        {...edProps}
        placeholder={placeholders?.sub}
        lineHeight={1.32}
        style={{
          marginTop: u(T.headline * 0.34),
          fontSize: u(T.body * (d.template === "statement" ? 1.1 : 1)),
          lineHeight: 1.32,
          letterSpacing: "-0.01em",
          color: pal.sub,
          opacity: pal.subOpacity,
          textWrap: "pretty",
          maxWidth: u(cw * (split ? 1 : 0.86)),
        }}
      />
    )
  }
  if (announce && show(d.slots.url, "url")) {
    text.push(
      <div key="u" style={{ marginTop: u(T.headline * 0.62), display: "flex" }}>
        <Editable
          path="url"
          value={d.slots.url}
          {...edProps}
          placeholder={placeholders?.url}
          style={{
            height: u(T.body * 2.5),
            padding: `0 ${u(T.body * 1.3)}`,
            borderRadius: 999,
            background: pal.dark ? "#FFFFFF" : NAVY,
            color: pal.dark ? NAVY : "#FFFFFF",
            display: "inline-flex",
            alignItems: "center",
            fontSize: u(T.body * 0.95),
            fontWeight: 500,
            letterSpacing: "-0.02em",
            whiteSpace: "nowrap",
          }}
        />
      </div>
    )
  }
  const textBlock = (
    <div key="text" data-block="text" style={{ flex: "none" }}>
      {text}
    </div>
  )

  // Signature: the logo and the full name.
  const tile = f.logoTile
  let right: ReactNode = null
  if (d.template === "carousel") {
    right =
      slideIndex < 2 ? (
        <span
          style={{
            marginLeft: "auto",
            width: u(tile * 0.7),
            height: u(tile * 0.7),
            borderRadius: "50%",
            background: pal.dark ? "rgba(255,255,255,.12)" : look.neutrals[2],
            display: "grid",
            placeItems: "center",
          }}
        >
          <Icon name="arrow" size={tile * 0.3} color={pal.head} u={u} />
        </span>
      ) : null
  } else if (!split && !announce && d.template !== "terminal" && logoPos === "bottom") {
    right = <span style={{ marginLeft: "auto", fontSize: u(T.small), color: pal.sub, opacity: pal.subOpacity, whiteSpace: "nowrap" }}>{siteOf(d.brand)}</span>
  }
  // No brand has no signature: no logo, no name, no site.
  const signature = isProductBrand(d.brand) ? (
    <div key="sig" data-slot="logo" style={{ display: "flex", alignItems: "center", gap: u(tile * (pal.dark ? 0.24 : 0.2)), height: u(tile), flex: "none", width: "100%" }}>
      <LogoMark brand={d.brand} size={tile} onDark={pal.dark} u={u} src={assets.logo(d.brand)} />
      <span style={{ fontSize: u(tile * 0.3), fontWeight: 500, letterSpacing: "-0.02em", whiteSpace: "nowrap", color: pal.head }}>{getBrand(d.brand).name}</span>
      {right}
    </div>
  ) : null

  // Carousel top row: series title and slide dots.
  const top =
    d.template === "carousel" ? (
      <div key="top" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: u(T.headline * 0.9), flex: "none" }}>
        <Editable path="eyebrow" value={d.slots.eyebrow} {...edProps} placeholder={placeholders?.eyebrow} style={{ fontSize: u(T.small), fontWeight: 500, color: pal.head }} />
        <span style={{ display: "flex", gap: u(8) }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: u(44), height: u(6), borderRadius: 3, background: pal.head, opacity: i === slideIndex ? 1 : 0.3 }} />
          ))}
        </span>
      </div>
    ) : null

  const vis = visualFor(d, u, pal, slideIndex, assets, ed)
  const visual = (margin?: string) =>
    vis ? (
      <div key="vis" style={{ display: "flex", flex: "1 1 0", minHeight: 0, minWidth: 0, margin }}>
        <Fit align={vis[2]} width={vis[1]} u={u}>
          {vis[0]}
        </Fit>
      </div>
    ) : null
  const spacer = (k: string) => <div key={k} style={{ flex: "1 1 0", minHeight: 0 }} />
  const gapV = T.headline * 0.62

  let inner: ReactNode
  if (!split) {
    const parts: ReactNode[] = []
    if (signature && logoPos === "top") parts.push(signature, <div key="g" style={{ height: u(gapV), flex: "none" }} />)
    if (top) parts.push(top)
    if (d.template === "statement") parts.push(spacer("s1"), textBlock, spacer("s2"))
    // Words alone (No brand): they sit at the foot of the post, where a signature would be.
    else if (!signature && !vis) parts.push(spacer("s3"), textBlock)
    else {
      parts.push(textBlock)
      parts.push(vis ? visual(`${u(gapV)} 0`) : spacer("s3"))
    }
    if (signature && logoPos === "bottom") parts.push(signature)
    inner = (
      <div style={{ position: "absolute", left: u(s.left), top: u(s.top), width: u(cw), height: u(H - s.top - s.bottom), display: "flex", flexDirection: "column" }}>{parts}</div>
    )
  } else {
    const colW = vis ? cw * 0.47 : cw * 0.8
    const left: ReactNode[] = []
    if (signature && logoPos === "top") left.push(signature)
    left.push(spacer("s1"), top, textBlock, spacer("s2"))
    if (signature && logoPos === "bottom") left.push(signature)
    inner = (
      <div style={{ position: "absolute", left: u(s.left), top: u(s.top), width: u(cw), height: u(H - s.top - s.bottom), display: "flex", gap: u(T.headline * 0.8) }}>
        <div style={{ width: u(colW), flex: "none", display: "flex", flexDirection: "column", minHeight: 0 }}>{left}</div>
        {vis ? <div style={{ flex: 1, display: "flex", minWidth: 0 }}>{visual()}</div> : null}
      </div>
    )
  }

  return (
    <div data-post={f.id} style={rootStyle}>
      {pattern}
      {inner}
    </div>
  )
}
