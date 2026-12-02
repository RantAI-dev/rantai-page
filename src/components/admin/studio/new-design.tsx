"use client"

import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ArrowLeft, Newspaper, Plus, X } from "lucide-react"

import { InstagramIcon, LinkedInIcon, ThreadsIcon, XIcon, YouTubeIcon } from "@/components/shared/icons"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { NO_BRAND, STUDIO_BRANDS, isProductBrand, type StudioBrand } from "@/lib/brand/studio/brands"
import { STUDIO_FORMATS, getStudioFormat, type StudioFormat } from "@/lib/brand/studio/formats"
import { newDesign, templatesForSize, type CaptionBook, type Design, type TemplateId } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { Post } from "./post"
import { LogoTile, useBrandName, useDesignName } from "./ui"

/*
 * New design, the way Canva's "Create a design" starts: first what it is for
 * (the sizes, grouped per platform, drawn in their real shape), then the
 * looks that fit that size and brand, each drawn live. One dialog, the same
 * height for both steps; full screen on a phone.
 */

const PLATFORM_ICON: Record<string, (p: { size?: number }) => ReactNode> = {
  Instagram: InstagramIcon,
  LinkedIn: LinkedInIcon,
  X: XIcon,
  Threads: ThreadsIcon,
  YouTube: YouTubeIcon,
}

function PlatformIcon({ platform, size = 14 }: { platform: string; size?: number }) {
  const Icon = PLATFORM_ICON[platform]
  return Icon ? <Icon size={size} /> : <Newspaper style={{ width: size, height: size }} aria-hidden="true" />
}

/** Arrow keys move between the choices of a grid; its width is read from where the first row ends. */
function onArrows(e: KeyboardEvent<HTMLElement>) {
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
  if (!dir) return
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-pick]"))
  const i = items.indexOf(document.activeElement as HTMLElement)
  if (i < 0) return
  e.preventDefault()
  if (dir[0]) {
    items[Math.min(items.length - 1, Math.max(0, i + dir[0]))]?.focus()
    return
  }
  // Up and down: the nearest choice in the row above or below.
  const here = items[i].getBoundingClientRect()
  const rows = items.filter((el) => {
    const r = el.getBoundingClientRect()
    return dir[1] > 0 ? r.top > here.bottom - 4 : r.bottom < here.top + 4
  })
  if (!rows.length) return
  const edge = dir[1] > 0 ? Math.min(...rows.map((el) => el.getBoundingClientRect().top)) : Math.max(...rows.map((el) => el.getBoundingClientRect().top))
  const row = rows.filter((el) => Math.abs(el.getBoundingClientRect().top - edge) < 4)
  const cx = here.left + here.width / 2
  row.sort((a, b) => Math.abs(a.getBoundingClientRect().left + a.offsetWidth / 2 - cx) - Math.abs(b.getBoundingClientRect().left + b.offsetWidth / 2 - cx))
  row[0]?.focus()
  row[0]?.scrollIntoView({ block: "nearest" })
}

/** A scrolling area that fades at an edge only while there is more to see past it (DESIGN.md). */
function ScrollFade({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ top: false, bottom: false })
  const read = useCallback(() => {
    const el = ref.current
    if (!el) return
    const top = el.scrollTop > 2
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2
    setEdges((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }))
  }, [])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [read])
  const mask = `linear-gradient(to bottom, ${edges.top ? "transparent" : "#000"} 0, #000 28px, #000 calc(100% - 28px), ${edges.bottom ? "transparent" : "#000"} 100%)`
  return (
    <div ref={ref} onScroll={read} className={cn("min-h-0 overflow-y-auto", className)} style={{ maskImage: mask, WebkitMaskImage: mask }}>
      <div>{children}</div>
    </div>
  )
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
  function pickSize(f: string) {
    const fits = templatesForSize(f, brand)
    if (fits.length === 1) start(fits[0], f, brand)
    else setFormat(f)
  }

  function onOpenChange(next: boolean) {
    if (next) {
      const b = wallBrand === "all" ? "rantai" : wallBrand
      setBrand(b)
      // Filtered to one size already: straight to its looks (or the one look it has).
      if (wallSize !== "all") {
        const fits = templatesForSize(wallSize, b)
        if (fits.length === 1) {
          start(fits[0], wallSize, b)
          return
        }
        setFormat(wallSize)
      } else setFormat(null)
    }
    setOpen(next)
  }

  const f = format ? getStudioFormat(format) : null
  const [stepOne, setStepOne] = useState<number | null>(null)
  // Header (56 px + its border) plus step 1's content; step 2 takes the same height and scrolls inside.
  const height = stepOne ? stepOne + 57 : 640

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="shrink-0" aria-label={t("designs.new")}>
          <Plus />
          <span className="max-sm:hidden">{t("designs.new")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex flex-col gap-0 overflow-hidden p-0 duration-200 ease-out motion-reduce:animate-none",
          // Desktop: a centred dialog, as tall as the screen allows; phone: the whole screen.
          "sm:h-[min(var(--new-design-h),calc(100dvh-64px))] sm:w-[min(880px,calc(100vw-48px))] sm:max-w-none",
          "max-sm:inset-0 max-sm:h-dvh max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:ring-0"
        )}
        style={{ "--new-design-h": `${height}px` } as React.CSSProperties}
      >
        <StepOneMeasure brand={brand} onHeight={setStepOne} />
        {/* One header row: the title (step 1) or the size with a way back (step 2), and close. */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
          {f ? (
            <>
              <Button variant="ghost" size="icon" aria-label={t("create.back")} onClick={() => setFormat(null)}>
                <ArrowLeft />
              </Button>
              <PlatformIcon platform={f.platform} size={15} />
              <DialogTitle className="truncate text-base font-medium">{t(`formats.${f.id}`)}</DialogTitle>
              <span className="text-sm text-muted-foreground tabular-nums">
                {f.width} × {f.height}
              </span>
            </>
          ) : (
            <DialogTitle className="pl-1 text-base font-medium">{t("create.title")}</DialogTitle>
          )}
          <DialogDescription className="sr-only">{f ? t("create.look") : t("create.forWhat")}</DialogDescription>
          <DialogClose asChild>
            <Button variant="ghost" size="icon" className="ml-auto" aria-label={t("create.close")}>
              <X />
            </Button>
          </DialogClose>
        </div>
        {f ? (
          <TemplateStep key={f.id} format={f} brand={brand} setBrand={setBrand} captions={captions} onPick={(tpl) => start(tpl, f.id, brand)} />
        ) : (
          <SizeStep brand={brand} onPick={pickSize} />
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Step 1: what the design is for, grouped per platform. */
function SizeStep({ brand, onPick }: { brand: StudioBrand; onPick: (format: string) => void }) {
  return (
    <ScrollFade className="flex-1 animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none">
      <SizeGrid brand={brand} onPick={onPick} />
    </ScrollFade>
  )
}

/** Columns of step 1 on desktop: every card sits in one shared grid, so edges line up across groups. */
const SIZE_COLUMNS = 5

function SizeGrid({ brand, onPick }: { brand: StudioBrand; onPick: (format: string) => void }) {
  const t = useTranslations("studio")
  const formats = STUDIO_FORMATS.filter((x) => templatesForSize(x.id, brand).length > 0)
  const platforms = [...new Set(formats.map((x) => x.platform))]
  return (
    // One grid for all groups (a group spans as many columns as it has sizes, through subgrid):
    // Instagram's three and LinkedIn's two fill the first row, the single-size platforms the second.
    <div
      role="group"
      aria-label={t("create.forWhat")}
      className="flex flex-col gap-5 px-4 py-4 sm:grid sm:gap-x-2 sm:px-5"
      style={{ gridTemplateColumns: `repeat(${SIZE_COLUMNS}, minmax(0, 1fr))` }}
      onKeyDown={onArrows}
    >
      {platforms.map((platform) => {
        const list = formats.filter((x) => x.platform === platform)
        return (
          <section key={platform} className="flex flex-col gap-2 sm:grid sm:grid-cols-subgrid sm:content-start" style={{ gridColumn: `span ${Math.min(list.length, SIZE_COLUMNS)}` }}>
            <h3 className="flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground sm:col-span-full">
              <PlatformIcon platform={platform} size={12} />
              {platform}
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:col-span-full sm:grid-cols-subgrid">
              {list.map((x) => (
                <SizeCard key={x.id} format={x} label={t(`formats.${x.id}`)} onClick={() => onPick(x.id)} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** Step 1's natural height, measured on a hidden copy, so the dialog is only as tall as it (both steps). */
function StepOneMeasure({ brand, onHeight }: { brand: StudioBrand; onHeight: (h: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // offsetHeight: the dialog scales in, and a scaled box would measure short.
    const read = () => onHeight(el.offsetHeight + 1)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onHeight])
  return (
    <div ref={ref} aria-hidden="true" inert className="pointer-events-none invisible absolute inset-x-0 top-0 -z-10">
      <SizeGrid brand={brand} onPick={() => {}} />
    </div>
  )
}

function SizeCard({ format: f, label, onClick }: { format: StudioFormat; label: string; onClick: () => void }) {
  // The size's true shape, at most 72 px either way, with the platform inside it.
  const r = f.width / f.height
  const max = 72
  const w = r >= 1 ? max : max * r
  const h = r >= 1 ? max / r : max
  return (
    <button
      type="button"
      data-pick=""
      onClick={onClick}
      className={cn(
        "group flex min-w-0 flex-col items-center gap-2 rounded-xl bg-foreground/[0.035] px-2 pt-3 pb-3 text-center outline-none",
        "transition-[background-color,transform] duration-150 ease-out hover:bg-foreground/[0.07] active:scale-[0.98] motion-reduce:transition-none",
        "focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-foreground/[0.05] dark:hover:bg-foreground/[0.09]"
      )}
    >
      <span className="grid size-[76px] place-items-center">
        <span
          className="grid place-items-center rounded-md bg-background text-foreground/70 shadow-[0_1px_2px_rgba(0,0,0,.08)] ring-1 ring-foreground/15 transition-[color,box-shadow] duration-150 ease-out ring-inset group-hover:text-foreground group-hover:shadow-[0_4px_14px_-6px_rgba(0,0,0,.25)]"
          style={{ width: w, height: h }}
        >
          <PlatformIcon platform={f.platform} size={16} />
        </span>
      </span>
      <span className="w-full truncate text-sm leading-tight font-medium">{label}</span>
      <span className="text-xs leading-none text-muted-foreground tabular-nums">
        {f.width} × {f.height}
      </span>
    </button>
  )
}

/** Step 2: the looks that fit the size and brand, drawn live. */
function TemplateStep({
  format: f,
  brand,
  setBrand,
  captions,
  onPick,
}: {
  format: StudioFormat
  brand: StudioBrand
  setBrand: (b: StudioBrand) => void
  captions: CaptionBook
  onPick: (template: TemplateId) => void
}) {
  const t = useTranslations("studio")
  const brandName = useBrandName()
  const fits = templatesForSize(f.id, brand)
  // Thumbnails 184 px high, never wider than their cell.
  const thumbW = Math.round((184 * f.width) / f.height)
  return (
    <div className="flex min-h-0 flex-1 flex-col animate-in fade-in-0 slide-in-from-right-2 duration-200 ease-out motion-reduce:animate-none">
      {/* The brand, on one line: the wall's filter, or RantAI. */}
      <div role="radiogroup" aria-label={t("toolbar.brand")} className="flex shrink-0 items-center gap-1 px-4 pt-3 pb-1 sm:px-5">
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
              "grid size-9 shrink-0 place-items-center rounded-lg outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              brand === b && "bg-brand-1/15 hover:bg-brand-1/25",
              b === NO_BRAND && "ml-1"
            )}
          >
            <LogoTile brand={b} size={22} className={isProductBrand(b) ? undefined : "text-muted-foreground"} />
          </button>
        ))}
        <span className="ml-2 truncate text-sm text-muted-foreground">{brandName(brand)}</span>
      </div>
      <ScrollFade className="flex-1">
        <div role="group" aria-label={t("create.look")} className="grid grid-cols-2 gap-3 px-4 pt-2 pb-4 sm:grid-cols-3 sm:px-5 lg:grid-cols-4" onKeyDown={onArrows}>
          {fits.map((tpl, i) => (
            <button
              key={`${tpl}-${brand}`}
              type="button"
              data-pick=""
              autoFocus={i === 0}
              onClick={() => onPick(tpl)}
              aria-label={t(`templates.${tpl}`)}
              className={cn(
                "group flex min-w-0 flex-col items-center gap-2 rounded-xl p-2 outline-none",
                "transition-[background-color,transform] duration-150 ease-out hover:bg-foreground/[0.05] active:scale-[0.98] motion-reduce:transition-none",
                "focus-visible:ring-3 focus-visible:ring-ring/50"
              )}
            >
              <span className="grid h-[184px] w-full place-items-center">
                <span
                  className="pointer-events-none block overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.08),0_8px_22px_-12px_rgba(0,0,0,.35)] transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_1px_2px_rgba(0,0,0,.08),0_16px_32px_-14px_rgba(0,0,0,.4)] motion-reduce:transition-none dark:shadow-[0_0_0_1px_rgba(255,255,255,.12)]"
                  style={{ width: `min(100%, ${thumbW}px)` }}
                >
                  <Post design={newDesign(tpl, brand, f.id, captions)} />
                </span>
              </span>
              <span className="w-full truncate text-center text-sm font-medium">{t(`templates.${tpl}`)}</span>
            </button>
          ))}
        </div>
      </ScrollFade>
    </div>
  )
}
