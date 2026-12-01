"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { cn } from "@/lib/utils"

import { useFollowLatest, useScenePlayback, type SceneProps } from "./use-scene"

/**
 * `rantaiclaw chat`, the terminal UI, rebuilt in code from the TUI's own
 * rendering (RantAI-dev/RantAIClaw src/tui/, as in the Claw site's TUI demo):
 * the RANTAICLAW block banner in its blue ramp, "Rantaiclaw vX" and the
 * "Available Skills" pane in gold and sky, "· session …", then turns as
 * "You:" / "Assistant:" with `└─ tool(args) ✓ preview` rows and "•" bullets.
 * Pinned at the bottom like the TUI's inline viewport: the "$ you"
 * composer box and the status line (spinner, "thinking…", the running
 * tool, seconds, "esc to interrupt"; idle, the model and message count). Colours are the RGB values in that code. A real monospace,
 * since this is a terminal. Liberties for a tile this small: the banner stays
 * pinned as a header instead of scrolling away with the splash, the splash
 * keeps only the lines that fit, the answer appears line by line in the
 * transcript and the status line alone says what is running.
 */

const C = {
  bg: "#0c0c0c",
  fg: "#e6e6e6",
  sky: "#5eb8ff",
  blue: "#3b8cff",
  navy: "#28468c",
  muted: "#7d8593", // the TUI's #6b7280, lifted to pass AA on this background
  gold: "#eab308",
  mint: "#7ee2b3",
}

const MONO =
  'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace'

const VERSION = "v0.37.0-alpha"
const SESSION = "a9e77a25"
const MODEL = "minimax:MiniMax-M3"
const SKILLS = ["web-search", "summarizer", "scheduler-reminders"]
/** The tool each turn calls, by turn: name and JSON args, as the TUI prints them. */
const TOOLS = [
  { name: "file_read", args: '{"path":"notes/standup.md"}' },
  { name: "cron_add", args: '{"schedule":"0 9 * * 5"}' },
]
const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]

type Turn = {
  question: string
  /** First line follows "Assistant:"; "- " lines are bullets. */
  answer: string[]
  /** What the tool returned, as the TUI previews it. */
  preview: string
}

/* The ANSI-Shadow banner, drawn as shapes so it is exact in every browser. */
const BANNER = [
  "██████╗  █████╗ ███╗   ██╗████████╗ █████╗ ██╗ ██████╗██╗      █████╗ ██╗    ██╗",
  "██╔══██╗██╔══██╗████╗  ██║╚══██╔══╝██╔══██╗██║██╔════╝██║     ██╔══██╗██║    ██║",
  "██████╔╝███████║██╔██╗ ██║   ██║   ███████║██║██║     ██║     ███████║██║ █╗ ██║",
  "██╔══██╗██╔══██║██║╚██╗██║   ██║   ██╔══██║██║██║     ██║     ██╔══██║██║███╗██║",
  "██║  ██║██║  ██║██║ ╚████║   ██║   ██║  ██║██║╚██████╗███████╗██║  ██║╚███╔███╔╝",
  "╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝╚═╝ ╚═════╝╚══════╝╚═╝  ╚═╝ ╚══╝╚══╝",
]
const BANNER_COLORS = [C.sky, C.sky, C.blue, C.blue, C.navy, "#6b7280"]
const CELL_W = 6
const CELL_H = 10

function bannerPath(line: string) {
  const t = 0.9
  const c = CELL_W / 2
  const m = CELL_H / 2
  const o = 1.1
  const h = t / 2
  const r: string[] = []
  const rect = (x: number, y: number, w: number, hh: number) =>
    r.push(`M${x} ${y}h${w}v${hh}h${-w}z`)
  const H = (x0: number, y: number, x1: number) => rect(x0, y - h, x1 - x0, t)
  const V = (x: number, y0: number, y1: number) => rect(x - h, y0, t, y1 - y0)
  const chars = [...line]
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const x = i * CELL_W
    if (ch === "█") {
      let j = i
      while (chars[j + 1] === "█") j++
      rect(x, 0, (j - i + 1) * CELL_W, CELL_H)
      i = j
    } else if (ch === "═") {
      H(x, m - o, x + CELL_W)
      H(x, m + o, x + CELL_W)
    } else if (ch === "║") {
      V(x + c - o, 0, CELL_H)
      V(x + c + o, 0, CELL_H)
    } else if (ch === "╗") {
      H(x, m - o, x + c + o + h)
      V(x + c + o, m - o - h, CELL_H)
      H(x, m + o, x + c - o + h)
      V(x + c - o, m + o - h, CELL_H)
    } else if (ch === "╔") {
      H(x + c - o - h, m - o, x + CELL_W)
      V(x + c - o, m - o - h, CELL_H)
      H(x + c + o - h, m + o, x + CELL_W)
      V(x + c + o, m + o - h, CELL_H)
    } else if (ch === "╝") {
      H(x, m + o, x + c + o + h)
      V(x + c + o, 0, m + o + h)
      H(x, m - o, x + c - o + h)
      V(x + c - o, 0, m - o + h)
    } else if (ch === "╚") {
      H(x + c - o - h, m + o, x + CELL_W)
      V(x + c - o, 0, m + o + h)
      H(x + c + o - h, m - o, x + CELL_W)
      V(x + c + o, 0, m - o + h)
    }
  }
  return r.join("")
}
const BANNER_PATHS = BANNER.map(bannerPath)
const BANNER_COLS = [...BANNER[0]].length

function Banner() {
  return (
    <svg
      viewBox={`0 0 ${BANNER_COLS * CELL_W} ${BANNER.length * CELL_H}`}
      className="block w-full"
    >
      {BANNER_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          transform={`translate(0 ${i * CELL_H})`}
          fill={BANNER_COLORS[i]}
        />
      ))}
    </svg>
  )
}

type Phase = "typing" | "thinking" | "running" | "streaming" | "done"
type State = { turn: number; phase: Phase; typed: number; lines: number }
const START: State = { turn: 0, phase: "typing", typed: 0, lines: 0 }
const KEEP = 2

const DONE: State = { ...START, phase: "done", lines: 99 }

export function ClawTerminalScene({
  active = true,
  start = "begin",
  variant = "tile",
}: SceneProps) {
  const t = useTranslations("platform.scenes.claw")
  const turns = t.raw("turns") as Turn[]
  const rootRef = useRef<HTMLDivElement>(null)
  const { reduce, playing } = useScenePlayback(rootRef, active)
  const {
    viewport: viewportRef,
    content: contentRef,
    instant,
  } = useFollowLatest()
  const [state, setState] = useState<State>(start === "done" ? DONE : START)

  // Reduced motion: the first turn, answered.
  const s: State = reduce ? DONE : state
  const at = (turn: number) => turns[turn % turns.length]
  const tool = (turn: number) => TOOLS[turn % TOOLS.length]
  const current = at(s.turn)

  useEffect(() => {
    if (!playing) return
    const step = (ms: number, next: (s: State) => State) => {
      const id = setTimeout(() => setState(next), ms)
      return () => clearTimeout(id)
    }
    const { question: q, answer } = turns[state.turn % turns.length]
    switch (state.phase) {
      case "typing":
        if (state.typed < q.length)
          return step(state.typed === 0 ? 1100 : 30 + Math.random() * 45, (x) => ({
            ...x,
            typed: x.typed + 1,
          }))
        return step(400, (x) => ({ ...x, phase: "thinking" }))
      case "thinking":
        return step(1000, (x) => ({ ...x, phase: "running" }))
      case "running":
        return step(1000, (x) => ({ ...x, phase: "streaming" }))
      case "streaming":
        if (state.lines < answer.length)
          return step(state.lines ? 420 : 250, (x) => ({
            ...x,
            lines: x.lines + 1,
          }))
        return step(350, (x) => ({ ...x, phase: "done" }))
      case "done":
        return step(5000, (x) => {
          if (x.turn >= KEEP) instant.current = true
          return { ...START, turn: x.turn + 1 }
        })
    }
  }, [playing, state, turns, instant])

  const sent = s.phase !== "typing"
  const busy = sent && s.phase !== "done"
  const answered = s.turn + (s.phase === "done" ? 1 : 0)
  const history = Array.from(
    { length: Math.min(KEEP, s.turn) },
    (_, i) => s.turn - Math.min(KEEP, s.turn) + i
  )
  const draft = s.phase === "typing" ? current.question.slice(0, s.typed) : ""

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={t("ariaLabel")}
      className="@container absolute inset-0 select-none"
      style={{ background: C.bg, color: C.fg, fontFamily: MONO }}
    >
      {/* At sm and up the bento runs 4rem past the desk: keep the terminal
          in the part that shows, the rest is just more terminal. */}
      <div
        aria-hidden="true"
        className={cn(
          "@container/term flex h-full flex-col px-[0.9ch] pb-[0.5em] text-[length:var(--scene-fs,10px)] leading-[1.3] @min-[240px]:text-[length:var(--scene-fs,10.5px)]",
          variant === "tile" && "sm:mr-16"
        )}
      >
        {/* The banner stays as the header, so the tile always reads as
            Claw. It never sits behind the tile's name pill (12px in, 32px
            square): beside it when the terminal is wide enough, else under. */}
        {variant === "tile" ? (
          <div className="flex shrink-0 items-center pt-12 pb-[0.5em] @min-[150px]/term:h-14 @min-[150px]/term:py-0 @min-[150px]/term:pl-[42px]">
            <Banner />
          </div>
        ) : (
          <div className="w-[min(100%,34em)] shrink-0 pt-[1em] pb-[0.8em]">
            <Banner />
          </div>
        )}
        <div
          ref={viewportRef}
          className="relative min-h-0 flex-1 overflow-hidden data-[scrolled=true]:[mask-image:linear-gradient(to_bottom,transparent,#000_2.6em)]"
        >
          <div
            ref={contentRef}
            className="break-words whitespace-pre-wrap transition-transform duration-500 ease-out motion-reduce:transition-none"
          >
            {/* Splash */}
            <div>
              <b style={{ color: C.sky }}>Rantaiclaw</b>
              <span style={{ color: C.muted }}>{`  ${VERSION}`}</span>
            </div>
            <div className="mt-[1.3em]">
              <b style={{ color: C.gold }}>{t("skills")}</b>
            </div>
            <div className="pl-[2ch]" style={{ color: C.sky }}>
              {SKILLS.join(", ")}
            </div>
            <div className="mt-[1.3em]" style={{ color: C.muted }}>
              {`  · ${t("session")} ${SESSION}`}
            </div>

            {history.map((turn) => (
              <Exchange key={turn} turn={at(turn)} tool={tool(turn)} lines={99} done />
            ))}
            {sent && (
              <Exchange
                key={s.turn}
                turn={current}
                tool={tool(s.turn)}
                lines={s.lines}
                done={s.phase === "done"}
              />
            )}
          </div>
        </div>

        {/* The inline viewport: composer and status line */}
        <div
          className="relative mt-[1em] rounded-[3px] border px-[1ch] pt-[0.45em] pb-[0.35em]"
          style={{ borderColor: C.sky }}
        >
          <b
            className="absolute -top-[0.7em] left-[1ch] px-[0.5ch] leading-none"
            style={{ color: C.sky, background: C.bg }}
          >
            {t("composer")}
          </b>
          <div className="flex">
            <b className="shrink-0 whitespace-pre" style={{ color: C.sky }}>
              {"▎ "}
            </b>
            {draft ? (
              // One input line: short text sits left, long text shows its end.
              <span className="flex min-w-0 flex-1 justify-end overflow-hidden whitespace-pre">
                <span className="flex-none">
                  {draft}
                  <span
                    className="inline-block w-[1ch] animate-pulse"
                    style={{ background: C.fg }}
                  >
                    {" "}
                  </span>
                </span>
                <span className="flex-1" />
              </span>
            ) : (
              <span className="truncate" style={{ color: C.muted }}>
                {t("placeholder")}
              </span>
            )}
          </div>
        </div>
        <div className="mt-[0.3em] truncate whitespace-pre">
          {busy ? (
            <>
              {" "}
              <Spinner on={playing} color={C.sky} />{" "}
              {s.phase === "running" ? (
                <span style={{ color: C.sky }}>
                  {t("running")} <b>{tool(s.turn).name}</b>…{" "}
                </span>
              ) : (
                <b style={{ color: C.sky }}>
                  {`${s.phase === "streaming" ? t("streaming") : t("thinking")} `}
                </b>
              )}
              <span style={{ color: C.muted }}>
                <Elapsed on={playing} />
                {`  ·  ${t("interrupt")}`}
              </span>
            </>
          ) : (
            <>
              <span style={{ color: C.sky }}>{" $ "}</span>
              <b style={{ color: C.sky }}>{MODEL}</b>
              <span style={{ color: C.muted }}>
                {`  │  ${t("messages", { count: answered * 2 })}`}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Exchange({
  turn,
  tool,
  lines,
  done,
}: Readonly<{
  turn: Turn
  tool: { name: string; args: string }
  /** Answer lines streamed in so far. */
  lines: number
  done: boolean
}>) {
  const t = useTranslations("platform.scenes.claw")
  const [first, ...rest] = turn.answer.slice(0, lines)
  return (
    <>
      <div className="mt-[1.3em]">
        <b style={{ color: C.sky }}>{`${t("you")} `}</b>
        {turn.question}
      </div>
      {first && (
        <>
          <div className="mt-[1.3em]">
            <b style={{ color: C.blue }}>{`${t("assistant")} `}</b>
            {first}
          </div>
          {rest.map((line) => (
            <div key={line} className="pl-[2ch] -indent-[2ch]">
              <span style={{ color: C.muted }}>• </span>
              {line.replace(/^- /, "")}
            </div>
          ))}
          {done && <div className="truncate whitespace-pre">
            {"└─ "}
            <b style={{ color: C.sky }}>{tool.name}</b>
            <span style={{ color: C.muted }}>{`(${tool.args})`}</span>{" "}
            <span style={{ color: C.mint }}>✓ </span>
            <span style={{ color: C.muted }}>{turn.preview}</span>
          </div>}
        </>
      )}
    </>
  )
}

/** The braille spinner, turning only while the scene plays. */
function Spinner({ on, color }: Readonly<{ on: boolean; color?: string }>) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setI((n) => n + 1), 80)
    return () => clearInterval(id)
  }, [on])
  return <b style={{ color: color ?? C.sky }}>{SPINNER[i % SPINNER.length]}</b>
}

/** Seconds since the turn started, as the working indicator counts them. */
function Elapsed({ on }: Readonly<{ on: boolean }>) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setN((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [on])
  return <>{`${n}s`}</>
}
