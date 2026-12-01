"use client"

import { ArrowUpRight } from "lucide-react"
import type { CSSProperties } from "react"

import { POST_TYPE, TYPOGRAPHY, getBrand, socialSizes } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { CodeBlock, H2, Lead, Preview, RuleCard, RuleGrid, SpecTable, Value, useBrandT, useGuideBrand } from "./doc"
import { geistMono } from "./fonts"

const signed = (n: number) => (n === 0 ? "0" : `−${Math.abs(n)}`)

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        buttonVariants({ variant: "outline" }),
        "transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
    >
      {children}
      <ArrowUpRight data-icon="inline-end" />
    </a>
  )
}

function ScalePreview() {
  const t = useBrandT()
  return (
    <ul className="w-full">
      {TYPOGRAPHY.scale.map((style) => (
        <li
          key={style.name}
          className="grid gap-1 border-t border-foreground/10 py-3 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-center sm:gap-4"
        >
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
            {t(`type.scale.${style.name}`)}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums sm:text-right">
            <span className="font-medium text-foreground">{style.name}</span> · {style.size} px · {style.weight}
          </p>
        </li>
      ))}
    </ul>
  )
}

const scaleCss = TYPOGRAPHY.scale
  .map(
    (s) =>
      `.${s.name.toLowerCase().replace(/\s+/g, "-")} {\n  font: ${s.weight} ${s.size}px/${s.lineHeight} "Geist", sans-serif;\n  letter-spacing: ${s.letterSpacing}em;\n}`
  )
  .join("\n")

/** A post outline to scale with its headline, body and small text at the
 * real sizes for that format. */
function PostType({ width, height }: { width: number; height: number }) {
  const brand = useGuideBrand()
  const ty = POST_TYPE[`${width}x${height}`]
  const u = (px: number) => `${((px / width) * 100).toFixed(3)}cqw`
  const pad = u(width > height ? 56 : 72)
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <div
        className="relative w-full overflow-hidden rounded-lg text-white ring-1 ring-foreground/10 transition-colors duration-200"
        style={{ aspectRatio: `${width} / ${height}`, containerType: "inline-size", background: brand.accent } as CSSProperties}
      >
        <div className="absolute flex flex-col" style={{ inset: pad, gap: u(ty.body * 0.6) }}>
          <p style={{ fontSize: u(ty.headline), lineHeight: 1.02, letterSpacing: "-0.045em", fontWeight: 500, textWrap: "balance" }}>
            {brand.sampleHeadline}
          </p>
          <p style={{ fontSize: u(ty.body), lineHeight: 1.32, color: "rgb(255 255 255 / .78)" }}>{brand.tagline}</p>
          <p className="mt-auto" style={{ fontSize: u(ty.small), color: "rgb(255 255 255 / .66)" }}>
            {new URL(brand.site).host}
          </p>
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground tabular-nums">
        {width} × {height} · {ty.headline} / {ty.body} / {ty.small} px
      </figcaption>
    </figure>
  )
}

export function TypeDoc() {
  const t = useBrandT()
  const { family, licence } = TYPOGRAPHY
  const sizes = socialSizes()
  const tall = sizes.filter((s) => s.width <= s.height)
  const wide = sizes.filter((s) => s.width > s.height)
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("type.font.line")}</Lead>
      <RuleGrid cols={2}>
        <RuleCard title={family.sans} line={t("type.font.sansLine")}>
          <span className="text-7xl leading-none font-medium tracking-[-0.05em]">Aa</span>
        </RuleCard>
        <RuleCard title={family.mono} line={t("type.font.monoLine")} stageClassName="bg-[#0A0A0A]">
          <code className={cn(geistMono.className, "text-sm text-[#E5E5E5]")}>
            <span className="text-[#737373]">$ </span>rantaiclaw <span className="text-[#F0A47F]">chat</span>
          </code>
        </RuleCard>
      </RuleGrid>
      <ol className="mt-4 flex flex-col gap-2 text-sm">
        {[t("type.font.step1"), t("type.font.step2"), t("type.font.step3")].map((step, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium tabular-nums">
              {i + 1}
            </span>
            <span className="min-w-0">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ExternalLink href={licence.googleFonts}>Geist</ExternalLink>
        <ExternalLink href={licence.googleFontsMono}>Geist Mono</ExternalLink>
        <span className="text-xs text-muted-foreground">{t("type.font.free", { licence: licence.name })}</span>
      </div>
      <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        {t("type.font.fallback", {
          sans: family.sansFallback,
          mono: family.monoFallback,
          lakehouse: getBrand("lakehouse").name,
        })}
      </p>

      <H2 id="scale">{t("type.h.scale")}</H2>
      <Lead>{t("type.scale.line")}</Lead>
      <Preview
        stageClassName="items-stretch bg-background"
        tabs={[
          { id: "preview", label: t("common.tabs.preview"), content: <ScalePreview /> },
          {
            id: "code",
            label: t("common.tabs.code"),
            content: (
              <CodeBlock
                mono={geistMono.className}
                code={`/* CSS */\n${scaleCss}\n\n// TypeScript\nimport { TYPOGRAPHY } from "@/lib/brand/tokens"\nTYPOGRAPHY.scale // name, size, lineHeight, letterSpacing, weight`}
              />
            ),
          },
        ]}
      />
      <SpecTable
        rowKey={(s) => s.name}
        rows={[...TYPOGRAPHY.scale]}
        columns={[
          { key: "style", label: t("type.table.style"), render: (s) => s.name },
          { key: "size", label: t("type.table.size"), render: (s) => <Value>{s.size} px</Value> },
          { key: "weight", label: t("type.table.weight"), render: (s) => <Value>{s.weight}</Value> },
          {
            key: "line",
            label: t("type.table.line"),
            wide: true,
            render: (s) => `${s.lineHeight} · ${signed(s.letterSpacing)} em`,
          },
          { key: "use", label: t("type.table.use"), wide: true, render: (s) => t(`type.scale.uses.${s.name}`) },
        ]}
      />

      <H2 id="post-sizes">{t("type.h.posts")}</H2>
      <Lead>{t("type.posts.description")}</Lead>
      <div className="mt-4 flex flex-col gap-4">
        <div className="grid grid-cols-3 items-end gap-3">
          {tall.map((s) => (
            <PostType key={`${s.width}x${s.height}`} width={s.width} height={s.height} />
          ))}
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          {wide.map((s) => (
            <PostType key={`${s.width}x${s.height}`} width={s.width} height={s.height} />
          ))}
        </div>
      </div>
      <SpecTable
        rowKey={(s) => `${s.width}x${s.height}`}
        rows={sizes}
        columns={[
          {
            key: "format",
            label: t("type.table.format"),
            render: (s) => (
              <span>
                <span className="tabular-nums">
                  {s.width} × {s.height}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {s.formats.map((f) => `${f.platform} ${f.name}`).join(" · ")}
                </span>
              </span>
            ),
          },
          { key: "h", label: t("type.posts.headline"), align: "right", render: (s) => `${POST_TYPE[`${s.width}x${s.height}`].headline} px` },
          { key: "b", label: t("type.posts.body"), align: "right", render: (s) => `${POST_TYPE[`${s.width}x${s.height}`].body} px` },
          { key: "s", label: t("type.posts.small"), align: "right", wide: true, render: (s) => `${POST_TYPE[`${s.width}x${s.height}`].small} px` },
        ]}
      />

      <H2 id="do-dont">{t("common.h.dosDonts")}</H2>
      <RuleGrid cols={2}>
        <RuleCard ok title={t("type.rules.weights.good")} stageClassName="bg-white text-[#0A0A0A]">
          <div className="max-w-[14rem]">
            <p className="text-xl leading-tight font-medium tracking-[-0.04em]">{t("type.posts.sampleHeadline")}</p>
            <p className="mt-1 text-xs text-[#525252]">{t("type.posts.sampleBody")}</p>
          </div>
        </RuleCard>
        <RuleCard ok={false} title={t("type.rules.weights.bad")} stageClassName="bg-white text-[#0A0A0A]">
          <div className="max-w-[14rem]">
            <p className="text-xl leading-tight font-black uppercase italic">{t("type.posts.sampleHeadline")}</p>
          </div>
        </RuleCard>
        <RuleCard ok title={t("type.rules.mono.good")} stageClassName="bg-[#0A0A0A]">
          <code className={cn(geistMono.className, "text-sm text-[#E5E5E5]")}>
            <span className="text-[#737373]">$ </span>rantaiclaw <span className="text-[#F0A47F]">daemon</span>
          </code>
        </RuleCard>
        <RuleCard ok={false} title={t("type.rules.mono.bad")} stageClassName="bg-white text-[#0A0A0A]">
          <p className={cn(geistMono.className, "max-w-[14rem] text-lg leading-tight")}>{t("type.posts.sampleHeadline")}</p>
        </RuleCard>
        <RuleCard ok title={t("type.rules.lines.good")} stageClassName="bg-white text-[#0A0A0A]">
          <p className="max-w-[13rem] text-xl leading-tight font-medium tracking-[-0.04em]">{t("type.posts.sampleHeadline")}</p>
        </RuleCard>
        <RuleCard ok={false} title={t("type.rules.lines.bad")} stageClassName="bg-white text-[#0A0A0A]">
          <p className="max-w-[16rem] text-base leading-tight font-medium tracking-[-0.03em]">{t("type.rules.longHeadline")}</p>
        </RuleCard>
      </RuleGrid>
    </>
  )
}
