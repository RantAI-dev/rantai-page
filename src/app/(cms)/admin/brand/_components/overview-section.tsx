"use client"

import Link from "next/link"
import { useMessages } from "next-intl"
import { ArrowRight, Check, Clapperboard, Copy, Download } from "lucide-react"
import type { ReactNode } from "react"

import { llmsFull } from "@/lib/brand/docs"
import { examplePostFiles } from "@/lib/brand/examples"
import { getVariant, patternPosterSvg, svgDataUri } from "@/lib/brand/patterns"
import { BRAND_AI_FILES, brandT, type BrandPageId } from "@/lib/brand/pages"
import { examplesFor, patternsFor, videosFor } from "@/lib/brand/selection"
import { RADIUS, STATUS, type Brand } from "@/lib/brand/tokens"
import { BRAND_PAGES } from "@/components/admin/brand-nav"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Logo, LogoTile } from "./brand-mark"
import { H2, Lead, useBrandT, useGuideBrand, useGuideHref } from "./doc"
import { useCopy } from "./use-copy"

/** Each card previews its page for the brand on screen. */
const PREVIEWS: Partial<Record<BrandPageId, (b: Brand) => ReactNode>> = {
  logos: (b) => (
    <div className="flex items-center gap-4">
      <Logo brand={b} decorative className="h-12" />
      <LogoTile brand={b} decorative className="w-12 ring-1 ring-black/10" />
    </div>
  ),
  colors: (b) => (
    <div className="flex h-14 w-full overflow-hidden rounded-lg">
      {[b.accent, b.pale, b.ink, ...b.neutrals.slice(2, 7)].map((hex, i) => (
        <span key={i} className={i === 0 ? "flex-[3]" : "flex-1"} style={{ background: hex }} />
      ))}
    </div>
  ),
  typography: (b) => (
    <span className="text-5xl leading-none font-medium tracking-[-0.05em]" style={{ color: b.id === "rantai" ? undefined : b.accent }}>
      Aa
    </span>
  ),
  patterns: (b) => (
    <div className="grid w-full grid-cols-3 gap-1.5">
      {patternsFor(b.id)
        .slice(0, 3)
        .map((p) => (
          // eslint-disable-next-line @next/next/no-img-element -- an inline SVG
          <img
            key={p.id}
            src={svgDataUri(patternPosterSvg(p, "dark", 512))}
            alt=""
            className="aspect-[4/3] w-full rounded-md"
            style={{ background: getVariant(p, "dark").background }}
          />
        ))}
    </div>
  ),
  social: (b) => {
    const post = examplesFor(b.id)[0]
    return post ? (
      // eslint-disable-next-line @next/next/no-img-element -- a static PNG of an example post
      <img src={examplePostFiles(post)[0]} alt="" className="h-28 rounded-md shadow-[0_8px_20px_-12px_rgb(0_0_0/0.4)]" />
    ) : null
  },
  videos: (b) => {
    const list = videosFor(b.id)
    return list.length ? (
      <div className="flex items-end gap-2">
        {list.map((v) => (
          // eslint-disable-next-line @next/next/no-img-element -- a small poster
          <img
            key={v.id}
            src={v.posterSmall}
            alt=""
            className="rounded-md bg-black"
            style={{ height: v.height > v.width ? 96 : 54, aspectRatio: `${v.width} / ${v.height}` }}
          />
        ))}
      </div>
    ) : (
      <Clapperboard className="size-8 text-muted-foreground/50" aria-hidden />
    )
  },
  voice: (b) => (
    <p className="max-w-[14rem] text-center text-lg leading-tight font-medium tracking-[-0.03em] text-balance">{b.sampleHeadline}</p>
  ),
  shape: () => (
    <div className="flex items-end gap-2">
      <span className="h-10 w-12 bg-muted ring-1 ring-foreground/10" style={{ borderRadius: RADIUS.window }} />
      <span className="h-14 w-14 bg-muted ring-1 ring-foreground/10" style={{ borderRadius: RADIUS.card }} />
      <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ color: STATUS.success.text, background: STATUS.success.background }}>
        OK
      </span>
    </div>
  ),
}

function ForAi() {
  const t = useBrandT()
  const brand = useGuideBrand()
  const href = useGuideHref()
  const api = useCopy()
  const messages = useMessages() as { brand: Parameters<typeof brandT>[0] }
  const copied = api.copied === "full"
  const files = [
    { href: href(BRAND_AI_FILES.llms), name: "llms.txt", line: t("ai.llms") },
    { href: href(BRAND_AI_FILES.llmsFull), name: "llms-full.txt", line: t("ai.llmsFull") },
    { href: href(BRAND_AI_FILES.tokens), name: "tokens.json", line: t("ai.tokens") },
    { href: href(BRAND_AI_FILES.skill), name: "SKILL.md", line: t("ai.skill") },
  ]
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <ul className="flex flex-col">
        {files.map((f) => (
          <li key={f.name} className="flex items-center gap-3 border-b border-foreground/10 py-2.5 last:border-b-0">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{f.name}</p>
              <p className="text-xs text-pretty text-muted-foreground">{f.line}</p>
            </div>
            <a
              href={f.href}
              download={f.name === "SKILL.md" ? "SKILL.md" : `rantai-brand-${f.name}`}
              aria-label={t("common.download", { file: f.name })}
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "transition-[background-color,transform] duration-150 ease-out active:scale-[0.94]")}
            >
              <Download />
            </a>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        onClick={() => api.copy("full", llmsFull(brandT(messages.brand), window.location.origin, brand.id))}
        className="self-start transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      >
        {copied ? <Check className="text-[#0C7D4D]" /> : <Copy />}
        {copied ? t("common.copied") : t("ai.copyAll")}
      </Button>
    </div>
  )
}

export function OverviewDoc() {
  const t = useBrandT()
  const brand = useGuideBrand()
  const href = useGuideHref()
  return (
    <>
      <p className="text-sm text-pretty text-muted-foreground">{t("overview.intro")}</p>
      <H2 id="pages">{t("overview.h.pages")}</H2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {BRAND_PAGES.filter((p) => p.id !== "overview").map((page) => (
          <li key={page.id}>
            <Link
              href={href(page.path)}
              className="group/card flex h-full flex-col overflow-hidden rounded-xl ring-1 ring-foreground/10 outline-none transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgb(0_0_0/0.3)] focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="grid h-36 place-items-center bg-muted/40 px-5">{PREVIEWS[page.id]?.(brand)}</div>
              <div className="flex items-center gap-3 p-4">
                <page.icon className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t(`nav.${page.id}`)}</p>
                  <p className="text-xs text-pretty text-muted-foreground">{t(`overview.cards.${page.id}`)}</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-hover/card:translate-x-0.5" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <H2 id="for-ai">{t("overview.h.ai")}</H2>
      <Lead>{t("ai.summary")}</Lead>
      <ForAi />
    </>
  )
}
