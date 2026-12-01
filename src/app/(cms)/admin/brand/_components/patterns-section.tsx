"use client"

import { Download } from "lucide-react"
import { useMemo, useState } from "react"

import {
  PATTERNS,
  PATTERN_SIZE,
  getPattern,
  getVariant,
  patternFiles,
  patternPosterSvg,
  svgDataUri,
  type BrandPattern,
  type PatternVariantId,
} from "@/lib/brand/patterns"
import { BRANDS, contrastRatio, getBrand, type BrandId } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import { LogoTile } from "./brand-mark"
import { CodeBlock, DownloadChip, H2, Lead, Preview, RuleCard, RuleGrid, SpecTable, Value, useBrandT } from "./doc"
import { geistMono } from "./fonts"

/** Text drawn on a pattern: the brand's darkest grey on light, white on dark. */
function textOn(pattern: BrandPattern, variant: PatternVariantId) {
  const v = getVariant(pattern, variant)
  const dark = getBrand(pattern.brand).neutrals[7]
  return contrastRatio(dark, v.background) >= contrastRatio("#FFFFFF", v.background) ? dark : "#FFFFFF"
}

const CROP_TOP: Record<string, number> = { "agents-hours": 0.22, "llmops-plot": 0.42 }

/** The 2048 px background, shown at about the scale it has in a post.
 * Edge patterns show the whole square, so the fade is visible. */
function PatternArt({ pattern, variant, scale = 0.3 }: { pattern: BrandPattern; variant: PatternVariantId; scale?: number }) {
  const src = useMemo(() => svgDataUri(patternPosterSvg(pattern, variant)), [pattern, variant])
  const v = getVariant(pattern, variant)
  if (pattern.kind === "edge")
    return (
      // eslint-disable-next-line @next/next/no-img-element -- an inline SVG, nothing to optimise
      <img src={src} alt="" draggable={false} className="absolute inset-0 size-full object-cover select-none" style={{ background: v.background }} />
    )
  const side = PATTERN_SIZE * scale
  // Agents and LLMOps draw a one-off line part of the way down: crop so it
  // shows under the headline.
  const top = -side * (CROP_TOP[pattern.id] ?? 0)
  return (
    <span className="absolute inset-0" style={{ background: v.background }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG, nothing to optimise */}
      <img src={src} alt="" draggable={false} className="absolute left-0 max-w-none select-none" style={{ width: side, height: side, top }} />
    </span>
  )
}

function VariantToggle({
  pattern,
  value,
  onChange,
}: {
  pattern: BrandPattern
  value: PatternVariantId
  onChange: (v: PatternVariantId) => void
}) {
  const t = useBrandT()
  return (
    <div role="radiogroup" aria-label={t("patterns.gallery.variant")} className="flex items-center gap-1">
      {pattern.variants.map((v) => (
        <button
          key={v.id}
          type="button"
          role="radio"
          aria-checked={value === v.id}
          aria-label={t(`patterns.rows.variants.${v.label}`)}
          title={t(`patterns.rows.variants.${v.label}`)}
          onClick={() => onChange(v.id)}
          className={cn(
            "grid size-7 place-items-center rounded-full transition-[box-shadow,transform] duration-150 ease-out active:scale-90",
            value === v.id ? "ring-2 ring-foreground/70" : "ring-1 ring-foreground/15 hover:ring-foreground/40"
          )}
        >
          <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: v.background }} />
        </button>
      ))}
    </div>
  )
}

function DownloadMenu({ pattern, variant }: { pattern: BrandPattern; variant: PatternVariantId }) {
  const t = useBrandT()
  const brand = getBrand(pattern.brand)
  const v = getVariant(pattern, variant)
  const files = patternFiles(pattern, variant)
  const base = `${brand.name} pattern ${pattern.name} ${v.label}`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("patterns.gallery.download", { name: t(`patterns.rows.names.${pattern.id}`) })}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "transition-[background-color,opacity,transform] duration-150 ease-out active:scale-[0.94]",
          // Shown on hover or focus with a mouse; always there on touch.
          "opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/pt:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100 data-[state=open]:opacity-100"
        )}
      >
        <Download />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem asChild>
          <a href={files.png} download={`${base} ${PATTERN_SIZE}.png`}>
            PNG {PATTERN_SIZE}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={files.svg} download={`${base} tile.svg`}>
            {t("patterns.rows.svg")}
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Tile({
  pattern,
  variant,
  onVariant,
  onOpen,
}: {
  pattern: BrandPattern
  variant: PatternVariantId
  onVariant: (v: PatternVariantId) => void
  onOpen: () => void
}) {
  const t = useBrandT()
  const brand = getBrand(pattern.brand)
  const name = t(`patterns.rows.names.${pattern.id}`)
  return (
    <li className="group/pt flex min-w-0 flex-col gap-2">
      <button
        type="button"
        onClick={onOpen}
        aria-label={t("patterns.gallery.open", { name })}
        className="relative aspect-[4/3] overflow-hidden rounded-xl text-left ring-1 ring-foreground/10 outline-none transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgb(0_0_0/0.3)] focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-0"
      >
        <PatternArt pattern={pattern} variant={variant} />
        <span
          className="absolute top-3 left-3.5 max-w-[80%] text-base leading-tight font-medium tracking-[-0.03em] text-balance"
          style={{ color: textOn(pattern, variant) }}
        >
          {brand.sampleHeadline}
        </span>
      </button>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {brand.name} · {t(`patterns.kinds.${pattern.kind}`)}
          </p>
        </div>
        <VariantToggle pattern={pattern} value={variant} onChange={onVariant} />
        <DownloadMenu pattern={pattern} variant={variant} />
      </div>
    </li>
  )
}

function BrandFilter({ value, onChange }: { value: BrandId | "all"; onChange: (v: BrandId | "all") => void }) {
  const t = useBrandT()
  const options: (BrandId | "all")[] = ["all", ...BRANDS.map((b) => b.id)]
  return (
    <div role="radiogroup" aria-label={t("patterns.gallery.filter")} className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1 sm:rounded-full">
      {options.map((id) => {
        const active = id === value
        const brand = id === "all" ? null : getBrand(id)
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap outline-none",
              "transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "bg-background text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.12)]" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {brand ? <LogoTile brand={brand} decorative className="w-5 ring-1 ring-foreground/10" /> : null}
            {brand ? brand.name.replace("RantAI ", "") : t("patterns.gallery.all")}
          </button>
        )
      })}
    </div>
  )
}

function codeFor(pattern: BrandPattern, variant: PatternVariantId) {
  const v = getVariant(pattern, variant)
  const files = patternFiles(pattern, variant)
  return `/* CSS: the tile, repeated. ${pattern.tile.width} × ${pattern.tile.height} px at the 2048 scale */
.${pattern.id} {
  background: ${v.background} url("${files.svg}") 0 0 / ${pattern.tile.width / 2}px ${pattern.tile.height / 2}px;
}

// TypeScript: the same pattern, built from tokens
import { getPatternById, patternTileSvg, svgUrl } from "@/lib/brand/patterns"
const p = getPatternById("${pattern.id}")
const background = svgUrl(patternTileSvg(p, "${variant}"))`
}

function Detail({ pattern, variant, onVariant }: { pattern: BrandPattern; variant: PatternVariantId; onVariant: (v: PatternVariantId) => void }) {
  const t = useBrandT()
  const brand = getBrand(pattern.brand)
  return (
    <>
      <Preview
        stageClassName="min-h-0 p-0"
        tabs={[
          {
            id: "preview",
            label: t("common.tabs.preview"),
            content: (
              <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
                <PatternArt pattern={pattern} variant={variant} scale={0.42} />
                <div className="absolute inset-x-5 top-5 flex flex-col gap-1.5 sm:inset-x-7 sm:top-7">
                  <p className="max-w-[18rem] text-2xl leading-[1.04] font-medium tracking-[-0.04em] text-balance" style={{ color: textOn(pattern, variant) }}>
                    {brand.sampleHeadline}
                  </p>
                </div>
                <LogoTile brand={brand} decorative className="absolute bottom-5 left-5 w-10 sm:bottom-7 sm:left-7" />
              </div>
            ),
          },
          {
            id: "code",
            label: t("common.tabs.code"),
            content: <CodeBlock code={codeFor(pattern, variant)} mono={geistMono.className} />,
          },
          {
            id: "files",
            label: t("common.tabs.files"),
            content: (
              <div className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
                {pattern.variants.map((v) => {
                  const files = patternFiles(pattern, v.id)
                  const base = `${brand.name} pattern ${pattern.name} ${v.label}`
                  return (
                    <div key={v.id} className="flex flex-wrap items-center gap-2">
                      <span className="w-16 text-sm text-muted-foreground">{t(`patterns.rows.variants.${v.label}`)}</span>
                      <DownloadChip href={files.png} file={`${base} ${PATTERN_SIZE}.png`} label={`PNG ${PATTERN_SIZE}`} />
                      <DownloadChip href={files.svg} file={`${base} tile.svg`} label={t("patterns.rows.svg")} />
                    </div>
                  )
                })}
              </div>
            ),
          },
        ]}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-pretty text-muted-foreground">{t(`patterns.kindNotes.${pattern.kind}`)}</p>
        <VariantToggle pattern={pattern} value={variant} onChange={onVariant} />
      </div>
    </>
  )
}

function Gallery() {
  const t = useBrandT()
  const [brand, setBrand] = useState<BrandId | "all">("all")
  const [variants, setVariants] = useState<Record<string, PatternVariantId>>({})
  const [open, setOpen] = useState<BrandPattern | null>(null)
  const list = brand === "all" ? PATTERNS : PATTERNS.filter((p) => p.brand === brand)
  const variantOf = (p: BrandPattern) => variants[p.id] ?? "light"
  const setVariant = (p: BrandPattern) => (v: PatternVariantId) => setVariants((s) => ({ ...s, [p.id]: v }))
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <BrandFilter value={brand} onChange={setBrand} />
        <span className="text-xs text-muted-foreground tabular-nums">{t("patterns.gallery.count", { count: list.length })}</span>
      </div>
      <ul className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <Tile key={p.id} pattern={p} variant={variantOf(p)} onVariant={setVariant(p)} onOpen={() => setOpen(p)} />
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open ? (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {t(`patterns.rows.names.${open.id}`)}
                <span className="font-normal text-muted-foreground"> · {getBrand(open.brand).name}</span>
              </DialogTitle>
              <DialogDescription>{t(`patterns.rows.stories.${open.id}`)}</DialogDescription>
            </DialogHeader>
            <Detail pattern={open} variant={variantOf(open)} onVariant={setVariant(open)} />
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  )
}

/** A small post over a pattern, for the how-to and do cards. */
function MiniPost({ patternId }: { patternId: string }) {
  const pattern = PATTERNS.find((p) => p.id === patternId) ?? getPattern("lakehouse")
  const brand = getBrand(pattern.brand)
  return (
    <div className="relative aspect-[4/5] w-32 overflow-hidden rounded-lg shadow-[0_8px_24px_-12px_rgb(0_0_0/0.35)]">
      <PatternArt pattern={pattern} variant="dark" scale={0.14} />
      <p className="absolute top-3 right-3 left-3 text-[13px] leading-[1.05] font-medium tracking-[-0.03em] text-white">
        {brand.sampleHeadline}
      </p>
      <LogoTile brand={brand} decorative className="absolute bottom-3 left-3 w-6" />
    </div>
  )
}

export function PatternsDoc() {
  const t = useBrandT()
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("patterns.how.description")}</Lead>
      <RuleGrid>
        <RuleCard title={t("patterns.how.step1.title")} line={t("patterns.how.step1.line")} stageClassName="p-0">
          <PatternArt pattern={getPattern("lakehouse")} variant="dark" scale={0.2} />
        </RuleCard>
        <RuleCard title={t("patterns.how.step2.title")} line={t("patterns.how.step2.line")} stageClassName="bg-muted/50">
          <div className="relative aspect-[4/5] w-28 overflow-hidden rounded-md ring-1 ring-foreground/10">
            <PatternArt pattern={getPattern("lakehouse")} variant="dark" scale={0.12} />
          </div>
        </RuleCard>
        <RuleCard title={t("patterns.how.step3.title")} line={t("patterns.how.step3.line")} stageClassName="bg-muted/50">
          <MiniPost patternId="lakehouse-depth" />
        </RuleCard>
      </RuleGrid>

      <H2 id="gallery">{t("patterns.h.list")}</H2>
      <Lead>{t("pages.patterns.description")}</Lead>
      <Gallery />

      <H2 id="reference">{t("patterns.h.reference")}</H2>
      <SpecTable
        rowKey={(p) => p.id}
        rows={[...PATTERNS]}
        columns={[
          {
            key: "name",
            label: t("patterns.table.pattern"),
            render: (p) => (
              <span>
                {t(`patterns.rows.names.${p.id}`)}
                <span className="block text-xs text-muted-foreground">{getBrand(p.brand).name}</span>
              </span>
            ),
          },
          { key: "kind", label: t("patterns.table.kind"), render: (p) => t(`patterns.kinds.${p.kind}`) },
          { key: "tile", label: t("patterns.table.tile"), wide: true, render: (p) => <Value>{p.tile.width} × {p.tile.height}</Value> },
          {
            key: "opacity",
            label: t("patterns.table.opacity"),
            align: "right",
            render: (p) => p.variants.map((v) => `${Math.round(v.inkOpacity * 100)}%`).join(" · "),
          },
        ]}
      />

      <H2 id="do-dont">{t("common.h.dosDonts")}</H2>
      <Lead>{t("patterns.donts.description")}</Lead>
      <RuleGrid>
        <RuleCard ok title={t("patterns.donts.good")} line={t("patterns.donts.goodLine")} stageClassName="bg-muted/50">
          <MiniPost patternId="lakehouse-depth" />
        </RuleCard>
        <RuleCard ok={false} title={t("patterns.donts.louder")} line={t("patterns.donts.why.louder")} stageClassName="bg-muted/50">
          <div className="relative aspect-[4/5] w-32 overflow-hidden rounded-lg" style={{ background: "#0B1A2D" }}>
            <span className="absolute inset-0" style={{ backgroundImage: `repeating-linear-gradient(0deg, rgb(201 223 240 / .55) 0 3px, transparent 3px 14px)` }} />
            <p className="absolute top-3 left-3 right-3 text-[13px] leading-[1.05] font-medium tracking-[-0.03em] text-white">{getBrand("lakehouse").sampleHeadline}</p>
          </div>
        </RuleCard>
        <RuleCard ok={false} title={t("patterns.donts.otherBrand")} line={t("patterns.donts.why.otherBrand")} stageClassName="bg-muted/50">
          <div className="relative aspect-[4/5] w-32 overflow-hidden rounded-lg">
            <PatternArt pattern={getPattern("claw")} variant="dark" scale={0.14} />
            <p className="absolute top-3 left-3 right-3 text-[13px] leading-[1.05] font-medium tracking-[-0.03em] text-white">{getBrand("lakehouse").sampleHeadline}</p>
            <LogoTile brand={getBrand("lakehouse")} decorative className="absolute bottom-3 left-3 w-6" />
          </div>
        </RuleCard>
      </RuleGrid>
    </>
  )
}
