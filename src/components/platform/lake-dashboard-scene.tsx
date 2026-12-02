"use client"

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"
import { useLocale, useTranslations } from "next-intl"
import {
  BarChart3,
  ChevronRight,
  Database,
  GitBranch,
  HeartPulse,
  Home,
  MoreHorizontal,
  Pencil,
  Settings,
  Share2,
  ShieldCheck,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { ProductLogo } from "@/components/shared/product-logo"
import { useScenePlayback, type SceneProps } from "./use-scene"

/**
 * A RantAI Lakehouse dashboard, rebuilt in code from the console's own
 * source (RantAI-dev/RantAI-Lakehouse, src/components/app-shell and
 * src/features/dashboards): Geist, the light theme tokens, the sidebar
 * with its sections (the Dashboards row named after the open dashboard,
 * Data unfolded), the dashboard header with the edit pencil, the ⋯ menu and
 * Share, the KPI strip and the "soft" tiles (muted fill, 16px corners, no
 * border), and charts drawn like the ECharts options it uses: the default
 * palette, a smooth line with a 0.15 area, horizontal bars with rounded
 * ends and a 45–72% donut with a circle legend. Sizes are the console's in
 * em (1em = its 16px rem), so the whole page scales with the tile.
 *
 * The data is a made-up retail demo workspace. It draws in when it comes on
 * screen (the line, counts, bars, the donut sweep), then refreshes in place
 * every few seconds as if new orders came in. The trend chart has the
 * console's crosshair and tooltip under a mouse.
 */

// The console's light tokens
const C = {
  bg: "#ffffff",
  fg: "#090b0c",
  muted: "#f1f3f3",
  mutedFg: "#67787c",
  border: "#e3e7e8",
  sidebar: "#f9fbfb",
  accentFg: "#161b1d",
  primary: "#0069a8",
  primaryFg: "#f0f9ff",
  axis: "#71717a",
  split: "rgba(0,0,0,0.06)",
}
// The console's default chart palette (lib/chart-palettes.ts)
const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b"]

/* -- Data: a retail demo workspace, refreshed in place -------------------- */

/** Orders per month, Dec 2024 to Nov 2026; the last month is still filling. */
const TREND = [
  88_412, 84_930, 91_276, 95_118, 93_604, 99_870, 104_215, 101_932, 97_480,
  103_611, 112_904, 124_377, 96_085, 92_741, 99_318, 104_906, 102_377, 109_865,
  114_202, 111_540, 107_013, 113_758, 121_066, 128_431,
]
const FIRST_MONTH = { year: 2024, month: 11 } // December 2024, 0-based month
/** Each refresh: this month's orders and buyers grow, the mix shifts a little. */
const SNAPSHOTS = [
  { orders: 128_431, buyers: 38_902, returns: 0.024, cats: [31_204, 21_987, 18_412, 14_036, 11_875, 7_342], channels: [59_120, 34_870, 23_011, 11_430] },
  { orders: 129_066, buyers: 39_087, returns: 0.023, cats: [31_402, 22_096, 18_530, 14_101, 11_960, 7_391], channels: [59_355, 35_102, 23_164, 11_445] },
  { orders: 129_740, buyers: 39_255, returns: 0.025, cats: [31_590, 22_231, 18_598, 14_189, 12_047, 7_422], channels: [59_617, 35_318, 23_350, 11_455] },
  { orders: 130_318, buyers: 39_412, returns: 0.024, cats: [31_771, 22_340, 18_689, 14_250, 12_102, 7_480], channels: [59_840, 35_521, 23_480, 11_477] },
]
const STORES = 42
const Y_MAX = 150_000
const X_STEPS = TREND.length - 1

type Flat = number[]
/** Everything that moves, as one list: 4 KPIs, the trend, 6 bars, 4 channels. */
function flatten(snap: number, zero = false): Flat {
  const s = SNAPSHOTS[snap % SNAPSHOTS.length]
  const trend = [...TREND.slice(0, -1), s.orders]
  const all = [s.orders, s.buyers, STORES, s.returns, ...trend, ...s.cats, ...s.channels]
  return zero ? all.map(() => 0) : all
}
const AT = { kpi: 0, trend: 4, cats: 4 + TREND.length, channels: 4 + TREND.length + 6 }

/** Eases a list of numbers to a new target, frame by frame. */
function useTween(target: Flat, ms: number, instant: boolean) {
  const [value, setValue] = useState(target)
  const current = useRef(target)
  const key = target.join(",")
  useEffect(() => {
    const to = key.split(",").map(Number)
    const from = current.current
    // Already there (a still frame, or a repeat target): nothing to animate.
    if (to.every((x, i) => x === from[i])) return
    const start = performance.now()
    // Every other frame (~30 fps) is smooth enough for counting numbers and
    // growing bars, and halves the renders.
    let odd = false
    let id = requestAnimationFrame(function step(now) {
      const t = instant || ms <= 0 ? 1 : Math.min(1, (now - start) / ms)
      odd = !odd
      if (odd || t === 1) {
        const e = 1 - (1 - t) ** 3
        const next = to.map((x, i) => (from[i] ?? 0) + (x - (from[i] ?? 0)) * e)
        current.current = next
        setValue(next)
      }
      if (t < 1) id = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(id)
  }, [key, ms, instant])
  return value
}

/** A smooth path through points (Catmull-Rom as cubic Béziers), like ECharts' smooth line. */
function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const k = 0.18
    d += ` C${p1[0] + (p2[0] - p0[0]) * k} ${p1[1] + (p2[1] - p0[1]) * k} ${p2[0] - (p3[0] - p1[0]) * k} ${p2[1] - (p3[1] - p1[1]) * k} ${p2[0]} ${p2[1]}`
  }
  return d
}

type Copy = {
  title: string
  subtitle: string
}

export function LakeDashboardScene({
  active = true,
  start = "begin",
  variant = "tile",
}: SceneProps) {
  const t = useTranslations("platform.scenes.lake")
  const locale = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const { reduce, playing } = useScenePlayback(rootRef, active)
  const [entered, setEntered] = useState(start === "done")
  const [snap, setSnap] = useState(0)

  // Draw in the first time it is seen; then refresh in place while seen.
  useEffect(() => {
    if (!playing) return
    const id = entered
      ? setTimeout(() => setSnap((n) => n + 1), 4800)
      : setTimeout(() => setEntered(true), 150)
    return () => clearTimeout(id)
  }, [playing, entered, snap])

  const shown = reduce || entered
  const v = useTween(flatten(reduce ? 0 : snap, !shown), shown && !reduce ? 1100 : 0, reduce)

  const fmt = useMemo(() => {
    const int = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
    const pct = new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })
    const compact = new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 0,
    })
    const month = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
    })
    return {
      int: (n: number) => int.format(Math.round(n)),
      pct: (n: number) => pct.format(n),
      compact: (n: number) => compact.format(n),
      month: (i: number) =>
        month.format(
          new Date(FIRST_MONTH.year, FIRST_MONTH.month + i, 1)
        ),
    }
  }, [locale])

  const kpis = [
    { label: t("kpis.orders"), value: fmt.int(v[AT.kpi]) },
    { label: t("kpis.buyers"), value: fmt.int(v[AT.kpi + 1]) },
    { label: t("kpis.stores"), value: fmt.int(v[AT.kpi + 2]) },
    { label: t("kpis.returns"), value: fmt.pct(v[AT.kpi + 3]) },
  ]
  const trend = v.slice(AT.trend, AT.trend + TREND.length)
  const cats = v.slice(AT.cats, AT.cats + 6)
  const channels = v.slice(AT.channels, AT.channels + 4)

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={t("ariaLabel")}
      className="@container/scene absolute inset-0 font-sans select-none"
      style={{ background: C.bg, color: C.fg }}
    >
      <div
        aria-hidden="true"
        className="flex h-full text-[length:var(--scene-fs,clamp(8.5px,2.5cqw,10px))] leading-normal"
      >
        <Sidebar variant={variant} />

        {/* The page. On a phone there is no sidebar, so the header starts
            beside the tile's name pill, not under it. */}
        <div
          className={cn(
            "@container/main flex min-w-0 flex-1 flex-col gap-[0.75em] px-[1em]",
            variant === "tile"
              ? "pt-[19px] @min-[300px]/scene:pt-[0.75em]"
              : "pt-[0.75em]"
          )}
        >
          {/* Header: the title, then the pencil, the ⋯ menu and Share (the primary, last) */}
          <div
            className={cn(
              "flex items-center gap-[0.5em]",
              variant === "tile" && "pl-[34px] @min-[300px]/scene:pl-0"
            )}
          >
            <span className="min-w-0 flex-1 truncate text-[1.5em] leading-tight font-semibold tracking-tight">
              {t("dashboard")}
            </span>
            <span
              className="hidden size-[2em] place-items-center @min-[200px]/main:grid"
              style={{ color: C.mutedFg }}
            >
              <Pencil className="size-[1em]" />
            </span>
            <span
              className="hidden size-[2em] place-items-center @min-[200px]/main:grid"
              style={{ color: C.mutedFg }}
            >
              <MoreHorizontal className="size-[1em]" />
            </span>
            <span
              className="inline-flex h-[2em] items-center gap-[0.375em] rounded-[0.5em] px-[0.625em] text-[length:max(0.875em,8px)] font-medium"
              style={{ background: C.primary, color: C.primaryFg }}
            >
              <Share2 className="size-[1.05em]" />
              {/* On the narrowest page the button keeps its icon only */}
              <span className="hidden @min-[150px]/main:inline">{t("share")}</span>
            </span>
          </div>

          {/* The grid: the trend with two KPI tiles beside it, then the breakdowns */}
          <div className="flex shrink-0 gap-[0.75em]">
            <Trend
              copy={{ title: t("trend.title"), subtitle: t("trend.subtitle") }}
              series={t("trend.series")}
              values={trend}
              drawn={shown}
              instant={reduce}
              fmt={fmt}
            />
            <div className="flex w-[34%] shrink-0 flex-col gap-[0.75em]">
              <KpiTile {...kpis[0]} />
              <KpiTile {...kpis[1]} />
            </div>
          </div>
          <div className="flex shrink-0 gap-[0.75em]">
            <Bars
              copy={{ title: t("bars.title"), subtitle: t("bars.subtitle") }}
              labels={t.raw("bars.items") as string[]}
              values={cats}
              fmt={fmt}
            />
            <div className="flex w-[34%] shrink-0 flex-col gap-[0.75em]">
              <KpiTile {...kpis[2]} />
              <KpiTile {...kpis[3]} />
            </div>
          </div>
          <div className="flex shrink-0 gap-[0.75em]">
            <Donut
              copy={{ title: t("donut.title"), subtitle: t("donut.subtitle") }}
              labels={t.raw("donut.items") as string[]}
              values={channels}
              target={SNAPSHOTS[(reduce ? 0 : snap) % SNAPSHOTS.length].channels}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/* -- Sidebar ------------------------------------------------------------- */

const ROW = "flex h-[2em] items-center gap-[0.5em] rounded-[0.375em] px-[0.5em]"
const LABEL = "min-w-0 flex-1 truncate text-[length:max(0.875em,8px)]"
const QUIET = { color: `${C.fg}b3` }

/** A sidebar row; a section that folds has a chevron, turned when it is open. */
function NavRow({
  icon: Icon,
  text,
  fold,
}: Readonly<{ icon: typeof Home; text: string; fold?: "open" | "closed" }>) {
  return (
    <div className={ROW} style={QUIET}>
      <Icon className="size-[1em] shrink-0" />
      <span className={LABEL}>{text}</span>
      {fold && (
        <ChevronRight
          className={cn(
            "size-[0.875em] shrink-0 opacity-50",
            fold === "open" && "rotate-90"
          )}
        />
      )}
    </div>
  )
}

function Sidebar({ variant }: Readonly<{ variant: SceneProps["variant"] }>) {
  const t = useTranslations("platform.scenes.lake")
  return (
    // The console's sidebar; on a narrow page it is a drawer, so it is not drawn.
    // In the bento its header sits under the tile's name pill; elsewhere it
    // shows the console's own: the logo and "RantAI Lakehouse".
    <div
      className={cn(
        "hidden w-[9.5em] shrink-0 flex-col gap-[0.125em] border-r px-[0.5em] @min-[300px]/scene:flex",
        variant === "tile" ? "pt-[46px]" : "pt-[0.6em]"
      )}
      style={{ background: C.sidebar, borderColor: C.border }}
    >
      {variant === "hero" && (
        <div className="mb-[0.6em] flex h-[2em] items-center gap-[0.5em] px-[0.25em]">
          <ProductLogo id="lake" className="h-[1.4em] w-auto shrink-0" />
          <span className="truncate text-[length:max(0.875em,8px)] font-semibold">
            RantAI Lakehouse
          </span>
        </div>
      )}
      <NavRow icon={Home} text={t("nav.home")} />
      {/* Named after the dashboard it reopens */}
      <div
        className={cn(ROW, "font-medium")}
        style={{ background: C.muted, color: C.accentFg }}
      >
        <BarChart3 className="size-[1em] shrink-0" />
        <span className={LABEL}>{t("dashboard")}</span>
      </div>
      <NavRow icon={Database} text={t("nav.data")} fold="open" />
      <div
        className="ml-[0.875em] flex flex-col gap-[0.125em] border-l pl-[0.625em]"
        style={{ borderColor: C.border }}
      >
        {[t("nav.catalog"), t("nav.queryStudio"), t("nav.sources")].map((s) => (
          <div key={s} className={cn(ROW, "h-[1.75em]")} style={QUIET}>
            <span className={LABEL}>{s}</span>
          </div>
        ))}
      </div>
      <NavRow icon={GitBranch} text={t("nav.pipelines")} />
      <NavRow icon={ShieldCheck} text={t("nav.governance")} fold="closed" />
      <NavRow icon={HeartPulse} text={t("nav.monitoring")} fold="closed" />
      <NavRow icon={Settings} text={t("nav.administration")} fold="closed" />
    </div>
  )
}

/* -- Tiles --------------------------------------------------------------- */

/**
 * A KPI tile (KpiCard on a soft tile): its title, and the number centred,
 * shrunk to fit a narrow tile as the console's KpiValue does.
 */
function KpiTile({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div
      className="@container/kpi flex min-w-0 flex-1 flex-col rounded-[1em] px-[0.75em] pt-[0.45em] pb-[0.5em]"
      style={{ background: `${C.muted}73` }}
    >
      <p className="truncate text-[length:max(0.875em,8px)] leading-tight font-medium">
        {label}
      </p>
      <span className="flex flex-1 items-center pt-[0.2em]">
        <span className="block min-w-0 flex-1 truncate text-center text-[1em] leading-tight font-semibold tabular-nums @min-[52px]/kpi:text-[1.15em] @min-[64px]/kpi:text-[1.6em]">
          {value}
        </span>
      </span>
    </div>
  )
}

/** The console's "soft" tile: muted fill, 16px corners, title and subtitle, the ⋯ menu. */
function SoftTile({
  copy,
  className,
  children,
}: Readonly<{ copy: Copy; className?: string; children: ReactNode }>) {
  return (
    <div
      className={cn("flex min-w-0 flex-1 flex-col rounded-[1em]", className)}
      style={{ background: `${C.muted}73` }}
    >
      <div className="flex min-h-[2.5em] items-start gap-[0.375em] pt-[0.25em] pr-[0.5em] pl-[1em]">
        <div className="min-w-0 flex-1 pt-[0.4em]">
          <p className="truncate text-[length:max(0.875em,8px)] leading-tight font-medium">
            {copy.title}
          </p>
          <p
            className="truncate text-[length:max(0.6875em,8px)]"
            style={{ color: C.mutedFg }}
          >
            {copy.subtitle}
          </p>
        </div>
        <MoreHorizontal
          className="mt-[0.5em] size-[1em] shrink-0"
          style={{ color: C.mutedFg }}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-[0.5em] pb-[0.5em]">
        {children}
      </div>
    </div>
  )
}

type Fmt = {
  int: (n: number) => string
  compact: (n: number) => string
  month: (i: number) => string
}

const TICKS = [0, 50_000, 100_000, 150_000]

function Trend({
  copy,
  series,
  values,
  drawn,
  instant,
  fmt,
}: Readonly<{
  copy: Copy
  series: string
  values: number[]
  drawn: boolean
  instant: boolean
  fmt: Fmt
}>) {
  const [hover, setHover] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const W = 1000
  const H = 100
  const pts = values.map(
    (v, i) => [(i / X_STEPS) * W, H - (v / Y_MAX) * H] as [number, number]
  )
  const line = smoothPath(pts)
  const area = `${line} L${W} ${H} L0 ${H} Z`

  // The console's axis pointer: snap to the nearest month under a mouse.
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !plotRef.current) return
    const r = plotRef.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    setHover(Math.max(0, Math.min(X_STEPS, Math.round(x * X_STEPS))))
  }
  const hx = hover === null ? 0 : (hover / X_STEPS) * 100
  const hy = hover === null ? 0 : 100 - (values[hover] / Y_MAX) * 100

  return (
    <SoftTile copy={copy}>
      <div className="flex min-h-[3.5em] flex-1 gap-[0.4em] pt-[0.3em] pr-[0.5em] pl-[0.25em]">
        {/* Y axis */}
        <div
          className="relative w-[2.4em] shrink-0 text-right text-[length:max(0.625em,8px)] tabular-nums"
          style={{ color: C.axis }}
        >
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 leading-none"
              style={{ top: `${(1 - tick / Y_MAX) * 100}%` }}
            >
              {fmt.compact(tick)}
            </span>
          ))}
        </div>
        <div
          ref={plotRef}
          className="relative min-w-0 flex-1"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {/* Split lines */}
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute inset-x-0 h-px"
              style={{ top: `${(1 - tick / Y_MAX) * 100}%`, background: C.split }}
            />
          ))}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            style={{
              clipPath: drawn ? "inset(-10% 0 -10% 0)" : "inset(-10% 100% -10% 0)",
              transition: instant
                ? "none"
                : "clip-path 1.3s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <path d={area} fill={PALETTE[0]} fillOpacity={0.15} />
            <path
              d={line}
              fill="none"
              stroke={PALETTE[0]}
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          {/* The newest month: it breathes while it fills */}
          {drawn && hover === null && (
            <span
              className="absolute size-[0.55em] -translate-1/2 rounded-full ring-2 ring-white motion-safe:animate-pulse"
              style={{
                left: "100%",
                top: `${100 - (values[X_STEPS] / Y_MAX) * 100}%`,
                background: PALETTE[0],
              }}
            />
          )}
          {hover !== null && (
            <>
              <span
                className="absolute inset-y-0 w-px"
                style={{ left: `${hx}%`, background: `${C.axis}66` }}
              />
              <span
                className="absolute size-[0.6em] -translate-1/2 rounded-full border-2 bg-white"
                style={{ left: `${hx}%`, top: `${hy}%`, borderColor: PALETTE[0] }}
              />
              {/* ECharts' tooltip as the console sets it: white, 12px, the series dot */}
              <span
                className={cn(
                  "absolute top-0 z-10 rounded-[0.375em] border bg-white px-[0.6em] py-[0.35em] whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.12)]",
                  hover > X_STEPS / 2 ? "-translate-x-[calc(100%+0.6em)]" : "translate-x-[0.6em]"
                )}
                style={{ left: `${hx}%`, borderColor: C.border }}
              >
                <span
                  className="block text-[length:max(0.6875em,8px)]"
                  style={{ color: C.mutedFg }}
                >
                  {fmt.month(hover)}
                </span>
                <span className="flex items-center gap-[0.4em] text-[length:max(0.75em,8px)]">
                  <span
                    className="size-[0.55em] rounded-full"
                    style={{ background: PALETTE[0] }}
                  />
                  {series}
                  <b className="ml-[0.6em] font-semibold tabular-nums">
                    {fmt.int(values[hover])}
                  </b>
                </span>
              </span>
            </>
          )}
        </div>
      </div>
      {/* X axis: the years */}
      <div
        className="relative mt-[0.4em] h-[1.2em] text-[length:max(0.625em,8px)] tabular-nums"
        style={{ color: C.axis, marginLeft: "3.15em", marginRight: "0.5em" }}
      >
        {[1, 13].map((i) => (
          <span
            key={i}
            className="absolute -translate-x-1/2"
            style={{ left: `${(i / X_STEPS) * 100}%` }}
          >
            {FIRST_MONTH.year + 1 + (i === 13 ? 1 : 0)}
          </span>
        ))}
      </div>
    </SoftTile>
  )
}

function Bars({
  copy,
  labels,
  values,
  fmt,
}: Readonly<{ copy: Copy; labels: string[]; values: number[]; fmt: Fmt }>) {
  const max = 40_000
  return (
    <SoftTile copy={copy}>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-[0.5em] gap-y-[0.35em] px-[0.5em] pt-[0.3em]">
        {labels.map((label, i) => (
          <div key={label} className="contents">
            <span
              className="truncate text-right text-[length:max(0.625em,8px)]"
              style={{ color: C.axis }}
            >
              {label}
            </span>
            <span className="relative h-[0.9em]">
              <span
                className="absolute inset-y-0 left-0 rounded-r-[3px]"
                style={{ width: `${(values[i] / max) * 100}%`, background: PALETTE[0] }}
              />
            </span>
          </div>
        ))}
        <span />
        <span
          className="flex justify-between text-[length:max(0.625em,8px)] tabular-nums"
          style={{ color: C.axis }}
        >
          {[0, 20_000, 40_000].map((n) => (
            <span key={n}>{fmt.compact(n)}</span>
          ))}
        </span>
      </div>
    </SoftTile>
  )
}

function Donut({
  copy,
  labels,
  values,
  target,
}: Readonly<{
  copy: Copy
  labels: string[]
  values: number[]
  target: number[]
}>) {
  // While it draws in, the ring sweeps round; after that the parts share the circle.
  const total = Math.max(
    values.reduce((a, b) => a + b, 0),
    target.reduce((a, b) => a + b, 0) * 0.999
  )
  const R = 29.25 // the ring between the console's 45% and 72% radii
  const len = 2 * Math.PI * R
  const gap = 0.6
  const parts = values.map((v) => (v / total) * len)
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <SoftTile copy={copy}>
      <div className="flex flex-col items-center pt-[0.2em]">
        <svg viewBox="0 0 100 100" className="size-[7.5em] -rotate-90">
          {values.map((_, i) => {
            const dash = Math.max(0, parts[i] - gap)
            return (
              <circle
                key={i}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={PALETTE[i]}
                strokeWidth={13.5}
                strokeDasharray={`${dash} ${len - dash}`}
                strokeDashoffset={-starts[i]}
              />
            )
          })}
        </svg>
        <div className="mt-[0.3em] flex flex-wrap justify-center gap-x-[0.7em] gap-y-[0.2em] px-[0.3em]">
          {labels.map((label, i) => (
            <span
              key={label}
              className="flex items-center gap-[0.3em] text-[length:max(0.6875em,8px)]"
              style={{ color: C.axis }}
            >
              <span
                className="size-[0.6em] rounded-full"
                style={{ background: PALETTE[i] }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>
    </SoftTile>
  )
}
