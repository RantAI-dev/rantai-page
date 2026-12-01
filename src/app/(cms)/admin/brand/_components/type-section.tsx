import { ArrowUpRight } from "lucide-react"

import { TYPOGRAPHY, getBrand } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { CARD, GroupLabel, GuideSection } from "./guide-section"

const SAMPLES: Record<string, string> = {
  Display: "Your data has a home.",
  "Heading 1": "AI systems for real‑world operations.",
  "Heading 2": "Nothing risky happens until you say yes.",
  "Heading 3": "Runs on your own servers",
  Body: "Answers your team from your own documents, then asks before anything risky.",
  Small: "Updated 2 minutes ago · 3 sources",
}

const signed = (n: number) => (n === 0 ? "0" : `−${Math.abs(n)}`)

function ScaleRow({ style }: { style: (typeof TYPOGRAPHY.scale)[number] }) {
  return (
    <li className="grid gap-1 border-t py-3 first:border-t-0 first:pt-0 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center sm:gap-4">
      <p
        className="min-w-0"
        style={{
          // Shrinks large sizes on a phone so a sample never runs off screen.
          fontSize: `min(${style.size}px, ${(style.size * 0.15).toFixed(2)}vw + 0.5rem)`,
          lineHeight: style.lineHeight,
          letterSpacing: `${style.letterSpacing}em`,
          fontWeight: style.weight,
          textWrap: "balance",
        }}
      >
        {SAMPLES[style.name]}
      </p>
      <div className="text-xs text-muted-foreground tabular-nums sm:text-right">
        <span className="font-medium text-foreground">{style.name}</span> · {style.size} px ·{" "}
        {style.weight}
        <span className="block">
          line {style.lineHeight} · tracking {signed(style.letterSpacing)} em
        </span>
      </div>
    </li>
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
    >
      {children}
      <ArrowUpRight data-icon="inline-end" />
    </a>
  )
}

export function TypeSection({ monoClassName }: { monoClassName: string }) {
  const lakehouse = getBrand("lakehouse")
  const { family, licence } = TYPOGRAPHY
  return (
    <GuideSection
      id="type"
      title="Typography"
      description="Geist for everything. Geist Mono only for code and terminals."
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className={cn(CARD, "flex flex-col gap-5 p-4 sm:p-5")}>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <span className="text-7xl leading-none font-medium tracking-[-0.05em]">Aa</span>
            <div className="flex flex-col gap-2">
              <p className="font-medium">{family.sans}</p>
              <ul className="flex flex-wrap gap-1.5">
                {TYPOGRAPHY.weights.map((w) => (
                  <li
                    key={w.weight}
                    className="rounded-full bg-muted px-2.5 py-1 text-xs"
                    style={{ fontWeight: w.weight }}
                    title={w.use}
                  >
                    {w.name} {w.weight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul>
            {TYPOGRAPHY.scale.map((style) => (
              <ScaleRow key={style.name} style={style} />
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <div className={cn(CARD, "flex flex-col gap-3 p-4")}>
            <GroupLabel>{family.mono}</GroupLabel>
            <pre
              className={cn(
                monoClassName,
                "overflow-hidden rounded-[10px] bg-[#0A0A0A] p-3.5 text-[13px] leading-relaxed whitespace-pre-wrap text-[#E5E5E5]"
              )}
            >
              <code>
                <span className="text-[#C9A7FF]">import</span>{" "}
                <span className="text-[#E5E5E5]">{"{ BRANDS }"}</span>{" "}
                <span className="text-[#C9A7FF]">from</span>{" "}
                <span className="text-[#8FD1A8]">&quot;@/lib/brand/tokens&quot;</span>
                {"\n"}
                <span className="text-[#737373]">{"// one source for every app"}</span>
              </code>
            </pre>
          </div>

          <div className={cn(CARD, "flex flex-col gap-3 p-4")}>
            <GroupLabel>Get the font</GroupLabel>
            <div className="flex flex-wrap gap-2">
              <ExternalLink href={licence.googleFonts}>Geist</ExternalLink>
              <ExternalLink href={licence.googleFontsMono}>Geist Mono</ExternalLink>
              <ExternalLink href={licence.download}>vercel.com/font</ExternalLink>
            </div>
            <p className="text-xs text-muted-foreground">Free · {licence.name}</p>
            <ol className="flex flex-col gap-2 text-sm">
              {[
                <>Canva: search &ldquo;Geist&rdquo; in the font menu.</>,
                <>Not listed? Brand Kit → Fonts → Upload the .ttf files (Pro or Teams).</>,
                <>Headings Geist Medium, body Geist Regular.</>,
              ].map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium tabular-nums">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{step}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              No Geist? Use <span className="font-medium text-foreground">{family.sansFallback}</span>,
              and <span className="font-medium text-foreground">{family.monoFallback}</span> for code.
              The {lakehouse.name} landing keeps Inter Tight for headings.
            </p>
          </div>
        </div>
      </div>
    </GuideSection>
  )
}
