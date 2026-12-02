"use client"

import { useCallback, useMemo, type ComponentProps, type ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { ArrowDown, ArrowUp, Bookmark, Ellipsis, ImageOff, Search } from "lucide-react"

import { LogoTile } from "@/components/admin/studio/ui"
import { Post } from "@/components/admin/studio/post"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import type { Design } from "@/lib/brand/studio/templates"
import { SITES, type LinkPlatform, type SiteId, type SourceId } from "@/lib/analytics/types"
import { cn } from "@/lib/utils"

import { dayDate } from "./filter"
import { PLATFORM_ICONS } from "./platform-icons"

/*
 * The small pieces every Analytics page shares: the colour tokens, source
 * and site marks, number formats, panels, deltas, sparklines and post
 * thumbnails. Mockup direction A (`mockups/brand-studio/analytics`).
 */

/**
 * The page's tokens, on the CMS's <html> so the drawer (portalled to <body>)
 * sees them too. Source hues: six validated as adjacent pairs (dataviz
 * validator, light and dark), then two greys for the non-social rest.
 */
export const ANALYTICS_CSS = `
html.cms{--an-panel:#f4f4f4;--an-panel-hover:#ededed;--an-grid:#e1e1e1;--an-axis:#c2c2c2;--an-up:#0c7d4d;--an-down:#c42b1c;--an-ok:#0c7d4d;--an-ok-pale:#e3f3ea;--an-pick-bg:rgba(92,182,249,.15);--an-pick-fg:#0a5a94;
--s-instagram:#ee7fac;--s-linkedin:#257de0;--s-x:#f47230;--s-threads:#6a4ce2;--s-youtube:#ec4647;--s-search:#00b894;--s-direct:#a6a6a6;--s-other:#d4d4d4}
html.cms.dark{--an-panel:#171717;--an-panel-hover:#1d1d1d;--an-grid:#282828;--an-axis:#474747;--an-up:#53c58a;--an-down:#f0857a;--an-ok:#53c58a;--an-ok-pale:rgba(83,197,138,.14);--an-pick-bg:rgba(92,182,249,.16);--an-pick-fg:#a5d7fb;
--s-instagram:#e24d8b;--s-linkedin:#338ced;--s-x:#e76624;--s-threads:#9887ef;--s-youtube:#eb6263;--s-search:#00a888;--s-direct:#6e6e6e;--s-other:#444444}
@keyframes an-grow{from{transform:scaleY(.35)}}
@keyframes an-rise{from{transform:scaleY(0)}}
`

export const SOCIAL: readonly SourceId[] = ["instagram", "linkedin", "x", "threads", "youtube"]
export const isSocial = (s: SourceId) => SOCIAL.includes(s)
export const sourceColor = (s: SourceId) => `var(--s-${s})`

export const siteOf = (id: SiteId) => SITES.find((s) => s.id === id)!

/** A platform's real mark (Simple Icons), or a neutral icon for search, direct and other. */
export function SourceIcon({ source, size = 14, className }: { source: SourceId; size?: number; className?: string }) {
  if (source in PLATFORM_ICONS) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={cn("shrink-0 fill-current", className)}>
        <path d={PLATFORM_ICONS[source as LinkPlatform].path} />
      </svg>
    )
  }
  const Icon = source === "search" ? Search : source === "direct" ? Bookmark : Ellipsis
  return <Icon aria-hidden="true" className={cn("shrink-0", className)} style={{ width: size, height: size }} />
}

/** A site's logo on its white tile. */
export function SiteTile({ site, size = 16, className }: { site: SiteId; size?: number; className?: string }) {
  return <LogoTile brand={siteOf(site).brand} size={size} className={className} />
}

type Formatter = ReturnType<typeof useFormatter>

/** Numbers, percentages and days in the admin's language: 1,234 in English, 1.234 in Indonesian. */
export function makeFormat(f: Formatter) {
  return {
    n: (v: number) => f.number(Math.round(v)),
    pct: (share: number) => f.number(share, { style: "percent", maximumFractionDigits: 0 }),
    dec: (v: number, digits = 2) => f.number(v, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    day: (d: string) => f.dateTime(dayDate(d), { month: "short", day: "numeric" }),
    dayLong: (d: string) => f.dateTime(dayDate(d), { weekday: "short", month: "short", day: "numeric" }),
  }
}

export function useFormat() {
  const f = useFormatter()
  return useMemo(() => makeFormat(f), [f])
}

/** "rantai.dev/s/k3vq" from the full short URL. */
export const shortLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "")

export function useSourceLabel() {
  const t = useTranslations("analytics.sources")
  return useCallback((s: SourceId) => t(s), [t])
}

/** A rounded grey panel with a one-line head: title, a muted note, and controls on the right. */
export function Panel({
  title,
  sub,
  end,
  className,
  children,
  ...props
}: Omit<ComponentProps<"section">, "title"> & { title?: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-2xl bg-(--an-panel) px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-[18px]", className)} {...props}>
      {title ? (
        <div className="mb-2.5 flex min-h-8 items-center gap-2">
          <h2 className="text-sm font-semibold whitespace-nowrap">{title}</h2>
          {sub ? <span className="min-w-0 truncate text-[13px] text-muted-foreground">{sub}</span> : null}
          {end ? <div className="ml-auto flex shrink-0 items-center gap-1.5">{end}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

/** A change against the range before: green up, red down, in a fixed slot so nothing shifts. */
export function Delta({ value, points, title }: { value: number | null; points?: boolean; title?: string }) {
  const t = useTranslations("analytics.tiles")
  const fmt = useFormat()
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-[12.5px] font-medium text-muted-foreground">{t("new")}</span>
  }
  const r = Math.round(value)
  const label = points ? t("points", { value: fmt.n(Math.abs(r)) }) : fmt.pct(Math.abs(r) / 100)
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-0.5 text-[12.5px] font-medium whitespace-nowrap tabular-nums",
        r > 0 ? "text-(--an-up)" : r < 0 ? "text-(--an-down)" : "text-muted-foreground"
      )}
    >
      {r > 0 ? <ArrowUp className="size-3" /> : r < 0 ? <ArrowDown className="size-3" /> : null}
      {label}
    </span>
  )
}

/** A small line of values, with a soft area in the series colour and a dot on the last value. */
export function Spark({
  values,
  width = 72,
  height = 22,
  color,
  stretch,
  className,
}: {
  values: number[]
  width?: number
  height?: number
  color?: string
  /** Fill the box it is given (the line keeps its weight). */
  stretch?: boolean
  className?: string
}) {
  const max = Math.max(1, ...values)
  const n = values.length
  const x = (i: number) => (n === 1 ? width / 2 : (i / (n - 1)) * (width - 4) + 2)
  const y = (v: number) => height - 2 - (v / max) * (height - 5)
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`)
  const last = n - 1
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={stretch ? "none" : undefined}
      aria-hidden="true"
      className={cn("block", className)}
    >
      {color && n > 1 ? <path d={`M${x(0)},${height - 1}L${pts.join("L")}L${x(last)},${height - 1}Z`} fill={color} opacity={0.14} /> : null}
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color ?? "var(--muted-foreground)"}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {n && !stretch ? <circle cx={x(last)} cy={y(values[last])} r={2} fill={color ?? "var(--foreground)"} /> : null}
    </svg>
  )
}

/** Where a site's visitors came from, as one thin bar of source colours. */
export function MixBar({ mix, sources, className }: { mix: Record<SourceId, number>; sources: readonly SourceId[]; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-1.5 w-[72px] gap-0.5 overflow-hidden rounded-[3px]", className)}>
      {sources.map((k) => (mix[k] > 0 ? <i key={k} className="block h-full" style={{ flex: mix[k], background: sourceColor(k) }} /> : null))}
    </span>
  )
}

/**
 * A design's live post, fitted in a `width` × `height` box (the post keeps
 * its own shape). A deleted design shows an empty tile with a crossed image.
 */
export function PostThumb({
  design,
  width,
  height,
  platform,
  className,
}: {
  design: Design | null | undefined
  width: number
  height: number
  /** Adds the platform's mark in a corner. */
  platform?: LinkPlatform
  className?: string
}) {
  let inner: ReactNode
  if (!design) {
    inner = (
      <span className="grid size-full place-items-center text-muted-foreground">
        <ImageOff style={{ width: Math.min(18, width * 0.45), height: Math.min(18, width * 0.45) }} />
      </span>
    )
  } else {
    const f = getStudioFormat(design.format)
    const r = f.width / f.height
    const w = r >= width / height ? width : height * r
    inner = (
      <span className="grid size-full place-items-center">
        <span className="pointer-events-none block overflow-hidden rounded-[3px]" style={{ width: w }}>
          <Post design={design} />
        </span>
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn("relative block shrink-0 overflow-hidden rounded-md bg-foreground/[0.04] ring-1 ring-foreground/[0.08]", className)}
      style={{ width, height }}
    >
      {inner}
      {platform ? (
        <span className="absolute right-0.5 bottom-0.5 grid size-4 place-items-center rounded-[5px] bg-white text-[#0a0a0a] shadow-[0_1px_2px_rgba(0,0,0,.25)]">
          <SourceIcon source={platform} size={10} />
        </span>
      ) : null}
    </span>
  )
}

/** The words a tracked post goes by: the headline on the post, else the design's name. */
export function postTitle(design: Design | null | undefined, designName: string | null, deleted: string): string {
  if (!design) return designName ?? deleted
  return design.slides?.[0]?.headline || design.slots.headline || design.name || designName || deleted
}

/** A landing page: the host in grey, then the path; the home page reads as its host. */
export function PathLabel({ site, path, withHost, home }: { site: SiteId; path: string; withHost?: boolean; home: string }) {
  const host = siteOf(site).label
  if (!withHost) return <span className="truncate" title={`${host}${path}`}>{path === "/" ? home : path}</span>
  if (path === "/") return <span className="truncate">{host}</span>
  return (
    <span className="truncate" title={`${host}${path}`}>
      <span className="text-muted-foreground max-sm:hidden">{host}</span>
      {path}
    </span>
  )
}
