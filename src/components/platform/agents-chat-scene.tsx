"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { useTranslations } from "next-intl"
import { Bot, FileText, SendHorizontal } from "lucide-react"

import { cn } from "@/lib/utils"
import { poppins } from "./scene-fonts"
import { useFollowLatest, useScenePlayback, type SceneProps } from "./use-scene"

/**
 * RantAI Agents' chat, rebuilt in code from the app's own source
 * (RantAI-dev/RantAI-Agents, src/features/conversations/components/chat):
 * Poppins, the dark theme tokens from globals.css, the user bubble in a
 * primary tint, the violet avatar with the assistant's name, the
 * TypingIndicator ("Thinking..."), the streamed markdown with `[n]`
 * citation chips, the "Sources" cards (number badge, file, page) and the
 * relative timestamp. Sizes are the app's, in em, so the whole chat scales
 * with the tile. The conversation keeps going: a question is typed into the
 * composer, sent, answered from a document, and the next one pushes it up.
 */


// The app's dark tokens
const C = {
  bg: "#0b0e10",
  fg: "#f1f3f3",
  card: "#12161a",
  muted: "#1c2226",
  mutedFg: "#93a1a6",
  primary: "#00a6f4",
  primaryFg: "#04141f",
  border: "#262d33",
}

type Exchange = {
  question: string
  /** Markdown-ish blocks: "# " heading, "- " numbered item, else a paragraph. */
  answer: string[]
  source: { title: string; meta: string }
}

type Piece = { kind: "text" | "bold" | "cite"; text: string }
type Block = { kind: "heading" | "item" | "p"; pieces: Piece[] }

/** One block's pieces, words split so the answer can stream word by word. */
function parseBlock(raw: string): Block {
  const kind = raw.startsWith("# ")
    ? "heading"
    : raw.startsWith("- ")
      ? "item"
      : "p"
  const body = kind === "p" ? raw : raw.slice(2)
  const pieces: Piece[] = []
  for (const part of body.split(/(\*\*[^*]+\*\*|\[\d+\])/).filter(Boolean)) {
    if (part.startsWith("**"))
      for (const w of part.slice(2, -2).split(/(?<= )/))
        pieces.push({ kind: "bold", text: w })
    else if (/^\[\d+\]$/.test(part))
      pieces.push({ kind: "cite", text: part.slice(1, -1) })
    else
      for (const w of part.split(/(?<= )/)) pieces.push({ kind: "text", text: w })
  }
  return { kind, pieces }
}

type Phase = "typing" | "thinking" | "streaming" | "done"
type State = {
  /** Exchanges answered so far; this one is `turn`. */
  turn: number
  phase: Phase
  typed: number
  words: number
}
const START: State = { turn: 0, phase: "typing", typed: 0, words: 0 }
/** Earlier exchanges kept above the current one; older ones are long gone. */
const KEEP = 2

const DONE: State = { ...START, phase: "done", words: 1e3 }

export function AgentsChatScene({ active = true, start = "begin" }: SceneProps) {
  const t = useTranslations("platform.scenes.agents")
  const exchanges = t.raw("exchanges") as Exchange[]
  const rootRef = useRef<HTMLDivElement>(null)
  const { reduce, playing } = useScenePlayback(rootRef, active)
  const {
    viewport: viewportRef,
    content: contentRef,
    instant,
  } = useFollowLatest()
  const [state, setState] = useState<State>(start === "done" ? DONE : START)

  // Reduced motion: the first answer, finished.
  const s: State = reduce ? DONE : state
  const ex = (turn: number) => exchanges[turn % exchanges.length]
  const current = ex(s.turn)
  const blocks = current.answer.map(parseBlock)
  const total = blocks.reduce((n, b) => n + b.pieces.length, 0)

  useEffect(() => {
    if (!playing) return
    const step = (ms: number, next: (s: State) => State) => {
      const id = setTimeout(() => setState(next), ms)
      return () => clearTimeout(id)
    }
    const q = exchanges[state.turn % exchanges.length].question
    switch (state.phase) {
      case "typing":
        if (state.typed < q.length)
          return step(state.typed === 0 ? 900 : 26 + Math.random() * 40, (x) => ({
            ...x,
            typed: x.typed + 1,
          }))
        return step(450, (x) => ({ ...x, phase: "thinking" }))
      case "thinking":
        return step(1300, (x) => ({ ...x, phase: "streaming" }))
      case "streaming":
        if (state.words < total)
          return step(60, (x) => ({ ...x, words: x.words + 1 }))
        return step(250, (x) => ({ ...x, phase: "done" }))
      case "done":
        return step(4800, (x) => {
          // Exchanges that drop out are far above the fold: no glide.
          if (x.turn >= KEEP) instant.current = true
          return { ...START, turn: x.turn + 1 }
        })
    }
  }, [playing, state, total, exchanges, instant])

  const sent = s.phase !== "typing"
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
      className={cn(
        poppins.className,
        "@container absolute inset-0 select-none"
      )}
      style={{ background: C.bg, color: C.fg }}
    >
      <div
        aria-hidden="true"
        className="flex h-full flex-col text-[length:var(--scene-fs,clamp(10px,3.4cqw,12.5px))] leading-normal"
      >
        <div
          ref={viewportRef}
          className="relative min-h-0 flex-1 overflow-hidden data-[scrolled=true]:[mask-image:linear-gradient(to_bottom,transparent,#000_2.5em)]"
        >
          {/* The empty state, until the first question is sent */}
          <motion.div
            initial={false}
            animate={{ opacity: s.turn === 0 && !sent ? 1 : 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-0 top-[18%] flex flex-col items-center px-[1.2em] text-center"
          >
            <span className="grid size-[3.4em] place-items-center rounded-[1.15em] border border-violet-500/20 bg-violet-500/10">
              <Bot className="size-[1.5em] text-violet-300" />
            </span>
            <span className="mt-[0.9em] text-[1.15em] leading-tight font-semibold">
              {t("assistant")}
            </span>
            <span
              className="mt-[0.4em] max-w-[22em] text-[0.86em] leading-snug"
              style={{ color: C.mutedFg }}
            >
              {t("intro")}
            </span>
          </motion.div>

          <div
            ref={contentRef}
            className="flex flex-col gap-[1.15em] px-[0.9em] pt-[0.9em] pb-[0.8em] transition-transform duration-500 ease-out motion-reduce:transition-none"
          >
            {history.map((turn) => (
              <Turn
                key={turn}
                exchange={ex(turn)}
                phase="done"
                words={1e3}
              />
            ))}
            {sent && (
              <Turn
                key={s.turn}
                exchange={current}
                phase={s.phase}
                words={s.words}
                animate={!reduce}
              />
            )}
          </div>
        </div>

        {/* Composer */}
        <div
          className="mx-[0.7em] mb-[0.7em] flex items-end gap-[0.5em] rounded-[1.15em] border py-[0.4em] pr-[0.4em] pl-[1em]"
          style={{
            borderColor: `${C.border}99`,
            background: `${C.muted}4d`,
          }}
        >
          <span className="min-w-0 flex-1 self-center py-[0.25em] break-words whitespace-pre-wrap">
            {draft ? (
              <>
                {draft}
                <span
                  className="ml-px inline-block h-[1.1em] w-px translate-y-[0.2em] animate-pulse"
                  style={{ background: C.fg }}
                />
              </>
            ) : (
              <span
                className="line-clamp-1"
                style={{ color: C.mutedFg }}
              >
                {t("placeholder")}
              </span>
            )}
          </span>
          <span
            className="grid size-[2.1em] shrink-0 place-items-center rounded-full transition-colors duration-200"
            style={
              draft
                ? { background: C.fg, color: C.bg }
                : { background: C.muted, color: C.mutedFg }
            }
          >
            <SendHorizontal className="size-[1em]" />
          </span>
        </div>
      </div>
    </div>
  )
}

function Turn({
  exchange,
  phase,
  words,
  animate = false,
}: Readonly<{
  exchange: Exchange
  phase: Phase
  words: number
  animate?: boolean
}>) {
  const t = useTranslations("platform.scenes.agents")
  const blocks = exchange.answer.map(parseBlock)
  const rise = animate
    ? {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.25, ease: "easeOut" as const },
      }
    : { initial: false as const }

  // Stream: show the first `words` pieces, block by block.
  const shown: Block[] = []
  for (let i = 0, left = words; i < blocks.length && left > 0; i++) {
    shown.push({ ...blocks[i], pieces: blocks[i].pieces.slice(0, left) })
    left -= blocks[i].pieces.length
  }
  const items = shown.filter((b) => b.kind === "item")
  const done = phase === "done"

  return (
    <>
      {/* User */}
      <motion.div {...rise} className="flex flex-col items-end">
        <div
          className="ml-[3em] rounded-[1.15em] border px-[1.1em] py-[0.65em]"
          style={{
            borderColor: `${C.primary}1a`,
            background: `${C.primary}1a`,
          }}
        >
          {exchange.question}
        </div>
        <Stamp>{t("justNow")}</Stamp>
      </motion.div>

      {/* Assistant */}
      {phase !== "typing" && (
        <motion.div
          {...rise}
          transition={{ duration: 0.25, ease: "easeOut", delay: 0.15 }}
          className="flex gap-[0.8em]"
        >
          <span className="grid size-[2.3em] shrink-0 place-items-center rounded-full bg-linear-to-br from-violet-500 to-purple-600 text-white shadow-sm">
            <Bot className="size-[1.05em]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-[0.25em] pt-[0.25em] font-semibold">
              {t("assistant")}
            </div>
            {phase === "thinking" ? (
              <Thinking label={t("thinking")} />
            ) : (
              <div>
                {renderBlocks(shown, items)}
                {done && (
                  <motion.div {...rise}>
                    <div
                      className="mt-[0.85em] border-t pt-[0.85em]"
                      style={{ borderColor: `${C.border}4d` }}
                    >
                      <span
                        className="text-[length:max(0.78em,8px)] font-medium tracking-wide uppercase"
                        style={{ color: C.mutedFg }}
                      >
                        {t("sources")}
                      </span>
                      <div
                        className="mt-[0.6em] flex w-[16.4em] max-w-full items-start gap-[0.7em] rounded-[0.85em] border p-[0.7em]"
                        style={{
                          borderColor: `${C.border}80`,
                          background: C.card,
                        }}
                      >
                        <span
                          className="mt-[0.1em] grid h-[1.45em] min-w-[1.45em] shrink-0 place-items-center rounded-full px-[0.3em] text-[0.72em] leading-none font-semibold"
                          style={{ background: C.primary, color: C.primaryFg }}
                        >
                          1
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-[0.4em]">
                            <FileText
                              className="size-[1em] shrink-0"
                              style={{ color: C.mutedFg }}
                            />
                            <span className="truncate text-[length:max(0.8em,8.5px)] leading-tight font-medium">
                              {exchange.source.title}
                            </span>
                          </span>
                          <span
                            className="mt-[0.3em] block truncate text-[length:max(0.72em,8px)] leading-tight"
                            style={{ color: C.mutedFg }}
                          >
                            {exchange.source.meta}
                          </span>
                        </span>
                      </div>
                    </div>
                    <Stamp start>{t("justNow")}</Stamp>
                  </motion.div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </>
  )
}

function renderBlocks(shown: Block[], items: Block[]) {
  const out: ReactNode[] = []
  let list: ReactNode[] = []
  const flush = (key: number) => {
    if (!list.length) return
    out.push(
      <ol
        key={`ol${key}`}
        className="my-[0.5em] list-decimal pl-[1.7em] first:mt-0 last:mb-0 marker:text-[#93a1a6]"
      >
        {list}
      </ol>
    )
    list = []
  }
  shown.forEach((b, i) => {
    const text = b.pieces.map((p, j) =>
      p.kind === "bold" ? (
        <strong key={j} className="font-semibold">
          {p.text}
        </strong>
      ) : p.kind === "cite" ? (
        <span
          key={j}
          className="mx-px inline-flex h-[1.25em] min-w-[1.25em] items-center justify-center rounded-full px-[0.3em] align-super text-[0.7em] leading-none font-semibold"
          style={{ background: `${C.primary}26`, color: C.primary }}
        >
          {p.text}
        </span>
      ) : (
        p.text
      )
    )
    if (b.kind === "item") {
      list.push(
        <li key={items.indexOf(b)} className="my-[0.125em] pl-[0.25em]">
          {text}
        </li>
      )
      return
    }
    flush(i)
    out.push(
      b.kind === "heading" ? (
        <h3
          key={i}
          className="mt-[1em] mb-[0.4em] text-[1.05em] leading-[1.3] font-semibold first:mt-0"
        >
          {text}
        </h3>
      ) : (
        <p
          key={i}
          className="my-[0.5em] leading-[1.625] first:mt-0 last:mb-0"
        >
          {text}
        </p>
      )
    )
  })
  flush(shown.length)
  return <div className="leading-[1.625]">{out}</div>
}

/** The app's TypingIndicator: three soft dots and "Thinking...". */
function Thinking({ label }: Readonly<{ label: string }>) {
  return (
    // One body line tall, so the answer replacing it does not jolt the chat
    <div className="flex h-[1.625em] items-center gap-[0.7em]">
      <span className="flex items-center gap-[0.3em]">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-[0.45em] rounded-full"
            style={{ background: `${C.fg}4d` }}
            animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.8, 0.3] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.15,
              ease: "easeInOut",
            }}
          />
        ))}
      </span>
      <span className="text-[0.86em]" style={{ color: C.mutedFg }}>
        {label}
      </span>
    </div>
  )
}

function Stamp({
  children,
  start = false,
}: Readonly<{ children: ReactNode; start?: boolean }>) {
  return (
    <span
      className={cn(
        "mt-[0.5em] block text-[length:max(0.72em,8px)]",
        start ? "text-left" : "text-right"
      )}
      style={{ color: C.mutedFg }}
    >
      {children}
    </span>
  )
}
