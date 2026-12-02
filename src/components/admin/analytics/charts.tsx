"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { useTranslations } from "next-intl"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { DayPoint, LinkPlatform, SourceId } from "@/lib/analytics/types"
import type { Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { PostThumb, sourceColor, SourceIcon, useFormat, useSourceLabel } from "./ui"

/*
 * Hand-built SVG charts (no chart library): the overview's stacked daily
 * visitors by source, and a post's visitors per day since it was shared.
 */

/** The axis top: `ticks` steps of a clean size (1, 1.2, 1.5, 2, 2.5 … × 10ⁿ) that cover `v`. */
export function niceMax(v: number, ticks = 4): number {
  if (v <= 0) return ticks
  const raw = v / ticks
  const exp = Math.pow(10, Math.floor(Math.log10(raw)))
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * exp >= raw && (m * exp) % 1 === 0) return m * exp * ticks
  return 10 * exp * ticks
}

/** A column with rounded top corners. */
function roundTop(x: number, y: number, w: number, h: number, r: number): string {
  r = Math.min(r, w / 2, h)
  if (h <= 0) return ""
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

/** The width of an element, kept current. */
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setWidth(Math.round(el.clientWidth) || fallback)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fallback])
  return [ref, width] as const
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export interface SharedPost {
  code: string
  platform: LinkPlatform
  design: Design | null | undefined
}

/**
 * Stacked columns per day by source. Pointing at a day lights its band and
 * shows every source in a tooltip; pointing at one segment brings it forward.
 * Dots under the axis mark the days a tracked post went out. Arrow keys walk
 * the days when the chart has focus.
 */
export function VisitorsChart({
  days,
  sources,
  shared,
  label,
}: {
  days: DayPoint[]
  /** The sources drawn, bottom first. */
  sources: SourceId[]
  /** Posts shared on a day, by day. */
  shared: Record<string, SharedPost[]>
  label: string
}) {
  const t = useTranslations("analytics.chart")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  const [ref, W] = useWidth<HTMLDivElement>(720)
  const [hover, setHover] = useState<{ i: number; key: SourceId | null } | null>(null)

  const narrow = W < 560
  const H = narrow ? 184 : 228
  const m = { l: 40, r: 4, t: 8, b: 24 }
  const pw = Math.max(1, W - m.l - m.r)
  const ph = H - m.t - m.b
  const n = days.length
  const totals = days.map((d) => sources.reduce((a, k) => a + d.visitors[k], 0))
  const max = niceMax(Math.max(0, ...totals) * 1.04)
  const y = (v: number) => m.t + ph - (v / max) * ph
  const band = pw / Math.max(1, n)
  const cw = Math.max(2, Math.min(24, band * (n > 60 ? 0.72 : 0.62)))
  const gap = n > 60 ? 1 : 2
  const radius = n > 60 ? 1.5 : 4
  const step = n <= 7 ? 1 : n <= 31 ? (narrow ? 10 : 7) : narrow ? 30 : 15

  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const tick = (v: number) => (v >= 10_000 ? `${fmt.n(v / 1000)}K` : fmt.n(v))

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - r.left) * (W / r.width) - m.l) / band)
    if (i < 0 || i >= n) return setHover(null)
    const target = e.target as SVGElement
    const key = target.dataset?.i === String(i) ? ((target.dataset.k as SourceId | undefined) ?? null) : null
    setHover({ i, key })
  }
  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault()
      const cur = hover?.i ?? (e.key === "ArrowRight" ? -1 : n)
      setHover({ i: clamp(cur + (e.key === "ArrowRight" ? 1 : -1), 0, n - 1), key: null })
    }
    if (e.key === "Escape") setHover(null)
  }

  const hi = hover?.i ?? -1
  const tipLeft = hi >= 0 ? m.l + band * hi + band / 2 : 0
  const flip = tipLeft > W * 0.62

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
        className="block overflow-visible rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_text]:fill-muted-foreground [&_text]:text-[11.5px] [&_text]:tabular-nums"
      >
        {ticks.map((v, i) => {
          const yy = Math.round(y(v)) + 0.5
          return (
            <g key={i}>
              {i > 0 ? <line x1={m.l} x2={W - m.r} y1={yy} y2={yy} stroke="var(--an-grid)" shapeRendering="crispEdges" /> : null}
              <text x={m.l - 10} y={yy + 4} textAnchor="end">
                {tick(v)}
              </text>
            </g>
          )
        })}
        {days.map((_, i) => (
          <rect
            key={i}
            x={m.l + band * i}
            y={m.t}
            width={band}
            height={ph}
            rx={4}
            className={cn("fill-foreground/5 transition-opacity duration-100", hi === i ? "opacity-100" : "opacity-0")}
          />
        ))}
        <g key={`${n}-${sources.join()}`} className="motion-safe:animate-[an-rise_.6s_cubic-bezier(.23,1,.32,1)] [transform-box:fill-box] [transform-origin:bottom]">
          {days.map((d, i) => {
            const x = m.l + band * i + (band - cw) / 2
            const segs = sources.map((k) => ({ k, v: d.visitors[k] })).filter((s) => s.v > 0)
            let acc = 0
            return segs.map((s, j) => {
              const y0 = y(acc)
              const y1 = y(acc + s.v)
              acc += s.v
              const h = Math.max(0, y0 - y1 - (j === 0 ? 0 : gap))
              const dim = hover?.key && !(hover.i === i && hover.key === s.k)
              const common = {
                "data-k": s.k,
                "data-i": i,
                fill: sourceColor(s.k),
                className: cn("transition-opacity duration-150", dim && "opacity-30"),
              }
              return j === segs.length - 1 ? (
                <path key={s.k} {...common} d={roundTop(x, y1, cw, h, radius)} />
              ) : (
                <rect key={s.k} {...common} x={x} y={y1} width={cw} height={h} />
              )
            })
          })}
        </g>
        {days.map((d, i) =>
          shared[d.day]?.length ? (
            <circle key={d.day} cx={m.l + band * i + band / 2} cy={m.t + ph + 6} r={2.5} className="fill-foreground" opacity={0.55} />
          ) : null
        )}
        <line x1={m.l} x2={W - m.r} y1={m.t + ph + 0.5} y2={m.t + ph + 0.5} stroke="var(--an-axis)" shapeRendering="crispEdges" />
        {days.map((d, i) => {
          if ((n - 1 - i) % step !== 0) return null
          const last = i === n - 1
          return (
            <text key={d.day} x={m.l + band * i + band / 2 + (last ? Math.min(band / 2, 4) : 0)} y={H - 4} textAnchor={last ? "end" : "middle"}>
              {fmt.day(d.day)}
            </text>
          )
        })}
      </svg>
      {hi >= 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 min-w-44 rounded-[10px] border bg-popover px-3 py-2.5 text-[12.5px] shadow-[0_12px_40px_-12px_rgba(0,0,0,.22),0_4px_12px_-6px_rgba(0,0,0,.10)] animate-in fade-in-0 duration-100"
          style={{ left: flip ? tipLeft - 14 : tipLeft + 14, top: m.t + 4, transform: flip ? "translateX(-100%)" : undefined }}
        >
          <div className="mb-1.5 flex justify-between gap-3 whitespace-nowrap text-muted-foreground">
            <span>{fmt.dayLong(days[hi].day)}</span>
            <b className="font-semibold text-foreground tabular-nums">{fmt.n(totals[hi])}</b>
          </div>
          {[...sources].reverse().map((k) => (
            <div
              key={k}
              className={cn(
                "grid h-5 grid-cols-[10px_16px_minmax(0,1fr)_auto] items-center gap-1.5 whitespace-nowrap",
                hover?.key === k ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span className="h-0.5 w-2.5 rounded-[1px]" style={{ background: sourceColor(k) }} />
              <SourceIcon source={k} size={12} className="text-foreground" />
              <span>{sourceLabel(k)}</span>
              <b className="text-right font-semibold text-foreground tabular-nums">{fmt.n(days[hi].visitors[k])}</b>
            </div>
          ))}
          {shared[days[hi].day]?.map((p) => (
            <div key={p.code} className="mt-1.5 flex items-center gap-2 border-t pt-2 whitespace-nowrap text-foreground">
              <PostThumb design={p.design} width={22} height={22} className="rounded-[4px]" />
              <span>{t("postShared", { platform: sourceLabel(p.platform) })}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Toggles under the chart: a swatch, the source's mark, its name and total. */
export function ChartLegend({
  sources,
  totals,
  hidden,
  onToggle,
}: {
  sources: SourceId[]
  totals: Record<SourceId, number>
  hidden: Set<SourceId>
  onToggle: (s: SourceId) => void
}) {
  const t = useTranslations("analytics")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  return (
    <div role="group" aria-label={t("chart.legend")} className="mt-3 flex flex-wrap gap-1">
      {sources.map((k) => {
        const off = hidden.has(k)
        const button = (
          <button
            key={k}
            type="button"
            aria-pressed={!off}
            onClick={() => onToggle(k)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-lg pr-2 pl-1.5 text-[13px] whitespace-nowrap outline-none transition-[background-color,opacity] duration-150 hover:bg-foreground/[0.06] focus-visible:ring-3 focus-visible:ring-ring/50",
              off && "opacity-45"
            )}
          >
            <span
              className="size-2.5 shrink-0 rounded-[3px]"
              style={off ? { boxShadow: "inset 0 0 0 1.5px var(--muted-foreground)" } : { background: sourceColor(k) }}
            />
            <SourceIcon source={k} size={13} />
            <span>{sourceLabel(k)}</span>
            <span className="text-muted-foreground tabular-nums">{fmt.n(totals[k])}</span>
          </button>
        )
        return k === "search" || k === "direct" || k === "other" ? (
          <Tooltip key={k}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent>{t(`sourceHints.${k}`)}</TooltipContent>
          </Tooltip>
        ) : (
          button
        )
      })}
    </div>
  )
}

/** One series as columns (a post's visitors per day). */
export function ColumnsChart({ days, color, label }: { days: { day: string; visitors: number }[]; color: string; label: string }) {
  const t = useTranslations("analytics.chart")
  const fmt = useFormat()
  const [ref, W] = useWidth<HTMLDivElement>(380)
  const [hi, setHi] = useState(-1)
  const H = 150
  const m = { l: 32, r: 2, t: 6, b: 22 }
  const pw = Math.max(1, W - m.l - m.r)
  const ph = H - m.t - m.b
  const n = days.length
  const values = days.map((d) => d.visitors)
  const max = niceMax(Math.max(1, ...values) * 1.05, 2)
  const y = (v: number) => m.t + ph - (v / max) * ph
  const band = pw / Math.max(1, n)
  const cw = Math.max(1.5, Math.min(24, band * 0.62))
  const marks = n <= 4 ? days.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1]

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - r.left) * (W / r.width) - m.l) / band)
    setHi(i >= 0 && i < n ? i : -1)
  }
  const cx = hi >= 0 ? m.l + band * hi + band / 2 : 0
  const flip = cx > W * 0.6
  let tip: ReactNode = null
  if (hi >= 0) {
    tip = (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 z-10 flex gap-3 rounded-[10px] border bg-popover px-3 py-2 text-[12.5px] whitespace-nowrap shadow-[0_12px_40px_-12px_rgba(0,0,0,.22)]"
        style={{ left: flip ? cx - 12 : cx + 12, transform: flip ? "translateX(-100%)" : undefined }}
      >
        <span className="text-muted-foreground">{fmt.day(days[hi].day)}</span>
        <b className="font-semibold tabular-nums">{t("visitorsCount", { count: values[hi] })}</b>
      </div>
    )
  }
  return (
    <div ref={ref} className="relative w-full select-none">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerLeave={() => setHi(-1)}
        className="block overflow-visible [&_text]:fill-muted-foreground [&_text]:text-[11.5px] [&_text]:tabular-nums"
      >
        {[0, 1, 2].map((i) => {
          const v = (max / 2) * i
          const yy = Math.round(y(v)) + 0.5
          return (
            <g key={i}>
              {i ? <line x1={m.l} x2={W} y1={yy} y2={yy} stroke="var(--an-grid)" shapeRendering="crispEdges" /> : null}
              <text x={m.l - 8} y={yy + 4} textAnchor="end">
                {fmt.n(v)}
              </text>
            </g>
          )
        })}
        {days.map((_, i) => (
          <rect key={i} x={m.l + band * i} y={m.t} width={band} height={ph} rx={4} className={cn("fill-foreground/5", hi === i ? "opacity-100" : "opacity-0")} />
        ))}
        <g className="motion-safe:animate-[an-rise_.6s_cubic-bezier(.23,1,.32,1)] [transform-box:fill-box] [transform-origin:bottom]">
          {values.map((v, i) => (v > 0 ? <path key={i} d={roundTop(m.l + band * i + (band - cw) / 2, y(v), cw, m.t + ph - y(v), n > 60 ? 1.5 : 4)} fill={color} /> : null))}
        </g>
        <line x1={m.l} x2={W} y1={m.t + ph + 0.5} y2={m.t + ph + 0.5} stroke="var(--an-axis)" shapeRendering="crispEdges" />
        {marks.map((i) => {
          const first = i === 0 && n > 4
          const last = i === n - 1 && n > 4
          const x = first ? m.l + band * i + (band - cw) / 2 : last ? m.l + band * i + (band + cw) / 2 : m.l + band * i + band / 2
          return (
            <text key={i} x={x} y={H - 4} textAnchor={first ? "start" : last ? "end" : "middle"}>
              {fmt.day(days[i].day)}
            </text>
          )
        })}
      </svg>
      {tip}
    </div>
  )
}
