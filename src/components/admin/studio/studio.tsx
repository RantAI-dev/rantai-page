"use client"

import { createContext, Fragment, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ChevronDown, LayoutGrid, Pencil, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NO_BRAND, STUDIO_BRANDS, isProductBrand, type StudioBrand } from "@/lib/brand/studio/brands"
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
import { cn } from "@/lib/utils"

import { STUDIO_CSS } from "./export"
import { Focus, type SavedRef } from "./focus"
import { Post } from "./post"
import { FormatIcon, LogoTile, useBrandName } from "./ui"

/*
 * Brand Studio: a wall of finished posts for every brand and size; pick one
 * and change its words (mockup C "Remix from the gallery"). Edits save
 * themselves; saved designs are listed under Your designs.
 */

interface WallItem {
  key: string
  template: TemplateId
  brand: StudioBrand
  format: string
  design: Design
}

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
export function Studio({ captions, size }: { captions: CaptionBook; size?: string }) {
  return (
    <StudioFrame captions={captions}>
      <Wall captions={captions} initialSize={size} />
    </StudioFrame>
  )
}

function Wall({ captions, initialSize }: { captions: CaptionBook; initialSize?: string }) {
  const t = useTranslations("studio")
  const { open } = useStudio()
  const brandName = useBrandName()
  const [brand, setBrand] = useState<StudioBrand | "all">("all")
  const [size, setSize] = useState<string>(initialSize ?? "all")

  const wall = useMemo<WallItem[]>(() => {
    const items: WallItem[] = []
    for (const b of STUDIO_BRANDS) {
      for (const tpl of templatesFor(b)) {
        for (const f of TEMPLATES[tpl].wallFormats) {
          const d = newDesign(tpl, b, f, captions)
          // A little variety, so the wall reads like finished work.
          if (tpl === "product" && f === "instagram-story") d.style.bg = d.style.bg === "light" ? "pale" : "dark"
          if (b === NO_BRAND && f === "youtube-thumbnail") d.style = { ...d.style, bg: "light", pattern: "none-grid" }
          if (b === NO_BRAND && f === "x-post") d.style = { ...d.style, bg: "grey", pattern: "none-dots" }
          items.push({ key: `${tpl}-${b}-${f}`, template: tpl, brand: b, format: f, design: d })
        }
      }
    }
    return items
  }, [captions])

  const shown = wall.filter((w) => (brand === "all" || w.brand === brand) && (size === "all" || w.format === size))
  const brandLabel = (b: StudioBrand | "all") => (b === "all" ? t("filters.allBrands") : brandName(b))
  // The short name a menu or a design's name uses: "Agents", "RantAI", "No brand".
  const shortName = (b: StudioBrand) => brandName(b).replace(/^RantAI (?=\S)/, "")
  const sizeLabel = (s: string) => (s === "all" ? t("filters.allSizes") : t(`formats.${s}`))

  // A new design takes the brand and size the wall is filtered to, when the template allows them.
  function startNew(template: TemplateId) {
    const b = brand === "all" ? BRAND_ORDER[0] : brand
    const allowed = TEMPLATES[template].formats
    const f = size !== "all" && (!allowed || allowed.includes(size)) ? size : TEMPLATES[template].wallFormats[0]
    const d = newDesign(template, b, f, captions)
    d.name = `${t(`templates.${template}`)} · ${shortName(d.brand)}`
    open(d)
  }

  function remix(item: WallItem) {
    const d = newDesign(item.template, item.brand, item.format, captions)
    d.style = { ...item.design.style }
    d.name = `${t(`templates.${item.template}`)} · ${shortName(item.brand)}`
    open(d)
  }

  return (
    <>
        {/* One row: the filters read as a sentence on the left, New on the right. The navbar
            already names the page, so the heading is for screen readers only. */}
        <h1 className="sr-only">{t("title")}</h1>
        <div className="mb-5 flex min-h-8 items-center gap-2">
          <p className="mr-auto flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground">
            {t.rich("filters.lead", {
              // The joining words drop on a phone, so both menus and New stay on one row.
              w: (chunks) => <span className="max-sm:hidden">{chunks}</span>,
              brand: () => (
                <FilterMenu
                  label={brandLabel(brand)}
                  value={brand}
                  onChange={(v) => setBrand(v as StudioBrand | "all")}
                  options={[
                    { value: "all", label: t("filters.allBrands") },
                    ...STUDIO_BRANDS.map((b) => ({ value: b, label: brandName(b), short: shortName(b), brand: b })),
                  ]}
                  ariaLabel={t("filters.brand")}
                />
              ),
              size: () => (
                <FilterMenu
                  label={sizeLabel(size)}
                  value={size}
                  onChange={setSize}
                  options={[{ value: "all", label: t("filters.allSizes") }, ...STUDIO_FORMATS.map((f) => ({ value: f.id, label: t(`formats.${f.id}`), format: f.id }))]}
                  ariaLabel={t("filters.size")}
                />
              ),
            })}
          </p>
          <NewDesignMenu templates={brand === "all" ? NEW_TEMPLATES : NEW_TEMPLATES.filter((id) => templatesFor(brand).includes(id))} onPick={startNew} />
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

/** One option of a filter menu: a brand (with its logo tile) or a size (with its outline). */
interface FilterOption {
  value: string
  label: string
  /** What the trigger shows, when shorter than the label ("Agents" for "RantAI Agents"). */
  short?: string
  brand?: StudioBrand
  format?: string
}

/**
 * A menu inside the wall's sentence, drawn as a highlighted word: a soft grey
 * fill while it says "all", a soft brand-blue tint with the chosen brand's
 * logo (or the size's outline) once narrowed. Its width eases to the new
 * label instead of jumping, so the words after it slide along.
 */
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
  options: FilterOption[]
  ariaLabel: string
}) {
  const current = options.find((o) => o.value === value)
  const chosen = value !== "all"
  const icon = (o: FilterOption | undefined, size: number) =>
    o?.brand ? <LogoTile brand={o.brand} size={size} /> : o?.format ? <FormatIcon format={o.format} max={size - 2} /> : null
  const content = (
    <>
      {icon(current, 16)}
      <span className="min-w-0 truncate">{current?.short ?? label}</span>
      <ChevronDown className="size-3.5 shrink-0 opacity-60" />
    </>
  )

  // The width the content needs, measured on an unclipped copy, so the trigger can ease to it.
  const measure = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = measure.current
    if (!el) return
    const read = () => {
      const w = Math.ceil(el.getBoundingClientRect().width)
      if (w) setWidth(w)
    }
    read()
    // Again when the font arrives or the label changes size.
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${ariaLabel}: ${label}`}
          style={width ? { width } : undefined}
          className={cn(
            "relative inline-flex h-8 max-w-[44vw] shrink-0 items-center gap-1.5 overflow-hidden rounded-lg px-2.5 text-sm font-medium whitespace-nowrap outline-none xl:max-w-none",
            "transition-[width,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            "focus-visible:ring-3 focus-visible:ring-ring/50",
            chosen
              ? "bg-brand-1/15 text-[#0A5A94] hover:bg-brand-1/25 aria-expanded:bg-brand-1/25 dark:bg-brand-1/[0.16] dark:text-[#A5D7FB] dark:hover:bg-brand-1/25"
              : "bg-foreground/[0.06] text-foreground hover:bg-foreground/10 aria-expanded:bg-foreground/10 dark:bg-foreground/[0.08] dark:hover:bg-foreground/[0.13]"
          )}
        >
          {content}
          {/* The same content at its natural width, invisible, for the measure above. */}
          <span ref={measure} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 inline-flex h-full w-max items-center gap-1.5 px-2.5">
            {content}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-56">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => (
            <Fragment key={o.value}>
              {/* No brand sits apart from the brands, as the last choice. */}
              {o.brand === NO_BRAND ? <DropdownMenuSeparator /> : null}
              <DropdownMenuRadioItem value={o.value} className="gap-2">
                {o.brand ? (
                  <LogoTile brand={o.brand} size={18} className={isProductBrand(o.brand) ? undefined : "text-muted-foreground"} />
                ) : o.format ? (
                  <FormatIcon format={o.format} />
                ) : (
                  <span aria-hidden="true" className="size-[18px] shrink-0" />
                )}
                {o.label}
              </DropdownMenuRadioItem>
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Templates a design can start from on the wall (blog covers start from a post instead). */
const NEW_TEMPLATES: readonly TemplateId[] = ["product", "terminal", "carousel", "announce", "statement"]

function NewDesignMenu({ templates, onPick }: { templates: readonly TemplateId[]; onPick: (template: TemplateId) => void }) {
  const t = useTranslations("studio")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="shrink-0">
          <Plus />
          <span className="max-sm:hidden">{t("designs.new")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {templates.map((id) => (
          <DropdownMenuItem key={id} onSelect={() => onPick(id)}>
            {t(`templates.${id}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
