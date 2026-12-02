"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, LayoutGrid, Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { STUDIO_FORMATS } from "@/lib/brand/studio/formats"
import {
  BRAND_ORDER,
  TEMPLATES,
  newDesign,
  templatesFor,
  type CaptionBook,
  type Design,
  type TemplateId,
} from "@/lib/brand/studio/templates"
import { getBrand, type BrandId } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

import { STUDIO_FONT_CSS } from "./export"
import { Focus, type SavedRef } from "./focus"
import { Post } from "./post"
import { Chip, FormatIcon, LogoTile } from "./ui"

/*
 * Brand Studio: a wall of finished posts for every brand and size; pick one
 * and change its words (mockup C "Remix from the gallery"). Edits save
 * themselves; saved designs are listed under Your designs.
 */

interface WallItem {
  key: string
  template: TemplateId
  brand: BrandId
  format: string
  design: Design
}

/** Styles every post in Studio needs: the fonts the export embeds, and the
 * placeholders of empty text while editing. */
const STUDIO_CSS =
  STUDIO_FONT_CSS +
  `[data-studio-edit] [data-ph]:empty::before{content:attr(data-ph);opacity:.42;pointer-events:none}` +
  `[data-studio-edit] [data-edit]{border-radius:2px;transition:box-shadow 150ms ease-out}` +
  `[data-studio-edit] [data-edit]:hover{box-shadow:0 0 0 2px rgba(26,111,214,.35)}` +
  `[data-studio-edit] [data-edit]:focus{box-shadow:0 0 0 2px rgba(26,111,214,.9)}`

interface Editing {
  design: Design
  saved?: SavedRef
  /** The design's own URL while it is open there (opened from Your designs). */
  path?: string
  /** Whether that URL was pushed (Back closes it) or loaded directly. */
  pushed?: boolean
}

interface StudioApi {
  open: (design: Design, opts?: { saved?: SavedRef }) => void
}

const StudioContext = createContext<StudioApi | null>(null)

export function useStudio(): StudioApi {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error("useStudio needs a StudioFrame")
  return ctx
}

export const designPath = (id: string) => `/admin/studio/designs/${id}`

/**
 * The page frame both Studio pages share: the screen-high area, the fonts,
 * and the editor that opens over the page. A saved design gets its own URL
 * while open, so Back closes it and a link reopens it.
 */
export function StudioFrame({
  captions,
  initial,
  children,
}: {
  captions: CaptionBook
  initial?: { design: Design; saved: SavedRef }
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [editing, setEditing] = useState<Editing | null>(
    initial ? { design: initial.design, saved: initial.saved, path: designPath(initial.saved.id), pushed: false } : null
  )
  const [uploads, setUploads] = useState<string[]>([])

  // Back (or any navigation) away from an open design's URL closes it.
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    if (editing?.path && pathname !== editing.path) {
      setEditing(null)
      router.refresh()
    }
  }

  const open = useCallback((design: Design, opts?: { saved?: SavedRef }) => {
    if (opts?.saved) {
      const path = designPath(opts.saved.id)
      window.history.pushState(null, "", path)
      setEditing({ design, saved: opts.saved, path, pushed: true })
    } else setEditing({ design })
  }, [])

  function close(saved: boolean) {
    const e = editing
    if (e?.pushed) {
      window.history.back()
      return
    }
    setEditing(null)
    if (e?.path) router.replace("/admin/studio/designs")
    else if (saved) router.refresh()
  }

  const api = useMemo(() => ({ open }), [open])

  return (
    <StudioContext.Provider value={api}>
      <div className="relative -m-(--page-pad) h-[calc(100svh-var(--app-navbar-h))] overflow-hidden">
        <style>{STUDIO_CSS}</style>
        <div className="h-full overflow-y-auto p-(--page-pad)" inert={editing !== null}>
          {children}
        </div>
        {editing ? (
          <Focus
            key={editing.saved?.id ?? editing.design.id}
            initial={editing.design}
            saved={editing.saved}
            captions={captions}
            uploads={uploads}
            onUpload={(src) => setUploads((u) => [src, ...u.filter((x) => x !== src)].slice(0, 6))}
            onClose={close}
          />
        ) : null}
      </div>
    </StudioContext.Provider>
  )
}

/** Studio's first page: the wall of posts to remix. */
export function Studio({ captions }: { captions: CaptionBook }) {
  return (
    <StudioFrame captions={captions}>
      <Wall captions={captions} />
    </StudioFrame>
  )
}

function Wall({ captions }: { captions: CaptionBook }) {
  const t = useTranslations("studio")
  const { open } = useStudio()
  const [brand, setBrand] = useState<BrandId | "all">("all")
  const [size, setSize] = useState<string>("all")

  const wall = useMemo<WallItem[]>(() => {
    const items: WallItem[] = []
    for (const b of BRAND_ORDER) {
      for (const tpl of templatesFor(b)) {
        for (const f of TEMPLATES[tpl].wallFormats) {
          const d = newDesign(tpl, b, f, captions)
          // A little variety, so the wall reads like finished work.
          if (tpl === "product" && f === "instagram-story") d.style.bg = d.style.bg === "light" ? "pale" : "dark"
          items.push({ key: `${tpl}-${b}-${f}`, template: tpl, brand: b, format: f, design: d })
        }
      }
    }
    return items
  }, [captions])

  const shown = wall.filter((w) => (brand === "all" || w.brand === brand) && (size === "all" || w.format === size))
  const brandLabel = (b: BrandId | "all") => (b === "all" ? t("filters.allBrands") : getBrand(b).name)
  const sizeLabel = (s: string) => (s === "all" ? t("filters.allSizes") : t(`formats.${s}`))

  function remix(item: WallItem) {
    const d = newDesign(item.template, item.brand, item.format, captions)
    d.style = { ...item.design.style }
    d.name = `${t(`templates.${item.template}`)} · ${getBrand(item.brand).name.replace("RantAI ", "")}`
    open(d)
  }

  return (
    <>
        <div className="mb-4 flex min-h-8 items-center gap-2">
          <h1 className="mr-auto text-xl font-semibold tracking-tight">{t("title")}</h1>
          {/* Narrow screens: both filters as menus. */}
          <div className="flex gap-2 xl:hidden">
            <FilterMenu
              label={brandLabel(brand)}
              value={brand}
              onChange={(v) => setBrand(v as BrandId | "all")}
              options={[{ value: "all", label: t("filters.allBrands") }, ...BRAND_ORDER.map((b) => ({ value: b, label: getBrand(b).name, brand: b }))]}
              ariaLabel={t("filters.brand")}
            />
            <FilterMenu
              label={sizeLabel(size)}
              value={size}
              onChange={setSize}
              options={[{ value: "all", label: t("filters.allSizes") }, ...STUDIO_FORMATS.map((f) => ({ value: f.id, label: t(`formats.${f.id}`), format: f.id }))]}
              ariaLabel={t("filters.size")}
            />
          </div>
        </div>

        {/* Wide screens: one row. Brands as chips (they are visual), the size as a menu on the right. */}
        <div className="mb-5 hidden items-center gap-1.5 xl:flex">
          <div role="group" aria-label={t("filters.brand")} className="flex min-w-0 items-center gap-1.5">
            <Chip pressed={brand === "all"} onClick={() => setBrand("all")}>
              {t("filters.allBrands")}
            </Chip>
            {BRAND_ORDER.map((b) => (
              <Chip key={b} pressed={brand === b} onClick={() => setBrand(b)}>
                <LogoTile brand={b} />
                {getBrand(b).name}
              </Chip>
            ))}
          </div>
          <div className="ml-auto">
            <FilterMenu
              label={sizeLabel(size)}
              value={size}
              onChange={setSize}
              options={[{ value: "all", label: t("filters.allSizes") }, ...STUDIO_FORMATS.map((f) => ({ value: f.id, label: t(`formats.${f.id}`), format: f.id }))]}
              ariaLabel={t("filters.size")}
            />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted-foreground">
            <p>{t("wall.empty", { brand: brandLabel(brand) })}</p>
            <Button variant="outline" onClick={() => setSize("all")}>
              <LayoutGrid />
              {t("wall.showAll")}
            </Button>
          </div>
        ) : (
          <div className="gap-3 [columns:2] md:gap-5 md:[columns:4_240px]">
            {shown.map((item) => (
              <WallCard key={item.key} item={item} onRemix={() => remix(item)} />
            ))}
          </div>
        )}
    </>
  )
}

function WallCard({ item, onRemix }: { item: WallItem; onRemix: () => void }) {
  const t = useTranslations("studio")
  const template = t(`templates.${item.template}`)
  const format = t(`formats.${item.format}`)
  return (
    <button
      type="button"
      onClick={onRemix}
      aria-label={t("wall.remixLabel", { template, format })}
      className="group relative mb-3 block w-full break-inside-avoid rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:mb-5"
    >
      <div className="pointer-events-none overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-[3px] group-hover:shadow-[0_1px_2px_rgba(0,0,0,.06),0_22px_44px_-18px_rgba(0,0,0,.32)] group-focus-visible:-translate-y-[3px] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 dark:group-hover:shadow-[0_0_0_1px_var(--border)]">
        <Post design={item.design} />
      </div>
      <span className="pointer-events-none absolute top-2.5 right-2.5 hidden h-8 -translate-y-1 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground opacity-0 shadow-[0_6px_18px_-6px_rgba(0,0,0,.35)] transition-[opacity,transform] duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 md:inline-flex">
        <Pencil className="size-3.5" />
        {t("wall.remix")}
      </span>
      <span className="mt-2 flex items-center gap-1.5 overflow-hidden text-[12.5px] whitespace-nowrap text-muted-foreground">
        <LogoTile brand={item.brand} />
        <b className="truncate font-medium text-foreground">{template}</b>
        <span className="hidden truncate md:inline">· {format}</span>
      </span>
    </button>
  )
}

function FilterMenu({
  label,
  value,
  onChange,
  options,
  ariaLabel,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string; brand?: BrandId; format?: string }[]
  ariaLabel: string
}) {
  const current = options.find((o) => o.value === value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={`${ariaLabel}: ${label}`} className="max-w-[44vw] xl:max-w-none">
          {current?.brand ? <LogoTile brand={current.brand} /> : current?.format ? <FormatIcon format={current.format} max={12} /> : null}
          <span className="truncate">{current?.brand ? label.replace("RantAI ", "") : label}</span>
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} className={cn("gap-2")}>
              {o.brand ? <LogoTile brand={o.brand} size={18} /> : o.format ? <FormatIcon format={o.format} /> : <Check className="invisible size-4" />}
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
