import type { CSSProperties, ReactNode } from "react"
import { ArrowRight, BookOpen, Bot, Check, FileText, Headset, Inbox, Database, Users } from "lucide-react"

import {
  PATTERN_SIZE,
  getPattern,
  getVariant,
  lossCurvePoints,
  patternTileSvg,
  svgUrl,
  type PatternVariantId,
} from "@/lib/brand/patterns"
import { CORE_COLORS, getBrand, type Brand, type SocialFormat } from "@/lib/brand/tokens"

import { Logo, LogoTile } from "./brand-mark"

/*
 * The example posts, drawn to scale. Every length is a design pixel of the
 * real post turned into container units (see `units`), so a post is exact at
 * any width, and the asset script can capture it at full size.
 *
 * Claims and wording come from each product's own site (lib/brand/examples.ts
 * names the source). Data inside the mock screens is neutral sample data.
 */

export type Units = (px: number) => string

/** Design px of a post `width` wide → container units. */
export const units =
  (width: number): Units =>
  (px) =>
    `${((px / width) * 100).toFixed(3)}cqw`

/** The brand pattern as a background, scaled the way the 2048 px PNG lands
 * in a post of this size in Canva (cover). */
function patternBackground(
  brand: Brand,
  variant: PatternVariantId,
  f: SocialFormat,
  u: Units,
  background?: string
): CSSProperties {
  const pattern = getPattern(brand.id)
  const v = getVariant(pattern, variant)
  const scale = Math.max(f.width, f.height) / PATTERN_SIZE
  return {
    backgroundColor: background ?? v.background,
    backgroundImage: svgUrl(patternTileSvg(pattern, variant, { transparent: true })),
    backgroundSize: `${u(pattern.tile.width * scale)} ${u(pattern.tile.height * scale)}`,
  }
}

/** A box placed in design px. */
function Box({
  u,
  x,
  y,
  w,
  h,
  className,
  style,
  children,
}: {
  u: Units
  x: number
  y: number
  w?: number
  h?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: u(x),
        top: u(y),
        width: w === undefined ? undefined : u(w),
        height: h === undefined ? undefined : u(h),
        ...style,
      }}
    >
      {children}
    </div>
  )
}

const headline = (u: Units, size: number, color: string): CSSProperties => ({
  fontSize: u(size),
  lineHeight: 1.02,
  letterSpacing: "-0.045em",
  fontWeight: 500,
  color,
  textWrap: "balance",
})

const text = (u: Units, size: number, color: string, weight = 400): CSSProperties => ({
  fontSize: u(size),
  lineHeight: 1.32,
  letterSpacing: "-0.01em",
  fontWeight: weight,
  color,
  textWrap: "pretty",
})

/** Logo and full name. On a dark or coloured background the logo sits in
 * its white tile; on a light one it stands alone. */
function Signature({
  brand,
  u,
  size,
  onDark,
  color,
}: {
  brand: Brand
  u: Units
  size: number
  onDark: boolean
  color: string
}) {
  return (
    <div className="flex items-center" style={{ gap: u(size * (onDark ? 0.24 : 0.2)) }}>
      {onDark ? (
        <LogoTile brand={brand} decorative style={{ width: u(size) }} />
      ) : (
        <Logo brand={brand} decorative style={{ height: u(size * 0.62) }} />
      )}
      <span style={{ ...text(u, size * 0.3, color, 500), letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
        {brand.name}
      </span>
    </div>
  )
}

/** macOS window, about 10 pt corners, traffic lights in the bar. */
function MacWindow({
  u,
  background,
  bar,
  title,
  titleColor,
  children,
  style,
}: {
  u: Units
  background: string
  bar: string
  title?: string
  titleColor?: string
  children: ReactNode
  style?: CSSProperties
}) {
  return (
    <div
      className="flex flex-col overflow-hidden"
      style={{
        background,
        borderRadius: u(20),
        boxShadow: "0 1.2cqw 3.6cqw rgb(0 0 0 / .14), 0 0.1cqw 0.3cqw rgb(0 0 0 / .08)",
        ...style,
      }}
    >
      <div className="relative flex shrink-0 items-center" style={{ height: u(56), background: bar, paddingLeft: u(22), gap: u(14) }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <span key={c} className="rounded-full" style={{ width: u(20), height: u(20), background: c }} />
        ))}
        {title ? (
          <span className="absolute inset-x-0 text-center" style={{ ...text(u, 22, titleColor ?? "#6F6D63", 500) }}>
            {title}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  )
}

/** Chrome window for web apps: tab strip and address bar. */
function ChromeWindow({
  u,
  tab,
  address,
  children,
  style,
}: {
  u: Units
  tab: string
  address: string
  children: ReactNode
  style?: CSSProperties
}) {
  return (
    <div
      className="flex flex-col overflow-hidden"
      style={{
        background: "#FFFFFF",
        borderRadius: u(20),
        boxShadow: "0 1.2cqw 3.6cqw rgb(13 11 24 / .28), 0 0.1cqw 0.3cqw rgb(13 11 24 / .16)",
        ...style,
      }}
    >
      <div className="flex shrink-0 items-end" style={{ height: u(52), background: "#DFE1E5", paddingLeft: u(20), gap: u(12) }}>
        <div className="flex items-center self-center" style={{ gap: u(10), marginRight: u(10) }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <span key={c} className="rounded-full" style={{ width: u(16), height: u(16), background: c }} />
          ))}
        </div>
        <div
          className="flex items-center"
          style={{
            height: u(40),
            padding: `0 ${u(20)}`,
            background: "#FFFFFF",
            borderRadius: `${u(12)} ${u(12)} 0 0`,
            ...text(u, 17, "#3C4043", 500),
            whiteSpace: "nowrap",
          }}
        >
          {tab}
        </div>
      </div>
      <div className="flex shrink-0 items-center" style={{ height: u(52), padding: `0 ${u(16)}` }}>
        <div
          className="flex w-full items-center"
          style={{ height: u(36), borderRadius: u(18), background: "#F1F3F4", padding: `0 ${u(18)}`, ...text(u, 17, "#5F6368") }}
        >
          {address}
        </div>
      </div>
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI Agents · Instagram 4:5                                      */
/* ------------------------------------------------------------------ */

export function AgentsApproval({ f }: { f: SocialFormat }) {
  const brand = getBrand("agents")
  const u = units(f.width)
  const [, , paleGrey, hair, , mid, deep, ink] = brand.neutrals
  // The hour grid repeats every 128 px at 2048, so one hour is this tall here.
  const hour = 128 * (Math.max(f.width, f.height) / PATTERN_SIZE)
  const now = Math.round(hour * 6.25) // a quarter past an hour line
  const cardTop = now - 84
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "light", f, u)}>
      <Box u={u} x={72} y={72} w={936}>
        <p style={headline(u, 88, ink)}>Nothing risky happens until you say yes.</p>
        <p style={{ ...text(u, 32, mid), marginTop: u(24), maxWidth: u(760) }}>
          Open-source AI employees for support, ops and engineering teams.
        </p>
      </Box>

      {/* The "now" line of the work day, behind the request. */}
      <Box u={u} x={0} y={now - 1.5} w={f.width} h={3} style={{ background: CORE_COLORS.navy }} />
      <Box u={u} x={84} y={now - 9} w={18} h={18} className="rounded-full" style={{ background: CORE_COLORS.navy }} />

      <Box
        u={u}
        x={132}
        y={cardTop}
        w={816}
        style={{
          background: "#FFFFFF",
          borderRadius: u(36),
          padding: u(44),
          boxShadow: "0 2.4cqw 6cqw rgb(9 11 12 / .10), 0 0.2cqw 0.6cqw rgb(9 11 12 / .06)",
        }}
      >
        <div className="flex items-center" style={{ gap: u(20) }}>
          <span className="grid shrink-0 place-items-center rounded-full" style={{ width: u(80), height: u(80), background: brand.pale, color: brand.ink }}>
            <Headset style={{ width: u(38), height: u(38) }} strokeWidth={1.8} />
          </span>
          <div>
            <p style={text(u, 30, ink, 600)}>Customer Support Agent</p>
            <p style={{ ...text(u, 24, mid), fontVariantNumeric: "tabular-nums" }}>Support · 09:15</p>
          </div>
        </div>
        <p style={{ ...headline(u, 50, ink), letterSpacing: "-0.03em", marginTop: u(36) }}>Send this reply to a customer?</p>
        <p
          style={{
            ...text(u, 28, deep),
            marginTop: u(24),
            background: paleGrey,
            borderRadius: u(20),
            padding: `${u(24)} ${u(28)}`,
          }}
        >
          Hi, your refund is approved. You&apos;ll see it on your card soon.
        </p>
        <p className="flex items-center" style={{ ...text(u, 24, mid), marginTop: u(22), gap: u(12) }}>
          <BookOpen style={{ width: u(26), height: u(26) }} strokeWidth={1.8} />
          Messages to customers are high risk.
        </p>
        <div className="flex" style={{ gap: u(14), marginTop: u(34) }}>
          <span
            className="grid place-items-center rounded-full"
            style={{ height: u(76), padding: `0 ${u(44)}`, background: CORE_COLORS.navy, ...text(u, 28, "#FFFFFF", 500) }}
          >
            Approve
          </span>
          <span
            className="grid place-items-center rounded-full"
            style={{ height: u(76), padding: `0 ${u(44)}`, boxShadow: `inset 0 0 0 ${u(2)} ${hair}`, ...text(u, 28, ink, 500) }}
          >
            Reject
          </span>
        </div>
      </Box>

      <Box u={u} x={72} y={f.height - 72 - f.logoTile} w={936} h={f.logoTile} className="flex items-center justify-between">
        <Signature brand={brand} u={u} size={f.logoTile} onDark={false} color={ink} />
        <span style={text(u, 26, mid)}>agents.rantai.dev</span>
      </Box>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI Claw · Instagram Story                                      */
/* ------------------------------------------------------------------ */

const INSTALL_UNIX =
  "curl -fsSL https://raw.githubusercontent.com/RantAI-dev/RantAIClaw/main/scripts/bootstrap.sh | bash"

/** Syntax colours for a dark terminal in Claw's warm palette. */
const TERM_DARK = {
  prompt: "#8E8C82",
  command: "#F7F7F4",
  sub: "#F0A47F",
  flag: "#E3C07A",
  string: "#9FCB9F",
  pipe: "#8E8C82",
}
/** The same roles on paper, as on claw.rantai.dev. */
const TERM_LIGHT = {
  prompt: "#6F6D63",
  command: "#0B1026",
  sub: "#8A3C1C",
  flag: "#8A4B0F",
  string: "#166544",
  pipe: "#6F6D63",
}

/** Splits a shell command into words, each with the colour of its role. */
function colorWords(cmd: string, colors: typeof TERM_DARK) {
  let expectCommand = true
  let afterBinary = false
  return cmd.split(" ").map((w) => {
    let color = colors.command
    if (w === "|") {
      color = colors.pipe
      expectCommand = true
    } else if (expectCommand) {
      expectCommand = false
      afterBinary = w === "rantaiclaw"
    } else if (afterBinary && /^[a-z]/.test(w)) {
      color = colors.sub
      afterBinary = false
    } else if (w.startsWith("-")) color = colors.flag
    else if (/^https?:/.test(w) || w.includes("/")) color = colors.string
    return { w, color }
  })
}

/** A shell command, coloured by role. Long words break only after "/". */
function Cmd({ text: cmd, colors }: { text: string; colors: typeof TERM_DARK }) {
  return (
    <>
      {colorWords(cmd, colors).map(({ w, color }, i) => {
        const parts = w.split(/(?<=\/)/)
        return (
          <span key={i}>
            {i > 0 ? " " : null}
            <span style={{ color }}>
              {parts.map((p, j) => (
                <span key={j} className="whitespace-nowrap">
                  {p}
                  {j < parts.length - 1 ? <wbr /> : null}
                </span>
              ))}
            </span>
          </span>
        )
      })}
    </>
  )
}

export function ClawInstall({ f, mono }: { f: SocialFormat; mono: string }) {
  const brand = getBrand("claw")
  const u = units(f.width)
  const [, , , , , mid, , ink] = brand.neutrals
  const s = f.safe
  const width = f.width - s.left - s.right
  const commands = [INSTALL_UNIX, "rantaiclaw chat", "rantaiclaw daemon"]
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "light", f, u)}>
      <Box u={u} x={s.left} y={s.top} w={width}>
        <Signature brand={brand} u={u} size={f.logoTile} onDark={false} color={ink} />
      </Box>
      <Box u={u} x={s.left} y={s.top + f.logoTile + 64} w={width}>
        <p style={headline(u, 118, ink)}>Running in three commands.</p>
        <p style={{ ...text(u, 34, mid), marginTop: u(28) }}>One small Rust binary on your laptop or server.</p>
        <MacWindow u={u} background="#0B1026" bar="#161B34" style={{ marginTop: u(64) }}>
          <ol className={mono} style={{ padding: `${u(40)} ${u(44)} ${u(48)}`, display: "grid", gap: u(34) }}>
            {commands.map((c) => (
              <li
                key={c}
                className="grid"
                style={{ gridTemplateColumns: `${u(44)} minmax(0, 1fr)`, fontSize: u(32), lineHeight: 1.5, fontFamily: "inherit" }}
              >
                <span style={{ color: TERM_DARK.prompt }}>$</span>
                <span className="break-normal">
                  <Cmd text={c} colors={TERM_DARK} />
                </span>
              </li>
            ))}
          </ol>
        </MacWindow>
        <p className="flex items-center" style={{ ...text(u, 30, mid), marginTop: u(32), gap: u(16) }}>
          Install
          <ArrowRight style={{ width: u(26), height: u(26) }} />
          Talk to it
          <ArrowRight style={{ width: u(26), height: u(26) }} />
          Go live
        </p>
      </Box>
      <Box u={u} x={s.left} y={f.height - s.bottom - 84} w={width} h={84} className="flex items-center" style={{ gap: u(24) }}>
        <span
          className="grid h-full place-items-center rounded-full"
          style={{ padding: `0 ${u(44)}`, background: CORE_COLORS.navy, ...text(u, 30, "#FFFFFF", 500) }}
        >
          claw.rantai.dev
        </span>
        <span style={text(u, 26, mid)}>Linux · macOS · Windows</span>
      </Box>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI LLMOps · Instagram 1:1                                      */
/* ------------------------------------------------------------------ */

export function LlmopsAdapters({ f }: { f: SocialFormat }) {
  const brand = getBrand("llmops")
  const u = units(f.width)
  const [, , , hair, , mid, , ink] = brand.neutrals
  const adapters = ["support-faq", "contracts-summary", "invoice-reader"]
  const top = 430
  const rowH = 104
  const gap = 36
  const rows = adapters.map((_, i) => top + i * (rowH + gap) + rowH / 2)
  const baseY = rows[1]
  const baseRight = 452
  const adapterLeft = 572
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "light", f, u)}>
      <Box u={u} x={72} y={72} w={936}>
        <p style={headline(u, 92, ink)}>
          One base model.
          <br />
          Many fine-tunes.
        </p>
        <p style={{ ...text(u, 30, mid), marginTop: u(24) }}>
          Adapters attach to a running vLLM or SGLang, with no redeploy.
        </p>
      </Box>

      <svg
        aria-hidden
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${f.width} ${f.height}`}
        fill="none"
      >
        {rows.map((y) => (
          <path
            key={y}
            d={`M${baseRight} ${baseY} C ${baseRight + 64} ${baseY}, ${adapterLeft - 64} ${y}, ${adapterLeft} ${y}`}
            stroke={brand.accent}
            strokeWidth="3"
          />
        ))}
        {rows.map((y) => (
          <circle key={y} cx={adapterLeft} cy={y} r="7" fill={brand.accent} />
        ))}
        <circle cx={baseRight} cy={baseY} r="7" fill={brand.accent} />
      </svg>

      <Box
        u={u}
        x={72}
        y={baseY - 120}
        w={baseRight - 72}
        h={240}
        className="flex flex-col justify-between"
        style={{ background: "#FFFFFF", borderRadius: u(32), padding: u(36), boxShadow: "0 1.6cqw 4.8cqw rgb(13 11 24 / .08)" }}
      >
        <div>
          <p style={text(u, 24, mid)}>Base model</p>
          <p style={{ ...headline(u, 46, ink), letterSpacing: "-0.03em", marginTop: u(6) }}>Qwen3-4B</p>
        </div>
        <span
          className="self-start rounded-full"
          style={{ padding: `${u(8)} ${u(18)}`, background: brand.pale, ...text(u, 22, brand.ink, 500) }}
        >
          on vLLM
        </span>
      </Box>

      {adapters.map((name, i) => (
        <Box
          key={name}
          u={u}
          x={adapterLeft + 24}
          y={rows[i] - rowH / 2}
          w={f.width - 72 - adapterLeft - 24}
          h={rowH}
          className="flex flex-col justify-center"
          style={{ background: "#FFFFFF", borderRadius: u(24), padding: `0 ${u(30)}`, boxShadow: `inset 0 0 0 ${u(2)} ${hair}` }}
        >
          <p style={text(u, 28, ink, 500)}>{name}</p>
          <p style={text(u, 20, mid)}>LoRA adapter</p>
        </Box>
      ))}

      <Box u={u} x={72} y={f.height - 72 - f.logoTile} w={936} h={f.logoTile} className="flex items-center justify-between">
        <Signature brand={brand} u={u} size={f.logoTile} onDark={false} color={ink} />
        <span style={text(u, 26, mid)}>llmops.rantai.dev</span>
      </Box>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI · LinkedIn post                                             */
/* ------------------------------------------------------------------ */

const FAMILY: { id: "agents" | "claw" | "lakehouse" | "llmops"; line: string }[] = [
  { id: "agents", line: "Open-source AI employees" },
  { id: "claw", line: "Lightweight AI agents" },
  { id: "lakehouse", line: "One lakehouse, dashboards built in" },
  { id: "llmops", line: "LLMOps for open models" },
]

export function RantaiFamily({ f }: { f: SocialFormat }) {
  const brand = getBrand("rantai")
  const u = units(f.width)
  const s = f.safe
  const gridLeft = 688
  const cell = { w: (f.width - s.right - gridLeft - 14) / 2, h: (f.height - s.top - s.bottom - 14) / 2 }
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "dark", f, u)}>
      <Box u={u} x={s.left} y={s.top} w={600}>
        <p style={headline(u, 54, "#FFFFFF")}>AI systems for real&#8209;world operations.</p>
        <p style={{ ...text(u, 23, "rgb(255 255 255 / .66)"), marginTop: u(20), maxWidth: u(470) }}>
          Agents, data platforms, and engineers for enterprise and government.
        </p>
      </Box>
      <Box u={u} x={s.left} y={f.height - s.bottom - f.logoTile} h={f.logoTile} className="flex items-center">
        <Signature brand={brand} u={u} size={f.logoTile} onDark color="#FFFFFF" />
      </Box>
      {FAMILY.map((p, i) => {
        const product = getBrand(p.id)
        return (
          <Box
            key={p.id}
            u={u}
            x={gridLeft + (i % 2) * (cell.w + 14)}
            y={s.top + Math.floor(i / 2) * (cell.h + 14)}
            w={cell.w}
            h={cell.h}
            className="flex flex-col justify-between"
            style={{ background: "#171717", borderRadius: u(24), padding: u(26) }}
          >
            <LogoTile brand={product} decorative style={{ width: u(64) }} />
            <div>
              <p style={{ ...text(u, 22, "#FFFFFF", 500), whiteSpace: "nowrap" }}>{product.name}</p>
              <p style={{ ...text(u, 17, "rgb(255 255 255 / .6)"), marginTop: u(2) }}>{p.line}</p>
            </div>
          </Box>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI LLMOps · YouTube thumbnail                                  */
/* ------------------------------------------------------------------ */

export function LlmopsRun({ f }: { f: SocialFormat }) {
  const brand = getBrand("llmops")
  const u = units(f.width)
  const s = f.safe
  const [, light, , hair, , mid, , ink] = brand.neutrals
  const steps = [
    { label: "Dataset", done: true },
    { label: "Fine-tune", done: true },
    { label: "Evaluate", done: true },
    { label: "Serve", done: false },
  ]
  const chart = { w: 480, h: 250 }
  const d = lossCurvePoints()
    .map(([x, y], i) => `${i ? "L" : "M"}${(x * chart.w).toFixed(1)} ${((1 - y) * chart.h).toFixed(1)}`)
    .join("")
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "dark", f, u)}>
      <Box u={u} x={s.left} y={s.top} h={f.logoTile} className="flex items-center">
        <Signature brand={brand} u={u} size={f.logoTile} onDark color="#FFFFFF" />
      </Box>
      <Box u={u} x={s.left} y={244} w={600}>
        <p style={headline(u, 80, "#FFFFFF")}>
          Your data in.
          <br />
          Your model out.
        </p>
        <p style={{ ...text(u, 26, "rgb(255 255 255 / .78)"), marginTop: u(24), maxWidth: u(470) }}>
          Fine-tune, evaluate and serve open models on your own GPU server.
        </p>
      </Box>
      <Box u={u} x={688} y={s.top} w={f.width - s.right - 688}>
        <ChromeWindow u={u} tab="Fine-tune · RantAI LLMOps" address="llmops.internal/finetune">
          <div style={{ padding: `${u(18)} ${u(26)} ${u(26)}`, background: light }}>
            <ol className="flex items-center" style={{ gap: u(8) }}>
              {steps.map((st) => (
                <li key={st.label} className="flex items-center" style={{ gap: u(10) }}>
                  <span
                    className="flex items-center rounded-full"
                    style={{
                      gap: u(8),
                      height: u(38),
                      padding: `0 ${u(16)} 0 ${u(10)}`,
                      background: st.done ? brand.pale : "#FFFFFF",
                      boxShadow: st.done ? undefined : `inset 0 0 0 ${u(2)} ${hair}`,
                      ...text(u, 17, st.done ? brand.ink : mid, 500),
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span
                      className="grid place-items-center rounded-full"
                      style={{ width: u(20), height: u(20), background: st.done ? brand.accent : hair, color: "#FFFFFF" }}
                    >
                      {st.done ? <Check style={{ width: u(13), height: u(13) }} strokeWidth={3} /> : null}
                    </span>
                    {st.label}
                  </span>
                </li>
              ))}
            </ol>
            <div style={{ marginTop: u(18), background: "#FFFFFF", borderRadius: u(14), padding: u(22) }}>
              <div className="flex items-baseline justify-between">
                <p style={text(u, 19, ink, 600)}>Training loss</p>
                <p style={text(u, 16, mid)}>SFT · LoRA r16 on Qwen3-4B</p>
              </div>
              <svg
                aria-hidden
                viewBox={`-4 -8 ${chart.w + 8} ${chart.h + 16}`}
                style={{ width: "100%", height: u(chart.h), marginTop: u(16), display: "block" }}
                preserveAspectRatio="none"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                  <path key={t} d={`M0 ${t * chart.h}H${chart.w}`} stroke={hair} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                ))}
                <path d={d} fill="none" stroke={brand.accent} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        </ChromeWindow>
      </Box>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI Lakehouse · LinkedIn carousel, three slides                 */
/* ------------------------------------------------------------------ */

type Cell = { v: string; flag?: "spelling" | "twice" | "missing" }

const FLAG_TINT = {
  spelling: "rgb(242 182 109 / .14)",
  twice: "rgb(159 176 196 / .2)",
  missing: "rgb(240 128 112 / .16)",
} as const
const FLAG_TEXT = { spelling: "#F7C98F", twice: "#FFFFFF", missing: "#F6A497" } as const
const FLAG_DOT = { spelling: "#F2B66D", twice: "#9FB0C4", missing: "#F08070" } as const
const FLAG_LABEL = { spelling: "Spelling varies", twice: "Arrived twice", missing: "Missing" } as const

const BRONZE: Cell[][] = [
  [{ v: "#1001" }, { v: "Jakarta" }, { v: "2 Mar" }, { v: "120,000" }],
  [{ v: "#1002" }, { v: "jakarta", flag: "spelling" }, { v: "03/03" }, { v: "85,000" }],
  [{ v: "#1002", flag: "twice" }, { v: "jakarta", flag: "twice" }, { v: "03/03", flag: "twice" }, { v: "85,000", flag: "twice" }],
  [{ v: "#1003" }, { v: "JKT", flag: "spelling" }, { v: "4.3." }, { v: "", flag: "missing" }],
  [{ v: "#1004" }, { v: "Bandung" }, { v: "5-3" }, { v: "64,000" }],
]
const SILVER: Cell[][] = [
  [{ v: "#1001" }, { v: "Jakarta" }, { v: "2 Mar" }, { v: "120,000" }],
  [{ v: "#1002" }, { v: "Jakarta" }, { v: "3 Mar" }, { v: "85,000" }],
  [{ v: "#1003" }, { v: "Jakarta" }, { v: "4 Mar" }, { v: "", flag: "missing" }],
  [{ v: "#1004" }, { v: "Bandung" }, { v: "5 Mar" }, { v: "64,000" }],
]

const DEPTHS = [
  { key: "Bronze", sub: "raw", title: "As it came.", body: "Kept as sent, in open Apache Iceberg tables.", bg: "#0B3F6B", card: "#134C7C" },
  { key: "Silver", sub: "clean", title: "Cleaned and checked.", body: "Pipelines fix it. Quality checks flag the rest.", bg: "#0B1A2D", card: "#14263D" },
  { key: "Gold", sub: "ready", title: "Ready for answers.", body: "Refreshes itself within the lag you set.", bg: "#020514", card: "#0D1426" },
] as const

function DataTable({ u, rows, head }: { u: Units; rows: Cell[][]; head: string[] }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: "0.8fr 1fr 0.8fr 1fr", rowGap: u(6) }}>
      {head.map((h, i) => (
        <span key={h} style={{ ...text(u, 22, "rgb(201 223 240 / .62)"), padding: `0 ${u(14)} ${u(8)}`, textAlign: i === 3 ? "right" : "left" }}>
          {h}
        </span>
      ))}
      {rows.flatMap((row, r) =>
        row.map((c, i) => (
          <span
            key={`${r}-${i}`}
            style={{
              ...text(u, 26, c.flag ? FLAG_TEXT[c.flag] : "#FFFFFF"),
              fontVariantNumeric: "tabular-nums",
              textAlign: i === 3 ? "right" : "left",
              padding: `${u(10)} ${u(14)}`,
              background: c.flag ? FLAG_TINT[c.flag] : undefined,
              borderRadius: u(8),
              minHeight: u(54),
            }}
          >
            {c.v || (c.flag === "missing" ? "empty" : null)}
          </span>
        ))
      )}
    </div>
  )
}

function Chip({ u, children, dot, done }: { u: Units; children: ReactNode; dot?: string; done?: boolean }) {
  return (
    <span
      className="inline-flex items-center rounded-full"
      style={{ gap: u(10), padding: `${u(8)} ${u(18)}`, background: "rgb(255 255 255 / .08)", ...text(u, 22, "#E6F3FC"), whiteSpace: "nowrap" }}
    >
      {dot ? <span className="rounded-full" style={{ width: u(12), height: u(12), background: dot }} /> : null}
      {done ? <Check style={{ width: u(22), height: u(22), color: "#7FD1A8" }} strokeWidth={2.6} /> : null}
      {children}
    </span>
  )
}

export function LakehouseDepth({ f, slide }: { f: SocialFormat; slide: 0 | 1 | 2 }) {
  const brand = getBrand("lakehouse")
  const u = units(f.width)
  const depth = DEPTHS[slide]
  const last = slide === DEPTHS.length - 1
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "dark", f, u, depth.bg)}>
      <Box u={u} x={72} y={72} w={936} className="flex items-center justify-between">
        <span style={text(u, 26, "#C9DFF0", 500)}>Three depths</span>
        <span className="flex" style={{ gap: u(8) }} aria-hidden>
          {DEPTHS.map((d, i) => (
            <span key={d.key} className="rounded-full" style={{ width: u(44), height: u(8), background: i === slide ? "#C9DFF0" : "rgb(201 223 240 / .22)" }} />
          ))}
        </span>
      </Box>
      <Box u={u} x={72} y={176} w={936}>
        <p style={text(u, 28, "#9FB0C4", 500)}>
          {depth.key} · {depth.sub}
        </p>
        <p style={{ ...headline(u, 96, "#FFFFFF"), marginTop: u(14) }}>{depth.title}</p>
        <p style={{ ...text(u, 32, "rgb(230 243 252 / .78)"), marginTop: u(22) }}>{depth.body}</p>
      </Box>

      <Box u={u} x={72} y={520} w={936} style={{ background: depth.card, borderRadius: u(32), padding: u(32) }}>
        {slide === 0 ? (
          <>
            <DataTable u={u} rows={BRONZE} head={["Order", "City", "Date", "Amount"]} />
            <div className="flex flex-wrap" style={{ gap: u(10), marginTop: u(24) }}>
              {(["spelling", "twice", "missing"] as const).map((k) => (
                <Chip key={k} u={u} dot={FLAG_DOT[k]}>
                  {FLAG_LABEL[k]}
                </Chip>
              ))}
            </div>
          </>
        ) : slide === 1 ? (
          <>
            <DataTable u={u} rows={SILVER} head={["Order", "City", "Date", "Amount"]} />
            <div className="flex flex-wrap" style={{ gap: u(10), marginTop: u(24) }}>
              <Chip u={u} done>
                No duplicates
              </Chip>
              <Chip u={u} done>
                City valid
              </Chip>
              <Chip u={u} dot={FLAG_DOT.missing}>
                1 empty amount
              </Chip>
            </div>
          </>
        ) : (
          <GoldCard u={u} />
        )}
      </Box>

      <Box u={u} x={72} y={f.height - 72 - f.logoTile} w={936} h={f.logoTile} className="flex items-center justify-between">
        <Signature brand={brand} u={u} size={f.logoTile} onDark color="#FFFFFF" />
        {last ? (
          <span style={text(u, 26, "#C9DFF0")}>lakehouse.rantai.dev</span>
        ) : (
          <span className="grid place-items-center rounded-full" style={{ width: u(84), height: u(84), background: "rgb(255 255 255 / .1)", color: "#FFFFFF" }}>
            <ArrowRight style={{ width: u(36), height: u(36) }} />
          </span>
        )}
      </Box>
    </div>
  )
}

function GoldCard({ u }: { u: Units }) {
  const cities = [
    { city: "Jakarta", orders: 3, revenue: 205_000 },
    { city: "Bandung", orders: 1, revenue: 64_000 },
  ]
  const max = Math.max(...cities.map((c) => c.revenue))
  const total = cities.reduce((n, c) => n + c.revenue, 0)
  return (
    <div>
      <p style={text(u, 22, "rgb(201 223 240 / .62)")}>Total revenue</p>
      <p style={{ ...headline(u, 76, "#FFFFFF"), fontVariantNumeric: "tabular-nums", marginTop: u(6) }}>{total.toLocaleString("en-US")}</p>
      <ul className="flex flex-col" style={{ gap: u(16), marginTop: u(26) }}>
        {cities.map((c) => (
          <li key={c.city} className="grid items-center" style={{ gridTemplateColumns: `${u(170)} 1fr ${u(140)}`, gap: u(16) }}>
            <span style={text(u, 26, "#FFFFFF")}>{c.city}</span>
            <span className="rounded-full" style={{ height: u(20), width: `${(c.revenue / max) * 100}%`, background: "#5FA8E8" }} />
            <span style={{ ...text(u, 24, "#C9DFF0"), textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
              {c.revenue.toLocaleString("en-US")}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap" style={{ gap: u(10), marginTop: u(28) }}>
        <Chip u={u} done>
          Within target lag
        </Chip>
        <Chip u={u}>Feeds dashboards and the assistant</Chip>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI Claw · X post                                               */
/* ------------------------------------------------------------------ */

export function ClawAlwaysOn({ f, mono }: { f: SocialFormat; mono: string }) {
  const brand = getBrand("claw")
  const u = units(f.width)
  const s = f.safe
  const [page, , card2, , , mid, , ink] = brand.neutrals
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "dark", f, u)}>
      <Box u={u} x={s.left} y={s.top} w={700}>
        <p style={headline(u, 104, "#FFFFFF")}>Your agent doesn&rsquo;t clock out.</p>
        <p style={{ ...text(u, 34, "rgb(255 255 255 / .82)"), marginTop: u(28), maxWidth: u(560) }}>
          One small Rust binary on your laptop or server.
        </p>
      </Box>
      <Box u={u} x={s.left} y={f.height - s.bottom - f.logoTile} h={f.logoTile} className="flex items-center">
        <Signature brand={brand} u={u} size={f.logoTile} onDark color="#FFFFFF" />
      </Box>

      <Box u={u} x={860} y={150} w={f.width - s.right - 860}>
        <MacWindow u={u} background={page} bar="#EFEFEA" title="Agent" titleColor={mid}>
          <ol className="flex flex-col" style={{ padding: u(36), gap: u(24) }}>
            <li className="flex justify-end">
              <p
                style={{
                  ...text(u, 30, "#FFFFFF"),
                  background: CORE_COLORS.navy,
                  borderRadius: `${u(28)} ${u(28)} ${u(8)} ${u(28)}`,
                  padding: `${u(16)} ${u(24)}`,
                }}
              >
                still up?
                <span style={{ ...text(u, 20, "rgb(255 255 255 / .7)"), marginLeft: u(14), fontVariantNumeric: "tabular-nums" }}>23:58</span>
              </p>
            </li>
            <li className="flex items-end" style={{ gap: u(16) }}>
              <span className="grid shrink-0 place-items-center rounded-full" style={{ width: u(60), height: u(60), background: "#EFE8D6", color: "rgb(11 16 38 / .6)" }}>
                <Bot style={{ width: u(30), height: u(30) }} />
              </span>
              <div style={{ background: card2, borderRadius: `${u(28)} ${u(28)} ${u(28)} ${u(8)}`, padding: u(26), minWidth: 0 }}>
                <p style={text(u, 30, ink)}>Always. Set me up and I&rsquo;ll be here in the morning:</p>
                <p
                  className={mono}
                  style={{
                    marginTop: u(18),
                    background: "rgb(247 247 244 / .8)",
                    borderRadius: u(18),
                    padding: `${u(16)} ${u(20)}`,
                    fontSize: u(20),
                    lineHeight: 1.6,
                  }}
                >
                  <Cmd text={INSTALL_UNIX} colors={TERM_LIGHT} />
                </p>
                <p style={{ ...text(u, 20, mid), marginTop: u(12), textAlign: "right", fontVariantNumeric: "tabular-nums" }}>23:58</p>
              </div>
            </li>
          </ol>
        </MacWindow>
      </Box>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* RantAI · Instagram 1:1                                             */
/* ------------------------------------------------------------------ */

export function RantaiFde({ f }: { f: SocialFormat }) {
  const brand = getBrand("rantai")
  const u = units(f.width)
  const [, , pale, hair, , mid, deep, ink] = brand.neutrals
  const box = { x: 72, y: 448, w: 936, h: 400 }
  const sources = [
    { label: "ERP", icon: Database },
    { label: "Docs", icon: FileText },
    { label: "Inbox", icon: Inbox },
  ]
  const srcX = box.x + 40
  const srcW = 200
  const srcH = 72
  const srcGap = 22
  const srcTop = box.y + 108
  const srcMid = (i: number) => srcTop + i * (srcH + srcGap) + srcH / 2
  const agent = { x: 444, w: 260, h: 148 }
  const agentMid = srcMid(1)
  const team = { x: 790, w: 178, h: 72 }
  return (
    <div className="absolute inset-0" style={patternBackground(brand, "light", f, u)}>
      <Box u={u} x={72} y={72} w={936}>
        <p style={text(u, 28, mid, 500)}>Forward Deployed Engineering</p>
        <p style={{ ...headline(u, 104, ink), marginTop: u(16) }}>We build it with you.</p>
        <p style={{ ...text(u, 30, mid), marginTop: u(22) }}>Our engineers work inside your infrastructure.</p>
      </Box>

      <Box
        u={u}
        x={box.x}
        y={box.y}
        w={box.w}
        h={box.h}
        style={{ background: "#FFFFFF", borderRadius: u(32), boxShadow: `inset 0 0 0 ${u(2)} ${hair}` }}
      >
        <p style={{ ...text(u, 22, mid, 500), position: "absolute", left: u(40), top: u(32) }}>Your infrastructure</p>
      </Box>

      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox={`0 0 ${f.width} ${f.height}`} fill="none">
        {sources.map((_, i) => (
          <path
            key={i}
            d={`M${srcX + srcW} ${srcMid(i)} C ${srcX + srcW + 60} ${srcMid(i)}, ${agent.x - 60} ${agentMid}, ${agent.x} ${agentMid}`}
            stroke={deep}
            strokeOpacity=".35"
            strokeWidth="3"
          />
        ))}
        <path d={`M${agent.x + agent.w} ${agentMid}H${team.x}`} stroke={deep} strokeOpacity=".35" strokeWidth="3" />
      </svg>

      {sources.map(({ label, icon: Icon }, i) => (
        <Box
          key={label}
          u={u}
          x={srcX}
          y={srcMid(i) - srcH / 2}
          w={srcW}
          h={srcH}
          className="flex items-center"
          style={{ gap: u(14), padding: `0 ${u(22)}`, background: pale, borderRadius: u(18), ...text(u, 26, ink, 500) }}
        >
          <Icon style={{ width: u(28), height: u(28), color: mid }} strokeWidth={1.8} />
          {label}
        </Box>
      ))}

      <Box
        u={u}
        x={agent.x}
        y={agentMid - agent.h / 2}
        w={agent.w}
        h={agent.h}
        className="flex flex-col justify-center"
        style={{ background: ink, borderRadius: u(24), padding: `0 ${u(28)}`, gap: u(14) }}
      >
        <span className="grid place-items-center rounded-full" style={{ width: u(52), height: u(52), background: "rgb(255 255 255 / .12)", color: "#FFFFFF" }}>
          <Bot style={{ width: u(28), height: u(28) }} strokeWidth={1.8} />
        </span>
        <p style={text(u, 28, "#FFFFFF", 500)}>Invoice agent</p>
      </Box>

      <Box
        u={u}
        x={team.x}
        y={agentMid - team.h / 2}
        w={team.w}
        h={team.h}
        className="flex items-center"
        style={{ gap: u(14), padding: `0 ${u(22)}`, background: pale, borderRadius: u(18), ...text(u, 26, ink, 500) }}
      >
        <Users style={{ width: u(28), height: u(28), color: mid }} strokeWidth={1.8} />
        Finance
      </Box>

      <Box u={u} x={72} y={f.height - 72 - f.logoTile} w={936} h={f.logoTile} className="flex items-center justify-between">
        <Signature brand={brand} u={u} size={f.logoTile} onDark={false} color={ink} />
        <span style={text(u, 26, mid)}>rantai.dev</span>
      </Box>
    </div>
  )
}
