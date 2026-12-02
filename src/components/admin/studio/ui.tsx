"use client"

import { useCallback, type ComponentProps } from "react"
import { useTranslations } from "next-intl"

import { isProductBrand, type StudioBrand } from "@/lib/brand/studio/brands"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import type { Design, TemplateId } from "@/lib/brand/studio/templates"
import { getBrand } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

/** A brand's full name ("RantAI Agents"), or "No brand". */
export function useBrandName() {
  const t = useTranslations("studio.brands")
  return useCallback((brand: StudioBrand) => (isProductBrand(brand) ? getBrand(brand).name : t("none")), [t])
}

/** The short name a menu or a design's name uses: "Agents", "RantAI", "No brand". */
export function useShortBrandName() {
  const brandName = useBrandName()
  return useCallback((brand: StudioBrand) => brandName(brand).replace(/^RantAI (?=\S)/, ""), [brandName])
}

/**
 * The name a design starts with, "Pattern + headline · No brand", and the
 * rule that keeps it true: a design still carrying the name it was given
 * (or none) is renamed when its brand or template changes; a name the user
 * wrote is kept.
 */
export function useDesignName() {
  const t = useTranslations("studio")
  const short = useShortBrandName()
  const name = useCallback((template: TemplateId, brand: StudioBrand) => `${t(`templates.${template}`)} · ${short(brand)}`, [t, short])
  const retitle = useCallback(
    (prev: Design, next: Design): Design =>
      next === prev || (prev.name && prev.name !== name(prev.template, prev.brand)) ? next : { ...next, name: name(next.template, next.brand) },
    [name]
  )
  return { name, retitle }
}

/** A brand's logo on its small white tile, for menus and chips. No brand gets
 * an empty dashed tile: the place a logo would go, left empty. */
export function LogoTile({ brand, size = 16, className }: { brand: StudioBrand; size?: number; className?: string }) {
  if (!isProductBrand(brand)) {
    return (
      <span
        aria-hidden="true"
        className={cn("block shrink-0 border border-dashed border-current opacity-55", className)}
        style={{ width: size, height: size, borderRadius: Math.max(3, size * 0.22) }}
      />
    )
  }
  const b = getBrand(brand)
  const inner = b.logo.format === "png" ? 0.86 : 0.7
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center bg-white ring-1 ring-black/10", className)}
      style={{ width: size, height: size, borderRadius: Math.max(3, size * 0.22) }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={encodeURI(b.logo.src)} alt="" style={{ width: size * inner, height: size * inner, objectFit: "contain" }} />
    </span>
  )
}

/** A small outline in the format's proportions. */
export function FormatIcon({ format, max = 14 }: { format: string; max?: number }) {
  const f = getStudioFormat(format)
  const r = f.width / f.height
  const w = r >= 1 ? max : max * r
  const h = r >= 1 ? max / r : max
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center" style={{ width: max, height: max }}>
      <span className="block rounded-[2px] border-[1.5px] border-current" style={{ width: w, height: h }} />
    </span>
  )
}

/** A filter or option chip: an outline when off, a soft blue fill when on. */
export function Chip({ pressed, className, ...props }: ComponentProps<"button"> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap transition-colors duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed
          ? "border-transparent bg-blue-50 font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
          : "border-border bg-background text-foreground hover:bg-muted",
        className
      )}
      {...props}
    />
  )
}

/** A colour swatch that works as a radio. */
export function Swatch({ color, pressed, label, size = 22, ...props }: ComponentProps<"button"> & { color: string; pressed: boolean; label: string; size?: number }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={pressed}
      aria-label={label}
      className={cn(
        "relative shrink-0 rounded-full ring-1 ring-black/15 transition-transform duration-150 ease-out outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 dark:ring-white/20",
        pressed && "ring-2 ring-foreground ring-offset-2 ring-offset-background hover:scale-100 dark:ring-foreground"
      )}
      style={{ width: size, height: size, background: color }}
      {...props}
    />
  )
}
