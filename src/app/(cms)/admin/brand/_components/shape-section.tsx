"use client"

import { Check } from "lucide-react"

import { RADIUS, STATUS, contrastRatio, type Hex } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

import { CARD, GroupLabel, GuideSection } from "./guide-section"
import { useCopy } from "./use-copy"

const SHAPES: { key: keyof typeof RADIUS; label: string; className: string }[] = [
  { key: "input", label: "Input", className: "h-10 w-full" },
  { key: "window", label: "Window", className: "aspect-[4/3] w-full" },
  { key: "card", label: "Card", className: "aspect-square w-full" },
  { key: "panel", label: "Panel", className: "aspect-square w-full" },
  { key: "button", label: "Button", className: "h-10 w-full" },
]

function HexButton({ id, hex, api }: { id: string; hex: Hex; api: ReturnType<typeof useCopy> }) {
  const copied = api.copied === id
  return (
    <button
      type="button"
      onClick={() => api.copy(id, hex)}
      aria-label={`Copy ${hex}`}
      className="flex h-7 items-center gap-1.5 rounded-md px-1.5 text-xs tabular-nums outline-none transition-[background-color,transform] duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97]"
    >
      <span className="size-3.5 rounded-[4px] ring-1 ring-foreground/15" style={{ background: hex }} />
      <span className="w-[4.25rem] text-left">{copied ? "Copied" : hex}</span>
      {copied ? <Check className="size-3 text-[#0C7D4D]" aria-hidden /> : null}
    </button>
  )
}

export function ShapeSection() {
  const api = useCopy()
  return (
    <GuideSection
      id="shape"
      title="Shape and status"
      description="Five corner sizes and four status colours, the same in every product."
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={cn(CARD, "p-4")}>
          <GroupLabel>Corner radius</GroupLabel>
          <ul className="grid grid-cols-5 items-end gap-3">
            {SHAPES.map((shape) => (
              <li key={shape.key} className="flex min-w-0 flex-col gap-2">
                <div
                  className={cn("bg-muted ring-1 ring-foreground/10", shape.className)}
                  style={{ borderRadius: RADIUS[shape.key] }}
                />
                <p className="text-xs leading-tight">
                  <span className="block truncate font-medium">{shape.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {shape.key === "button" ? "Pill" : `${RADIUS[shape.key]} px`}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div className={cn(CARD, "p-4")}>
          <GroupLabel>Status</GroupLabel>
          <ul className="flex flex-col gap-1">
            {Object.entries(STATUS).map(([key, s]) => (
              <li key={key} className="flex items-center gap-x-2 sm:gap-x-3">
                <span
                  className="w-20 rounded-full px-2.5 py-1 text-center text-xs font-medium"
                  style={{ color: s.text, background: s.background }}
                >
                  {s.label}
                </span>
                <HexButton id={`${key}-text`} hex={s.text} api={api} />
                <HexButton id={`${key}-bg`} hex={s.background} api={api} />
                <span className="ml-auto hidden text-xs text-muted-foreground tabular-nums sm:inline">
                  {contrastRatio(s.text, s.background).toFixed(1)} AA
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </GuideSection>
  )
}
