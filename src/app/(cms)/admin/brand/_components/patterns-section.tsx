import {
  PATTERNS,
  PATTERN_SIZE,
  patternFiles,
  patternPosterSvg,
  type BrandPattern,
  type PatternVariant,
} from "@/lib/brand/patterns"
import { contrastRatio, getBrand } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { CARD, GuideSection } from "./guide-section"

/** Text drawn on a swatch: the darkest neutral on light, white on dark. */
function textOn(pattern: BrandPattern, v: PatternVariant) {
  const brand = getBrand(pattern.brand)
  const dark = brand.neutrals[7]
  return contrastRatio(dark, v.background) >= contrastRatio("#FFFFFF", v.background) ? dark : "#FFFFFF"
}

/** Where each swatch's crop starts, as a share of the 2048 background, so
 * a pattern's one-off feature is in view. */
const CROP_TOP: Record<string, number> = { "agents-hours": 0.3, "llmops-plot": 0.5 }

function Swatch({ pattern, variant }: { pattern: BrandPattern; variant: PatternVariant }) {
  const brand = getBrand(pattern.brand)
  // The 2048 px background at about the scale it has in a post.
  const side = PATTERN_SIZE * 0.3
  const src = `data:image/svg+xml,${encodeURIComponent(patternPosterSvg(pattern, variant.id))}`
  return (
    <div
      className="relative h-44 overflow-hidden sm:h-52"
      style={{ background: variant.background }}
      title={`${pattern.name}, ${variant.label.toLowerCase()}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG, nothing to optimise */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="absolute left-0 max-w-none select-none"
        style={{ width: side, height: side, top: -side * (CROP_TOP[pattern.id] ?? 0) }}
      />
      <p
        className="absolute bottom-3 left-3.5 text-lg leading-tight font-medium tracking-[-0.03em]"
        style={{ color: textOn(pattern, variant) }}
      >
        {brand.name}
      </p>
    </div>
  )
}

function Chip({ href, file, children }: { href: string; file: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      download={file}
      aria-label={`Download ${file}`}
      className={cn(
        buttonVariants({ variant: "outline", size: "xs" }),
        "tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
    >
      {children}
    </a>
  )
}

function PatternRow({ pattern }: { pattern: BrandPattern }) {
  const brand = getBrand(pattern.brand)
  return (
    <li className={cn(CARD, "grid gap-px overflow-hidden bg-border sm:grid-cols-[1fr_1fr_minmax(15rem,1.1fr)]")}>
      <div className="grid grid-cols-2 gap-px sm:contents">
        {pattern.variants.map((v) => (
          <Swatch key={v.id} pattern={pattern} variant={v} />
        ))}
      </div>
      <div className="flex flex-col justify-center gap-2 bg-card p-4">
        <div>
          <p className="font-medium">
            {pattern.name} <span className="font-normal text-muted-foreground">· {brand.name}</span>
          </p>
          <p className="text-xs text-muted-foreground">{pattern.story}</p>
        </div>
        {pattern.variants.map((v) => {
          const files = patternFiles(pattern, v.id)
          const base = `${brand.name} pattern ${pattern.name} ${v.label}`
          return (
            <div key={v.id} className="flex items-center gap-1.5">
              <span className="w-12 shrink-0 truncate text-xs text-muted-foreground">{v.label}</span>
              <Chip href={files.png} file={`${base} ${PATTERN_SIZE}.png`}>
                PNG {PATTERN_SIZE}
              </Chip>
              <Chip href={files.svg} file={`${base} tile.svg`}>
                SVG tile
              </Chip>
            </div>
          )
        })}
      </div>
    </li>
  )
}

export function PatternsSection() {
  return (
    <GuideSection
      id="patterns"
      title="Patterns"
      description="A quiet background for each brand. Put the PNG behind a post in Canva; text goes on top."
    >
      <ul className="flex flex-col gap-3">
        {PATTERNS.map((p) => (
          <PatternRow key={p.id} pattern={p} />
        ))}
      </ul>
    </GuideSection>
  )
}
