"use client"

import { Check, Copy } from "lucide-react"

import {
  BRANDS,
  BUTTON,
  CORE_COLORS,
  NEUTRAL_STEPS,
  contrastGrade,
  contrastRatio,
  type Brand,
  type Hex,
} from "@/lib/brand/tokens"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { LogoTile } from "./brand-mark"
import { CARD, GuideSection } from "./guide-section"
import { useCopy } from "./use-copy"

type CopyApi = ReturnType<typeof useCopy>

const ratio = (a: Hex, b: Hex) => contrastRatio(a, b).toFixed(1)

/** A colour you can click to copy its hex code. */
function Swatch({
  id,
  hex,
  label,
  sample,
  note,
  size = "md",
  api,
}: {
  id: string
  hex: Hex
  label: string
  /** Text colour for an "Aa" sample on the swatch. */
  sample?: Hex
  note?: string
  size?: "lg" | "md"
  api: CopyApi
}) {
  const copied = api.copied === id
  const failed = api.failed === id
  return (
    <button
      type="button"
      onClick={() => api.copy(id, hex)}
      aria-label={`Copy ${label} ${hex}`}
      className={cn(
        "group/sw relative flex min-w-0 flex-col overflow-hidden rounded-lg bg-card text-left ring-1 ring-foreground/10 outline-none",
        "transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] active:translate-y-0 active:scale-[0.98]",
        "focus-visible:ring-3 focus-visible:ring-ring/50"
      )}
    >
      <span
        className={cn(
          "relative flex items-end justify-between gap-2 p-2.5",
          size === "lg" ? "h-24" : "h-14"
        )}
        style={{ background: hex, boxShadow: "inset 0 -1px 0 rgb(0 0 0 / 0.06)" }}
      >
        {sample ? (
          <span className="text-2xl leading-none font-medium tracking-[-0.03em]" style={{ color: sample }}>
            Aa
          </span>
        ) : null}
        {note ? (
          <span
            className="rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium whitespace-nowrap tabular-nums"
            style={{ color: sample, background: "rgb(255 255 255 / 0.16)" }}
          >
            {note}
          </span>
        ) : null}
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center bg-black/55 text-xs font-medium text-white opacity-0 transition-opacity duration-150",
            (copied || failed) && "opacity-100"
          )}
        >
          <span className="flex items-center gap-1">
            {failed ? "Copy failed" : (
              <>
                <Check className="size-3.5" /> Copied
              </>
            )}
          </span>
        </span>
      </span>
      <span
        className={cn(
          "flex min-w-0 flex-col py-2 leading-snug",
          size === "lg" ? "px-2.5 text-xs" : "px-2 text-[11px] sm:text-xs"
        )}
      >
        <span className="truncate font-medium tabular-nums">{hex}</span>
        <span className="truncate text-muted-foreground">{label}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? `${hex} copied` : ""}
      </span>
    </button>
  )
}

function canvaList(brand: Brand) {
  return [...new Set([brand.accent, brand.pale, brand.ink, ...brand.neutrals])]
}

/** Lightest neutral step that still reads as text on the lightest one. */
function firstTextStep(brand: Brand) {
  const index = brand.neutrals.findIndex(
    (hex) => contrastRatio(hex, brand.neutrals[0]) >= 4.5
  )
  return NEUTRAL_STEPS[index]
}

function CanvaButton({ brand, api }: { brand: Brand; api: CopyApi }) {
  const list = canvaList(brand)
  const id = `canva-${brand.id}`
  const copied = api.copied === id
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={() => api.copy(id, list.join("\n"))}
          className="w-[9.5rem] transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
        >
          {copied ? <Check /> : <Copy />}
          {copied ? `${list.length} codes copied` : "Copy for Canva"}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-64">
        All {list.length} hex codes, one per line. Canva → Brand Kit → Colours → add a
        palette named &ldquo;{brand.name}&rdquo;.
      </TooltipContent>
    </Tooltip>
  )
}

function BrandPalette({ brand, api }: { brand: Brand; api: CopyApi }) {
  const white = "#FFFFFF" as Hex
  const whiteOnAccent = contrastRatio(white, brand.accent)
  const inkOnPale = contrastRatio(brand.ink, brand.pale)
  return (
    <li className={cn(CARD, "flex flex-col gap-4 p-4")}>
      <div className="flex flex-wrap items-center gap-3">
        <LogoTile brand={brand} decorative className="w-9 ring-1 ring-foreground/10" />
        <div className="min-w-0 flex-1 basis-40">
          <p className="truncate font-medium">{brand.name}</p>
          <p className="truncate text-xs text-muted-foreground" title={brand.character}>
            {brand.character}
          </p>
        </div>
        <CanvaButton brand={brand} api={api} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
        <div className="grid grid-cols-3 gap-2">
          <Swatch
            id={`${brand.id}-accent`}
            hex={brand.accent}
            label="Accent"
            sample={white}
            note={`${whiteOnAccent.toFixed(1)} ${contrastGrade(whiteOnAccent)}`}
            size="lg"
            api={api}
          />
          <Swatch
            id={`${brand.id}-pale`}
            hex={brand.pale}
            label="Pale"
            sample={brand.ink}
            note={`${inkOnPale.toFixed(1)} ${contrastGrade(inkOnPale)}`}
            size="lg"
            api={api}
          />
          <Swatch
            id={`${brand.id}-ink`}
            hex={brand.ink}
            label="Ink"
            sample={brand.pale}
            size="lg"
            api={api}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2">
            {brand.neutrals.map((hex, i) => (
              <Swatch
                key={NEUTRAL_STEPS[i]}
                id={`${brand.id}-n${i}`}
                hex={hex}
                label={NEUTRAL_STEPS[i]}
                api={api}
              />
            ))}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            Greys · {firstTextStep(brand)} and darker for text (AA) · lighter for lines and fills
          </p>
        </div>
      </div>
    </li>
  )
}

function CorePalette({ api }: { api: CopyApi }) {
  const items: { id: string; hex: Hex; label: string; sample?: Hex; note?: string }[] = [
    {
      id: "core-navy",
      hex: CORE_COLORS.navy,
      label: "Navy · buttons",
      sample: CORE_COLORS.white,
      note: `${ratio(CORE_COLORS.white, CORE_COLORS.navy)} AAA`,
    },
    { id: "core-sky", hex: CORE_COLORS.sky, label: "Sky · logo only" },
    { id: "core-white", hex: CORE_COLORS.white, label: "White · tiles" },
  ]
  return (
    <div className={cn(CARD, "flex flex-col gap-4 p-4")}>
      <div>
        <p className="font-medium">Shared by every brand</p>
        <p className="truncate text-xs text-muted-foreground">
          Navy is the primary button everywhere, for now. Sky stays inside the logos.
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
        <div className="grid grid-cols-3 gap-2">
          {items.map((item) => (
            <Swatch key={item.id} {...item} size="lg" api={api} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg bg-muted/50 p-4">
          <span
            className="inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            style={{ background: BUTTON.primaryBackground, color: BUTTON.primaryText }}
          >
            Get started
          </span>
          <span className="inline-flex h-10 items-center rounded-full px-5 text-sm font-medium ring-1 ring-foreground/15">
            Talk to us
          </span>
          <span className="w-full text-center text-xs text-muted-foreground">
            Primary navy · secondary outline
          </span>
        </div>
      </div>
    </div>
  )
}

export function ColorsSection() {
  const api = useCopy()
  return (
    <GuideSection
      id="colours"
      title="Colours"
      description="Each product has one signature accent. Click any colour to copy its hex code."
    >
      <div className="flex flex-col gap-3">
        <CorePalette api={api} />
        <ul className="flex flex-col gap-3">
          {BRANDS.map((brand) => (
            <BrandPalette key={brand.id} brand={brand} api={api} />
          ))}
        </ul>
      </div>
    </GuideSection>
  )
}
