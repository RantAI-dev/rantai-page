"use client"

import { useState, type KeyboardEvent, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ArrowLeft, Newspaper, Plus } from "lucide-react"

import { InstagramIcon, LinkedInIcon, ThreadsIcon, XIcon, YouTubeIcon } from "@/components/shared/icons"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useMediaQuery } from "@/hooks/use-media-query"
import { NO_BRAND, STUDIO_BRANDS, isProductBrand, type StudioBrand } from "@/lib/brand/studio/brands"
import { STUDIO_FORMATS, getStudioFormat, type StudioFormat } from "@/lib/brand/studio/formats"
import { newDesign, templatesForSize, type CaptionBook, type Design, type TemplateId } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { Post } from "./post"
import { LogoTile, useBrandName, useDesignName } from "./ui"

/*
 * New design, the way Canva's "Create a design" starts: first what it is for
 * (the size, with the platform's logo and its shape), then the looks that
 * fit that size and brand, each drawn live. A popover on desktop, a bottom
 * sheet on a phone.
 */

const PLATFORM_ICON: Record<string, (p: { size?: number }) => ReactNode> = {
  Instagram: InstagramIcon,
  LinkedIn: LinkedInIcon,
  X: XIcon,
  Threads: ThreadsIcon,
  YouTube: YouTubeIcon,
}

function PlatformIcon({ format, size = 14 }: { format: StudioFormat; size?: number }) {
  const Icon = PLATFORM_ICON[format.platform]
  return Icon ? <Icon size={size} /> : <Newspaper style={{ width: size, height: size }} aria-hidden="true" />
}

/** Arrow keys move between the choices of the current step (a grid `cols` wide). */
function onArrows(e: KeyboardEvent<HTMLElement>, cols: number) {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
  if (!step) return
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-pick]"))
  const i = items.indexOf(document.activeElement as HTMLElement)
  if (i < 0) return
  e.preventDefault()
  items[Math.min(items.length - 1, Math.max(0, i + step))]?.focus()
}

export function NewDesignPicker({
  brand: wallBrand,
  size: wallSize,
  captions,
  onOpen,
}: {
  /** The wall's brand filter. */
  brand: StudioBrand | "all"
  /** The wall's size filter. */
  size: string
  captions: CaptionBook
  onOpen: (design: Design) => void
}) {
  const t = useTranslations("studio")
  const phone = useMediaQuery("(max-width: 767px)")
  const [open, setOpen] = useState(false)
  const [format, setFormat] = useState<string | null>(null)
  const [brand, setBrand] = useState<StudioBrand>("rantai")
  const { name } = useDesignName()

  function start(template: TemplateId, f: string, b: StudioBrand) {
    const d = newDesign(template, b, f, captions)
    d.name = name(template, d.brand)
    setOpen(false)
    onOpen(d)
  }

  /** Step 2 for a size; a size with one look for the brand opens it directly. */
  function pickSize(f: string, b: StudioBrand) {
    const fits = templatesForSize(f, b)
    if (fits.length === 1) start(fits[0], f, b)
    else setFormat(f)
  }

  function onOpenChange(next: boolean) {
    if (next) {
      const b = wallBrand === "all" ? "rantai" : wallBrand
      setBrand(b)
      // Filtered to one size already: straight to its looks.
      const f = wallSize !== "all" && templatesForSize(wallSize, b).length > 1 ? wallSize : null
      setFormat(f)
      if (wallSize !== "all" && templatesForSize(wallSize, b).length === 1) {
        start(templatesForSize(wallSize, b)[0], wallSize, b)
        return
      }
    }
    setOpen(next)
  }

  const body = format ? (
    <TemplateStep
      key={format}
      format={format}
      brand={brand}
      setBrand={setBrand}
      captions={captions}
      onBack={() => setFormat(null)}
      onPick={(tpl) => start(tpl, format, brand)}
    />
  ) : (
    <SizeStep key="size" brand={brand} onPick={(f) => pickSize(f, brand)} />
  )

  const trigger = (
    <Button className="shrink-0" aria-label={t("designs.new")} onClick={phone ? () => onOpenChange(true) : undefined}>
      <Plus />
      <span className="max-sm:hidden">{t("designs.new")}</span>
    </Button>
  )

  if (phone) {
    return (
      <>
        {trigger}
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className="max-h-[88svh]">
            <DrawerHeader className="pb-1 text-left">
              <DrawerTitle>{t("create.title")}</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">{body}</div>
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[420px] gap-0 p-3" aria-label={t("create.title")}>
        {body}
      </PopoverContent>
    </Popover>
  )
}

/** Step 1: what the design is for. */
function SizeStep({ brand, onPick }: { brand: StudioBrand; onPick: (format: string) => void }) {
  const t = useTranslations("studio")
  // Only sizes the brand has a look for.
  const formats = STUDIO_FORMATS.filter((f) => templatesForSize(f.id, brand).length > 0)
  return (
    <div className="animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none">
      <div className="mb-2 px-1 text-xs font-medium text-muted-foreground">{t("create.forWhat")}</div>
      <div role="group" aria-label={t("create.forWhat")} className="grid grid-cols-3 gap-1.5" onKeyDown={(e) => onArrows(e, 3)}>
        {formats.map((f) => (
          <SizeCard key={f.id} format={f} label={t(`formats.${f.id}`)} onClick={() => onPick(f.id)} />
        ))}
      </div>
    </div>
  )
}

function SizeCard({ format: f, label, onClick }: { format: StudioFormat; label: string; onClick: () => void }) {
  // The size's shape, at most 44 px either way, with the platform inside it.
  const r = f.width / f.height
  const w = r >= 1 ? 44 : 44 * r
  const h = r >= 1 ? 44 / r : 44
  return (
    <button
      type="button"
      data-pick=""
      onClick={onClick}
      className="group flex flex-col items-center gap-1.5 rounded-lg px-1.5 pt-3 pb-2 text-center outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="grid size-12 place-items-center">
        <span
          className="grid place-items-center rounded-[5px] bg-foreground/[0.06] text-foreground/70 ring-1 ring-foreground/15 transition-[background-color,color] duration-150 ease-out ring-inset group-hover:bg-brand-1/15 group-hover:text-[#0A5A94] dark:group-hover:text-[#A5D7FB]"
          style={{ width: w, height: h }}
        >
          <PlatformIcon format={f} size={14} />
        </span>
      </span>
      <span className="w-full truncate text-[13px] leading-tight font-medium">{label}</span>
      <span className="text-[11px] leading-none text-muted-foreground tabular-nums">
        {f.width} × {f.height}
      </span>
    </button>
  )
}

/** Step 2: the looks that fit the size and brand, drawn live. */
function TemplateStep({
  format,
  brand,
  setBrand,
  captions,
  onBack,
  onPick,
}: {
  format: string
  brand: StudioBrand
  setBrand: (b: StudioBrand) => void
  captions: CaptionBook
  onBack: () => void
  onPick: (template: TemplateId) => void
}) {
  const t = useTranslations("studio")
  const brandName = useBrandName()
  const f = getStudioFormat(format)
  const fits = templatesForSize(format, brand)
  const r = f.width / f.height
  // Thumbnails 112 px high, never wider than their cell.
  const thumbW = Math.round(112 * r)
  return (
    <div className="animate-in fade-in-0 slide-in-from-right-2 duration-200 ease-out motion-reduce:animate-none">
      <div className="mb-2 flex h-8 items-center gap-1">
        <Button variant="ghost" size="icon" aria-label={t("create.back")} onClick={onBack} autoFocus>
          <ArrowLeft />
        </Button>
        <PlatformIcon format={f} size={14} />
        <span className="ml-1 truncate text-sm font-medium">{t(`formats.${format}`)}</span>
        <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
          {f.width} × {f.height}
        </span>
      </div>
      {/* The brand, on one line: the wall's filter, or RantAI. */}
      <div role="radiogroup" aria-label={t("toolbar.brand")} className="mb-2 flex items-center gap-1 px-1">
        {STUDIO_BRANDS.map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={brand === b}
            aria-label={brandName(b)}
            title={brandName(b)}
            onClick={() => setBrand(b)}
            className={cn(
              "grid size-8 place-items-center rounded-lg outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              brand === b && "bg-brand-1/15 hover:bg-brand-1/25",
              b === NO_BRAND && "ml-1"
            )}
          >
            <LogoTile brand={b} size={20} className={isProductBrand(b) ? undefined : "text-muted-foreground"} />
          </button>
        ))}
        <span className="ml-2 truncate text-xs text-muted-foreground">{brandName(brand)}</span>
      </div>
      <div role="group" aria-label={t("create.look")} className="grid max-h-[min(52svh,420px)] grid-cols-3 gap-1.5 overflow-y-auto" onKeyDown={(e) => onArrows(e, 3)}>
        {fits.map((tpl) => (
          <button
            key={`${tpl}-${brand}`}
            type="button"
            data-pick=""
            onClick={() => onPick(tpl)}
            aria-label={t(`templates.${tpl}`)}
            className="group flex min-w-0 flex-col items-center gap-1.5 rounded-lg p-1.5 outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="grid h-28 w-full place-items-center">
              <span
                className="pointer-events-none block overflow-hidden rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,.08),0_6px_16px_-10px_rgba(0,0,0,.3)] dark:shadow-[0_0_0_1px_rgba(255,255,255,.12)] transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none"
                style={{ width: `min(100%, ${thumbW}px)` }}
              >
                <Post design={newDesign(tpl, brand, format, captions)} />
              </span>
            </span>
            <span className="w-full truncate text-center text-xs font-medium">{t(`templates.${tpl}`)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
