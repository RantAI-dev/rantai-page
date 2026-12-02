"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import {
  Activity,
  Boxes,
  BrainCog,
  CheckCircle2,
  ChevronDown,
  Database,
  FlaskConical,
  House,
  ListTodo,
  Loader2,
  MessageSquareMore,
  PanelLeftClose,
  Radio,
  Search,
  Sparkles,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { ProductLogo } from "@/components/shared/product-logo"
import { poppins } from "./scene-fonts"
import { useScenePlayback, type SceneProps } from "./use-scene"

/**
 * RantAI LLMOps' Fine-tune page, rebuilt in code from the app's own source
 * (RantAI-dev/RantAI-LLMOps: components/layout/app-shell.tsx and
 * modules/finetune): Poppins and the app's warm light tokens, the sidebar
 * with its Main and Workspace groups and the active-row marker, the
 * Single run / Sweep / Compare switch, and the Training jobs list: each job
 * with its status badge, a progress bar while it runs, the "Log & loss"
 * monitor (the loss sparkline, training solid and eval dashed, on one
 * scale) and, when it is done, the before → after result on held-out rows.
 * Sizes are the app's in em (1em = its 16px rem).
 *
 * A job trains while the scene is on screen: the loss falls step by step;
 * when it finishes, its result appears and the next job starts above it.
 */

// The app's light tokens (styles/design-tokens.css)
const C = {
  bg: "#f9f8f7",
  ink: "#0b0b0b",
  inkSoft: "#555555",
  surface: "#f7f5f1",
  surface2: "#efebe4",
  border: "#dbd7d0",
  hairline: "#e1ddd8",
  sidebar: "#fafafa",
  warning: "#b45309",
}

const STEPS = 120
/** One job a cycle; the data are a made-up demo workspace. */
const JOBS = [
  { name: "ticket-triage", model: "Qwen2.5-7B-Instruct", data: "triage-labels.jsonl", before: 0.64, after: 0.82, test: 1200 },
  { name: "claim-routing", model: "Llama-3.1-8B-Instruct", data: "claims-2025.jsonl", before: 0.585, after: 0.769, test: 900 },
  { name: "refund-checks", model: "Qwen2.5-7B-Instruct", data: "refunds-q3.jsonl", before: 0.712, after: 0.864, test: 1500 },
]
const job = (run: number) => JOBS[((run % JOBS.length) + JOBS.length) % JOBS.length]

/** A small deterministic wobble, so each run's curve is its own. */
const wobble = (run: number, i: number) => {
  const s = Math.sin((run + 1) * 91.7 + i * 12.9898) * 43758.5453
  return s - Math.floor(s) - 0.5
}
const trainLoss = (run: number, i: number) =>
  0.62 + 1.25 * Math.exp(-i / 26) + wobble(run, i) * 0.09
const evalLoss = (run: number, i: number) =>
  0.74 + 1.05 * Math.exp(-i / 30) + wobble(run + 7, i) * 0.03

type State = { run: number; step: number; phase: "training" | "done" }
// The still frame: a job two thirds through, the last one finished below it.
const MID: State = { run: 1, step: 78, phase: "training" }

export function LlmopsFinetuneScene({
  active = true,
  start = "begin",
}: SceneProps) {
  const t = useTranslations("platform.scenes.llmops")
  const locale = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const { reduce, playing } = useScenePlayback(rootRef, active)
  const [state, setState] = useState<State>(
    start === "done" ? MID : { run: 1, step: 0, phase: "training" }
  )
  const s = reduce ? MID : state

  useEffect(() => {
    if (!playing) return
    const id =
      state.phase === "training"
        ? setTimeout(
            () =>
              setState((x) =>
                x.step + 2 >= STEPS
                  ? { ...x, step: STEPS, phase: "done" }
                  : { ...x, step: x.step + 2 }
              ),
            170
          )
        : setTimeout(
            () => setState((x) => ({ run: x.run + 1, step: 0, phase: "training" })),
            3800
          )
    return () => clearTimeout(id)
  }, [playing, state])

  const fmt = useMemo(() => {
    const pct = new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })
    const dec = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
    const int = new Intl.NumberFormat(locale)
    return {
      pct: (n: number) => pct.format(n),
      dec: (n: number) => dec.format(n),
      int: (n: number) => int.format(n),
    }
  }, [locale])

  // The newest job first; the one before it, finished, under it.
  const jobs = [
    { run: s.run, step: s.step, done: s.phase === "done" },
    { run: s.run - 1, step: STEPS, done: true },
  ]

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={t("ariaLabel")}
      className={cn(poppins.className, "@container/scene absolute inset-0 select-none")}
      style={{ background: C.bg, color: C.ink }}
    >
      <div
        aria-hidden="true"
        className="flex h-full text-[length:var(--scene-fs,clamp(8.5px,2.4cqw,10px))] leading-normal"
      >
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar: the sidebar toggle and the search */}
          <div
            className="flex shrink-0 items-center gap-[0.75em] border-b px-[1em] py-[0.6em]"
            style={{ borderColor: C.border, background: C.bg }}
          >
            <span
              className="grid size-[2em] shrink-0 place-items-center rounded-[0.375em] border"
              style={{ borderColor: C.surface2 }}
            >
              <PanelLeftClose className="size-[1em]" />
            </span>
            <span
              className="flex h-[2.25em] w-[min(100%,23em)] items-center gap-[0.6em] rounded-[0.5em] border px-[0.75em] text-[length:max(0.875em,8px)]"
              style={{ borderColor: C.surface2, color: C.inkSoft }}
            >
              <Search className="size-[1.1em] shrink-0" style={{ color: C.ink }} />
              {t("search")}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden px-[1.25em] pt-[1em]">
            <div className="mx-auto flex max-w-[48em] flex-col gap-[0.9em]">
              <h1 className="text-[1.125em] leading-tight font-semibold">{t("title")}</h1>
              {/* Single run / Sweep / Compare */}
              <div
                className="flex gap-[0.25em] rounded-[0.5em] border p-[0.25em]"
                style={{ borderColor: C.border, background: C.surface2 }}
              >
                {[t("tabs.single"), t("tabs.sweep"), t("tabs.compare")].map((label, i) => (
                  <span
                    key={label}
                    className={cn(
                      "flex-1 truncate rounded-[0.375em] px-[0.75em] py-[0.35em] text-center text-[length:max(0.8125em,8px)] font-medium",
                      i === 0 && "shadow-sm"
                    )}
                    style={i === 0 ? { background: C.surface, color: C.ink } : { color: C.inkSoft }}
                  >
                    {label}
                  </span>
                ))}
              </div>

              <h2 className="text-[length:max(0.875em,8px)] font-semibold">{t("jobs")}</h2>
              <div className="flex flex-col gap-[0.5em]">
                {jobs.map((j) => (
                  <motion.div
                    key={j.run}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <JobCard run={j.run} step={j.step} done={j.done} fmt={fmt} />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* -- Sidebar ------------------------------------------------------------- */

function Sidebar() {
  const t = useTranslations("platform.scenes.llmops")
  const main = [
    [House, t("nav.dashboard")],
    [Activity, t("nav.traces")],
    [ListTodo, t("nav.tasks")],
    [MessageSquareMore, t("nav.interact")],
    [Sparkles, t("nav.finetune")],
    [FlaskConical, t("nav.evals")],
    [Radio, t("nav.deployments")],
  ] as const
  const workspace = [
    [Boxes, t("nav.models")],
    [Database, t("nav.datasets")],
    [BrainCog, t("nav.compute")],
  ] as const
  const row = (Icon: (typeof main)[number][0], label: string, active = false) => (
    <div
      key={label}
      className="relative flex h-[2.25em] items-center gap-[0.5em] rounded-[0.5em] px-[0.75em] text-[length:max(0.875em,8px)]"
      style={
        active
          ? { background: C.surface2, color: C.ink, fontWeight: 500 }
          : { color: `${C.ink}b3` }
      }
    >
      {/* The app marks the open page with a bar at the row's left edge */}
      {active && (
        <span
          className="absolute top-1/2 left-0 h-[1.5em] w-[0.25em] -translate-y-1/2 rounded-r-[0.125em]"
          style={{ background: C.ink }}
        />
      )}
      <Icon className="size-[1em] shrink-0" />
      <span className="truncate">{label}</span>
    </div>
  )
  const group = (label: string) => (
    <p
      className="px-[0.5em] py-[0.25em] text-[length:max(0.875em,8px)] font-medium"
      style={{ color: C.inkSoft }}
    >
      {label}
    </p>
  )
  return (
    // A drawer on a narrow screen, so not drawn there.
    <div
      className="hidden w-[13.4em] shrink-0 flex-col border-r @min-[420px]/scene:flex"
      style={{ background: C.sidebar, borderColor: C.border }}
    >
      <div
        className="flex items-center gap-[0.75em] border-b px-[1em] py-[0.75em]"
        style={{ borderColor: C.border }}
      >
        <span className="grid size-[2em] shrink-0 place-items-center rounded-[0.25em] bg-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]">
          <ProductLogo id="llmops" className="h-[1.1em] w-auto" />
        </span>
        <span className="leading-none">
          <span className="block text-[length:max(0.875em,8px)] font-semibold">RantAI</span>
          <span
            className="mt-[0.25em] block text-[length:max(0.875em,8px)]"
            style={{ color: C.inkSoft }}
          >
            LLMOps
          </span>
        </span>
      </div>
      <div className="flex flex-col gap-[0.25em] px-[0.5em] pt-[0.75em]">
        {group(t("nav.main"))}
        {main.map(([Icon, label]) => row(Icon, label, label === t("nav.finetune")))}
        <div className="h-[0.5em]" />
        {group(t("nav.workspace"))}
        {workspace.map(([Icon, label]) => row(Icon, label))}
      </div>
    </div>
  )
}

/* -- A training job ------------------------------------------------------- */

type Fmt = {
  pct: (n: number) => string
  dec: (n: number) => string
  int: (n: number) => string
}

function JobCard({
  run,
  step,
  done,
  fmt,
}: Readonly<{ run: number; step: number; done: boolean; fmt: Fmt }>) {
  const t = useTranslations("platform.scenes.llmops")
  const j = job(run)
  const train = Array.from({ length: Math.max(2, step + 1) }, (_, i) => trainLoss(run, i))
  const evals = Array.from(
    { length: Math.floor(step / 10) + 1 },
    (_, k) => evalLoss(run, k * 10)
  )
  const last = train[train.length - 1]
  const lastEval = evals[evals.length - 1]
  const progress = Math.round((step / STEPS) * 100)

  return (
    <div
      className="rounded-[0.75em] border p-[0.75em]"
      style={{ borderColor: C.border, background: C.surface }}
    >
      <div className="flex items-center justify-between gap-[0.75em]">
        <div className="min-w-0">
          <p className="truncate text-[length:max(0.875em,8px)] font-medium">
            {j.name}
            <span
              className="ml-[0.5em] rounded-full px-[0.5em] py-[0.125em] align-middle text-[length:max(0.625em,8px)] font-medium"
              style={{ background: C.surface2 }}
            >
              {t("decision")}
            </span>
          </p>
          <p
            className="truncate text-[length:max(0.75em,8px)]"
            style={{ color: C.inkSoft }}
          >
            {j.model} · {j.data}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-[0.25em] rounded-full px-[0.5em] py-[0.125em] text-[length:max(0.6875em,8px)] font-medium",
            done ? "bg-emerald-50 text-emerald-700" : ""
          )}
          style={done ? undefined : { background: C.surface2, color: C.ink }}
        >
          {done ? (
            <CheckCircle2 className="size-[0.75em]" />
          ) : (
            <Loader2 className="size-[0.75em] motion-safe:animate-spin" />
          )}
          {done ? t("completed") : t("running")}
        </span>
      </div>

      {done ? (
        // Before → after, on the held-out rows
        <div
          className="mt-[0.5em] rounded-[0.375em] border p-[0.6em]"
          style={{ borderColor: C.hairline, background: C.bg }}
        >
          <p
            className="mb-[0.35em] truncate text-[length:max(0.6875em,8px)]"
            style={{ color: C.inkSoft }}
          >
            {t("beforeAfter", { count: fmt.int(j.test) })}
          </p>
          <div className="grid grid-cols-1 gap-[0.75em] @min-[360px]/scene:grid-cols-2">
            <Delta label={t("accuracy")} before={fmt.pct(j.before)} after={fmt.pct(j.after)} />
            <div className="hidden @min-[360px]/scene:block">
              <Delta
                label={t("ece")}
                before={fmt.dec(0.142 + wobble(run, 3) * 0.04)}
                after={fmt.dec(0.061 + wobble(run, 5) * 0.02)}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-[0.5em] flex items-center gap-[0.5em]">
          <span
            className="relative h-[0.375em] flex-1 overflow-hidden rounded-full"
            style={{ background: C.surface2 }}
          >
            <span
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-200 ease-out"
              style={{ width: `${progress}%`, background: C.ink }}
            />
          </span>
          <span
            className="w-[2.6em] text-right text-[length:max(0.6875em,8px)] tabular-nums"
            style={{ color: C.inkSoft }}
          >
            {progress}%
          </span>
        </div>
      )}

      {/* Log & loss: open while the job runs, one line when it is done */}
      <div className="mt-[0.5em] border-t pt-[0.5em]" style={{ borderColor: C.hairline }}>
        <p
          className="flex items-center gap-[0.25em] text-[length:max(0.75em,8px)] font-medium"
          style={{ color: C.inkSoft }}
        >
          <ChevronDown className={cn("size-[0.875em]", done && "-rotate-90")} />
          {t("logLoss")}
          <span className="ml-[0.25em] font-normal tabular-nums">
            · {t("loss")} {fmt.dec(last)} · {t("eval")} {fmt.dec(lastEval)}
          </span>
        </p>
        {!done && (
          <div
            className="mt-[0.5em] rounded-[0.375em] border p-[0.5em]"
            style={{ borderColor: C.hairline, background: C.bg }}
          >
            <div
              className="mb-[0.25em] flex items-center justify-between text-[length:max(0.6875em,8px)]"
              style={{ color: C.inkSoft }}
            >
              <span>{t("lossSteps", { count: train.length })}</span>
              <span className="tabular-nums">
                {fmt.dec(train[0])} → {fmt.dec(last)}
              </span>
            </div>
            <LossSparkline train={train} evals={evals} />
            <div className="mt-[0.25em] flex items-center gap-[0.75em] text-[length:max(0.625em,8px)]">
              <span style={{ color: C.ink }}>━ {t("training")}</span>
              <span style={{ color: C.warning }}>┄ {t("evalLegend")}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Delta({
  label,
  before,
  after,
}: Readonly<{ label: string; before: string; after: string }>) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[length:max(0.6875em,8px)]" style={{ color: C.inkSoft }}>
        {label}
      </p>
      <p className="text-[length:max(0.8125em,8px)] font-medium tabular-nums">
        <span style={{ color: C.inkSoft }}>{before}</span> → {after}
      </p>
    </div>
  )
}

/** The app's LossSparkline: both series on one y-scale, across the whole run. */
function LossSparkline({ train, evals }: Readonly<{ train: number[]; evals: number[] }>) {
  const w = 300
  const h = 48
  const pad = 3
  const all = [...train, ...evals]
  const min = Math.min(...all)
  const max = Math.max(...all)
  const span = max - min || 1
  // The x axis is the whole run, so the line grows to the right as it trains.
  const points = (series: number[], every: number) =>
    series
      .map((v, i) => {
        const x = pad + ((i * every) / STEPS) * (w - 2 * pad)
        const y = pad + (1 - (v - min) / span) * (h - 2 * pad)
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(" ")
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-[3em] w-full">
      <polyline
        points={points(train, 1)}
        fill="none"
        stroke={C.ink}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      {evals.length >= 2 && (
        <polyline
          points={points(evals, 10)}
          fill="none"
          stroke={C.warning}
          strokeWidth="1.5"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  )
}
