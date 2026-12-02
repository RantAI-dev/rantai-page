"use client"

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import {
  AppWindow,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpToLine,
  ChevronDown,
  Download,
  Hash,
  Image as ImageIcon,
  MessageSquare,
  Palette as PaletteIcon,
  Pencil,
  Plus,
  Check,
  Crop,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  TriangleAlert,
  Type,
} from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useMediaQuery } from "@/hooks/use-media-query"
import { NO_BRAND, STUDIO_BRANDS, isProductBrand, type StudioBrand } from "@/lib/brand/studio/brands"
import { checkDesign, type Warning } from "@/lib/brand/studio/checks"
import { cropForFrame } from "@/lib/brand/studio/image"
import { BLOG_COVER_ID, formatLogoPosition, getStudioFormat } from "@/lib/brand/studio/formats"
import {
  COVER_TEMPLATES,
  TEMPLATES,
  formatsFor,
  hasVisual,
  isCoverTemplate,
  rebrand,
  withTemplate,
  type CaptionBook,
  type Design,
  type DesignStyle,
} from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { AllSizes, CoverCrops } from "./all-sizes"
import { BackgroundPicker, BackgroundSwatches, FramePicker, PatternGrid, VisualGrid, uploadImage } from "./controls"
import { renderCover } from "./export"
import { ImageEditor } from "./image-edit"
import type { LinkSource } from "@/components/admin/analytics/tracked-link"

import { CaptionBox, ExportPanel } from "./export-panel"
import { measurePost } from "./measure"
import { Post } from "./post"
import { FormatIcon, LogoTile, useBrandName, useDesignName } from "./ui"
import { WarningList } from "./warnings"
import { studioToast } from "./toast"

/** A design with one slot changed: "headline", "url", "slides.1.sub"… */
function withSlot(d: Design, path: string, value: string): Design {
  const parts = path.split(".")
  if (parts[0] === "slides" && d.slides) {
    const i = Number(parts[1])
    const key = parts[2] as "kicker" | "headline" | "sub"
    return { ...d, slides: d.slides.map((s, j) => (j === i ? { ...s, [key]: value } : s)) }
  }
  return { ...d, slots: { ...d.slots, [path]: value } }
}

type PhoneTab = "format" | "style" | "caption" | "export" | "crops" | "use"

export interface SavedRef {
  id: string
  updatedAt: string
}

type SaveStatus = "new" | "saving" | "saved" | "error" | "conflict"

const SIDE = 292 // room kept on each side of the post for the warnings (desktop)

/**
 * One design, large, with its text edited in place and a floating toolbar
 * (mockup C's focus mode). Not saved yet: leaving asks first.
 */
export function Focus({
  initial,
  captions,
  uploads,
  onUpload,
  onClose,
  saved: initialSaved,
  cover,
}: {
  initial: Design
  captions: CaptionBook
  uploads: string[]
  onUpload: (src: string) => void
  /** Leaves the editor; `saved` says whether a row was written. */
  onClose: (saved: boolean) => void
  /** The stored design this opens, if any. */
  saved?: SavedRef
  /** Opened from a blog post: "Use as cover" uploads the cover and hands its URL back. */
  cover?: { onUse: (url: string) => void }
}) {
  const t = useTranslations("studio")
  const phone = useMediaQuery("(max-width: 767px)")
  const touch = useMediaQuery("(pointer: coarse)")
  const [d, setD] = useState(initial)
  const [slide, setSlide] = useState(0)
  const [view, setView] = useState<"one" | "all">("one")
  const [status, setStatus] = useState<SaveStatus>(initialSaved ? "saved" : "new")
  const [pinned, setPinned] = useState<string | null>(null)
  const [cropping, setCropping] = useState(false)
  const [warnings, setWarnings] = useState<Warning[]>([])
  const [confirm, setConfirm] = useState(false)
  const [sheet, setSheet] = useState<null | "format" | "style" | "caption" | "export">(null)
  const [stage, setStage] = useState({ w: 0, h: 0 })
  const stageRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)

  const f = getStudioFormat(d.format)

  /*
   * Autosave: every change bumps a version; 700 ms after the last one the
   * design is written (created on its first edit, so an untouched remix
   * leaves nothing behind). A newer version in the database (another tab)
   * stops the save until the user keeps theirs.
   */
  const savedRef = useRef<SavedRef | null>(initialSaved ?? null)
  // The saved row's id as state, for what draws from it (the export panel's tracked link).
  const [savedId, setSavedId] = useState<string | null>(initialSaved?.id ?? null)
  const designRef = useRef(d)
  const version = useRef(0)
  const savedVersion = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const queue = useRef<Promise<boolean>>(Promise.resolve(true))
  useEffect(() => {
    designRef.current = d
  }, [d])

  const save = useCallback(
    (force = false) => {
      if (timer.current) clearTimeout(timer.current)
      queue.current = queue.current.then(async () => {
        const v = version.current
        if (v === savedVersion.current && !force) return true
        setStatus("saving")
        const cur = savedRef.current
        try {
          const res = cur
            ? await fetch(`/api/admin/studio/designs/${cur.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ design: designRef.current, updatedAt: force ? undefined : cur.updatedAt }),
              })
            : await fetch("/api/admin/studio/designs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(designRef.current),
              })
          if (res.status === 409) {
            setStatus("conflict")
            return false
          }
          if (!res.ok) throw new Error(String(res.status))
          const data = (await res.json()) as { id?: string; updatedAt: string }
          savedRef.current = cur ? { ...cur, updatedAt: data.updatedAt } : { id: data.id!, updatedAt: data.updatedAt }
          if (!cur) setSavedId(data.id!)
          if (!cur) studioToast.success(t("save.first"))
          savedVersion.current = v
          setStatus(v === version.current ? "saved" : "saving")
          return true
        } catch {
          setStatus("error")
          return false
        }
      })
      return queue.current
    },
    [t]
  )

  const change = useCallback(
    (fn: (x: Design) => Design) => {
      setD(fn)
      version.current++
      setStatus("saving")
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void save(), 700)
    },
    [save]
  )
  const setStyle = (patch: Partial<DesignStyle>) => change((x) => ({ ...x, style: { ...x.style, ...patch } }))

  // Size the post to the room it has.
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => setStage({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [view, phone])
  const room = phone ? stage.w - 24 : stage.w - SIDE * 2
  const hostW = Math.max(140, Math.min(room, ((stage.h - (phone ? 24 : 40)) * f.width) / f.height))
  const scale = hostW / f.width

  // Checks, after the post (and its visual) has laid itself out.
  useEffect(() => {
    if (view !== "one") return
    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = hostRef.current?.querySelector<HTMLElement>("[data-post]")
        if (el) setWarnings(checkDesign(d, measurePost(el, d)))
      })
    }
    run()
    void document.fonts?.ready.then(run)
    return () => cancelAnimationFrame(raf)
  }, [d, slide, hostW, view])

  // The export panel's tracked link (Analytics) needs the design saved: its id, or a save first.
  const ensureSaved = useCallback(async () => {
    if (!savedRef.current && !(await save(true))) return null
    return savedRef.current?.id ?? null
  }, [save])
  const linkSource = useMemo<LinkSource>(() => ({ savedId, ensureSaved }), [savedId, ensureSaved])

  // Leaving writes what is still waiting; if that fails, ask first.
  const requestClose = useCallback(async () => {
    const pending = version.current !== savedVersion.current
    if (pending && !(await save())) {
      setConfirm(true)
      return
    }
    onClose(savedRef.current !== null)
  }, [onClose, save])

  // "Use as cover": the design is saved, drawn at 1920 × 1080 and uploaded
  // to the blog's thumbnails; the post gets the URL, the design remembers it.
  const [using, setUsing] = useState(false)
  const attachCover = useCallback(async () => {
    if (!cover || using) return
    setUsing(true)
    try {
      if (!(await save(!savedRef.current))) throw new Error("save")
      const file = await renderCover(designRef.current)
      const url = await uploadImage(file.blob, "thumbnails", file.name)
      const res = await fetch(`/api/admin/studio/designs/${savedRef.current!.id}/export`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) throw new Error(String(res.status))
      cover.onUse(url)
      // Studio closes now: this one goes to the page's own toasts, over the blog form.
      toast.success(t("cover.attached"))
      onClose(true)
    } catch {
      studioToast.error(t("cover.failed"))
    } finally {
      setUsing(false)
    }
  }, [cover, using, save, onClose, t])

  // Esc leaves, unless a menu is open or a text is being edited.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      const active = document.activeElement as HTMLElement | null
      if (active?.isContentEditable) return
      if (document.querySelector('[data-slot="popover-content"],[data-slot="dropdown-menu-content"],[data-slot="drawer-content"],[role="alertdialog"]')) return
      if (view === "all") setView("one")
      else void requestClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [requestClose, view])

  // Warn before a reload or tab close throws away edits not yet written.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (version.current !== savedVersion.current) e.preventDefault()
    }
    window.addEventListener("beforeunload", onUnload)
    return () => {
      window.removeEventListener("beforeunload", onUnload)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  function addText(part: "eyebrow" | "sub") {
    setPinned(d.slides ? `slides.${slide}.${part === "eyebrow" ? "kicker" : "sub"}` : part)
  }

  // A slot that just appeared to be written in (added text, the terminal
  // turned into plain text) gets the caret, at its end.
  useEffect(() => {
    if (!pinned) return
    const el = hostRef.current?.querySelector<HTMLElement>(`[data-slot="${pinned}"][contenteditable]`)
    if (!el || document.activeElement === el) return
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }, [pinned])

  function onFix(w: Warning) {
    if (w.fix === "subStrong") setStyle({ subStrong: true })
  }

  const placeholders = {
    eyebrow: t("placeholders.eyebrow"),
    headline: t("placeholders.headline"),
    sub: t("placeholders.sub"),
    url: t("placeholders.url"),
    note: t("placeholders.note"),
    commands: t("placeholders.commands"),
    image: t("image.edit"),
  }

  const post = (
    <div className="relative" style={{ width: hostW }}>
      <div ref={hostRef} data-studio-edit="" className="overflow-hidden rounded-md shadow-[0_2px_4px_rgba(0,0,0,.06),0_30px_70px_-28px_rgba(0,0,0,.4)] dark:shadow-[0_0_0_1px_var(--border)]">
        <Post
          design={d}
          slide={slide}
          editable
          pinned={pinned}
          onSlotFocus={setPinned}
          onImage={() => setCropping(true)}
          onEdit={(path, value) => change((x) => withSlot(x, path, value))}
          placeholders={placeholders}
        />
      </div>
      {/* Outlines on the slots a warning is about, and the app zones they run into. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {warnings.map((w) =>
          w.zone ? (
            <div
              key={`${w.id}-z`}
              className="absolute bg-[repeating-linear-gradient(135deg,rgba(196,43,28,.16)_0_6px,transparent_6px_12px)]"
              style={{ left: w.zone.x * scale, top: w.zone.y * scale, width: w.zone.width * scale, height: w.zone.height * scale }}
            />
          ) : null
        )}
        {warnings.map((w) =>
          w.rect ? (
            <div
              key={w.id}
              className="absolute rounded-[3px] outline-2 outline-offset-2 outline-[#E8850C] outline-dashed"
              style={{ left: w.rect.x * scale, top: w.rect.y * scale, width: w.rect.w * scale, height: w.rect.h * scale }}
            />
          ) : null
        )}
      </div>
      {!phone ? <WarningList warnings={warnings} onFix={onFix} className="absolute top-0 left-[calc(100%+20px)] w-[260px]" /> : null}
    </div>
  )

  const statusLine = (
    <span className="flex min-w-0 items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground" aria-live="polite">
      {status === "saving" ? <Loader2 className="size-3.5 shrink-0 animate-spin" /> : null}
      {status === "saved" ? <Check className="size-3.5 shrink-0 text-[#0C7D4D]" /> : null}
      {status === "error" || status === "conflict" ? <TriangleAlert className="size-3.5 shrink-0 text-[#9A5200]" /> : null}
      <span className="truncate">{phone && status === "new" ? t("save.newShort") : t(`save.${status}`)}</span>
      {status === "error" ? (
        <Button size="xs" variant="outline" onClick={() => void save(false)}>
          {t("save.retry")}
        </Button>
      ) : null}
      {status === "conflict" ? (
        <Button size="xs" variant="outline" onClick={() => void save(true)}>
          {t("save.keepMine")}
        </Button>
      ) : null}
    </span>
  )

  return (
    <TooltipProvider delayDuration={400}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={d.name || t("focus.untitled")}
        className={cn(
          "z-30 grid grid-rows-[56px_minmax(0,1fr)_auto]",
          phone ? "fixed inset-0 z-50 grid-rows-[52px_minmax(0,1fr)_auto] bg-background" : "absolute inset-0"
        )}
      >
        {!phone ? (
          <div
            className="absolute inset-0 bg-[color-mix(in_oklch,var(--background)_88%,transparent)] backdrop-blur-[10px] animate-in fade-in-0 duration-200 motion-reduce:animate-none"
            onClick={() => void requestClose()}
          />
        ) : null}

        {/* Top row: back, the name, where the edits go. */}
        <div className="relative flex min-w-0 items-center gap-2 px-2 pt-2 md:px-4 md:pt-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t("focus.back")} onClick={view === "all" ? () => setView("one") : () => void requestClose()}>
                <ArrowLeft />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Esc</TooltipContent>
          </Tooltip>
          <input
            aria-label={t("focus.name")}
            placeholder={t("focus.untitled")}
            value={d.name}
            onChange={(e) => change((x) => ({ ...x, name: e.target.value }))}
            className="h-8 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-sm font-semibold outline-none transition-colors duration-150 hover:bg-muted focus:border-border focus:bg-background md:w-72 md:flex-none"
          />
          {!phone && view === "one" ? (
            <span className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground lg:inline-flex">
              <Pencil className="size-3" />
              {t("focus.hint")}
            </span>
          ) : null}
          <span className="ml-auto flex max-w-[45%] min-w-0 justify-end pr-1 md:pr-2">{statusLine}</span>
        </div>

        {/* The post, or every size. */}
        <div ref={view === "one" ? stageRef : undefined} className="relative min-h-0">
          {view === "all" && f.id === BLOG_COVER_ID ? (
            <CoverCrops design={d} onBack={() => setView("one")} />
          ) : view === "all" ? (
            <AllSizes
              design={d}
              slide={slide}
              onBack={() => setView("one")}
              onOpen={(id) => {
                change((x) => ({ ...x, format: id }))
                setView("one")
              }}
            />
          ) : (
            <div
              className={cn(
                "flex h-full flex-col items-center",
                phone ? "justify-center gap-3 overflow-y-auto px-3 py-3" : "justify-center"
              )}
            >
              {stage.w > 0 ? <div className="animate-in fade-in-0 zoom-in-[0.97] duration-200 motion-reduce:animate-none">{post}</div> : null}
              {phone ? (
                <>
                  <WarningList warnings={warnings} onFix={onFix} className="w-full" />
                  {warnings.length === 0 ? <p className="text-xs text-muted-foreground">{touch ? t("focus.hintTouch") : t("focus.hint")}</p> : null}
                </>
              ) : null}
            </div>
          )}
        </div>

        {/* Desktop: the floating toolbar. Phone: four tabs and their sheets. */}
        {!phone ? (
          view === "one" ? (
            <div className="relative flex justify-center px-4 pt-3 pb-5">
              <Toolbar
                design={d}
                slide={slide}
                setSlide={setSlide}
                uploads={uploads}
                onUpload={onUpload}
                change={change}
                setStyle={setStyle}
                captions={captions}
                addText={addText}
                onCheckAll={() => setView("all")}
                onCrop={() => setCropping(true)}
                onUse={cover ? () => void attachCover() : undefined}
                using={using}
                linkSource={linkSource}
              />
            </div>
          ) : (
            <div />
          )
        ) : (
          <nav className="grid grid-cols-4 border-t bg-background pb-[env(safe-area-inset-bottom)]">
            {(
              [
                ["format", isCoverTemplate(d.template) ? <LayoutTemplate key="i" /> : <Crop key="i" />, isCoverTemplate(d.template) ? t("toolbar.template") : t("toolbar.format")],
                ["style", <PaletteIcon key="i" />, t("toolbar.style")],
                isCoverTemplate(d.template) ? ["crops", <Crop key="i" />, t("cover.check")] : ["caption", <MessageSquare key="i" />, t("toolbar.caption")],
                cover ? ["use", using ? <Loader2 key="i" className="animate-spin" /> : <ImagePlus key="i" />, t("cover.useShort")] : ["export", <Download key="i" />, t("toolbar.export")],
              ] as [PhoneTab, ReactNode, string][]
            ).map(([id, icon, label]) => (
              <button
                key={id}
                type="button"
                disabled={id === "use" && using}
                onClick={() => {
                  if (id === "use") void attachCover()
                  else if (id === "crops") setView(view === "all" ? "one" : "all")
                  else setSheet(id)
                }}
                className={cn(
                  "grid h-14 place-items-center content-center gap-0.5 text-[11px] text-muted-foreground transition-colors active:bg-muted [&_svg]:size-5",
                  (id === "export" || id === "use") && "font-semibold text-foreground"
                )}
              >
                {icon}
                <span className="max-w-full truncate px-1">{label}</span>
              </button>
            ))}
          </nav>
        )}

        {phone ? (
          <PhoneSheets
            onCrop={() => {
              setSheet(null)
              setCropping(true)
            }}
            sheet={sheet}
            setSheet={setSheet}
            design={d}
            slide={slide}
            setSlide={setSlide}
            uploads={uploads}
            onUpload={onUpload}
            change={change}
            setStyle={setStyle}
            captions={captions}
            addText={(p) => {
              setSheet(null)
              setTimeout(() => addText(p), 250)
            }}
            linkSource={linkSource}
          />
        ) : null}

        {cropping && d.style.image ? (
          <ImageEditor
            src={d.style.image}
            frame={d.style.frame}
            crop={d.style.crop}
            onCancel={() => setCropping(false)}
            onDone={(crop) => {
              setStyle({ crop })
              setCropping(false)
            }}
          />
        ) : null}

        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("save.leaveTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("save.leaveBody")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("focus.stay")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => onClose(savedRef.current !== null)}>{t("focus.leave")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  )
}

/* ------------------------------------------------------------------ */
/* Desktop toolbar                                                     */
/* ------------------------------------------------------------------ */

interface ControlProps {
  design: Design
  slide: number
  setSlide: (n: number) => void
  uploads: string[]
  onUpload: (src: string) => void
  change: (fn: (x: Design) => Design) => void
  setStyle: (patch: Partial<DesignStyle>) => void
  captions: CaptionBook
  addText: (part: "eyebrow" | "sub") => void
  /** The design's tracked link source, for the export panel. */
  linkSource?: LinkSource
}

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function Sep() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
}

/** The cover looks a brand can take (No brand: the title alone). */
const coverTemplatesFor = (brand: StudioBrand) => COVER_TEMPLATES.filter((id) => TEMPLATES[id].brands.includes(brand))

function BrandMenu({ design, change, captions, trigger }: Pick<ControlProps, "design" | "change" | "captions"> & { trigger: ReactNode }) {
  const brandName = useBrandName()
  const { retitle } = useDesignName()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuRadioGroup value={design.brand} onValueChange={(b) => change((x) => (x.brand === b ? x : retitle(x, rebrand(x, b as StudioBrand, captions))))}>
          {STUDIO_BRANDS.map((b) => (
            <Fragment key={b}>
              {b === NO_BRAND ? <DropdownMenuSeparator /> : null}
              <DropdownMenuRadioItem value={b} className="gap-2">
                <LogoTile brand={b} size={20} className={b === NO_BRAND ? "text-muted-foreground" : undefined} />
                {brandName(b)}
              </DropdownMenuRadioItem>
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function FormatMenu({ design, change }: Pick<ControlProps, "design" | "change">) {
  const t = useTranslations("studio")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9" aria-label={`${t("toolbar.size")}: ${t(`formats.${design.format}`)}`}>
          <FormatIcon format={design.format} />
          <span>{t(`formats.${design.format}`)}</span>
          <ChevronDown className="size-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-72">
        <DropdownMenuRadioGroup value={design.format} onValueChange={(id) => change((x) => ({ ...x, format: id }))}>
          {formatsFor(design.template).map((id) => {
            const f = getStudioFormat(id)
            return (
              <DropdownMenuRadioItem key={id} value={id} className="gap-2">
                <FormatIcon format={id} max={16} />
                <span className="flex-1">{t(`formats.${id}`)}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {f.width} × {f.height}
                </span>
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The cover templates, for a blog cover (one size, three looks). */
function TemplateMenu({ design, change }: Pick<ControlProps, "design" | "change">) {
  const t = useTranslations("studio")
  const { retitle } = useDesignName()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9" aria-label={`${t("toolbar.template")}: ${t(`templates.${design.template}`)}`}>
          <LayoutTemplate />
          <span>{t(`templates.${design.template}`)}</span>
          <ChevronDown className="size-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuRadioGroup value={design.template} onValueChange={(id) => change((x) => retitle(x, withTemplate(x, id as Design["template"])))}>
          {coverTemplatesFor(design.brand).map((id) => (
            <DropdownMenuRadioItem key={id} value={id}>
              {t(`templates.${id}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Slides({ slide, setSlide, className }: { slide: number; setSlide: (n: number) => void; className?: string }) {
  const t = useTranslations("studio.toolbar")
  return (
    <div role="radiogroup" className={cn("flex gap-1", className)}>
      {[0, 1, 2].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={slide === i}
          aria-label={t("slide", { n: i + 1 })}
          onClick={() => setSlide(i)}
          className={cn(
            "h-9 w-8 rounded-lg text-xs tabular-nums transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            slide === i ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" : "text-muted-foreground hover:bg-muted"
          )}
        >
          {i + 1}
        </button>
      ))}
    </div>
  )
}

function logoPosition(design: Design) {
  return design.style.logo === "auto" ? formatLogoPosition(getStudioFormat(design.format)) : design.style.logo
}

function canAddText(design: Design) {
  return !design.slides && design.template !== "terminal" && design.template !== "coverMark"
}

function Toolbar(props: ControlProps & { onCheckAll: () => void; onCrop: () => void; onUse?: () => void; using?: boolean }) {
  const { design: d, slide, setSlide, uploads, onUpload, change, setStyle, captions, addText, onCheckAll, onCrop, onUse, using, linkSource } = props
  const t = useTranslations("studio")
  const brandName = useBrandName()
  const pos = logoPosition(d)
  return (
    <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-[14px] bg-background p-1.5 shadow-[0_0_0_1px_var(--border),0_14px_40px_-16px_rgba(0,0,0,.35)] animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
      <BrandMenu
        design={d}
        change={change}
        captions={captions}
        trigger={
          <Button variant="ghost" className="h-9" aria-label={`${t("toolbar.brand")}: ${brandName(d.brand)}`}>
            <LogoTile brand={d.brand} size={22} className={isProductBrand(d.brand) ? undefined : "text-muted-foreground"} />
            <ChevronDown className="size-3 opacity-60" />
          </Button>
        }
      />
      {isCoverTemplate(d.template) ? <TemplateMenu design={d} change={change} /> : <FormatMenu design={d} change={change} />}
      {d.slides ? (
        <>
          <Sep />
          <Slides slide={slide} setSlide={setSlide} />
        </>
      ) : null}
      <Sep />
      <BackgroundSwatches design={d} onChange={(c) => setStyle({ ...c, subStrong: false })} />
      {/* No brand may take any brand's colours: the full set, grouped per brand. */}
      {isProductBrand(d.brand) ? null : (
        <Popover>
          <Tip label={t("toolbar.moreColours")}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon-lg" aria-label={t("toolbar.moreColours")}>
                <PaletteIcon />
              </Button>
            </PopoverTrigger>
          </Tip>
          <PopoverContent side="top" className="w-auto">
            <div className="text-xs font-medium text-muted-foreground">{t("toolbar.background")}</div>
            <BackgroundPicker design={d} onChange={(c) => setStyle({ ...c, subStrong: false })} />
          </PopoverContent>
        </Popover>
      )}
      <Popover>
        <Tip label={t("toolbar.pattern")}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon-lg" aria-label={t("toolbar.pattern")}>
              <Hash />
            </Button>
          </PopoverTrigger>
        </Tip>
        <PopoverContent side="top" className={isProductBrand(d.brand) ? "w-64" : "max-h-[min(70svh,480px)] w-80 overflow-y-auto"}>
          <div className="text-xs font-medium text-muted-foreground">{t("toolbar.pattern")}</div>
          <PatternGrid design={d} onChange={(pattern) => setStyle({ pattern })} />
        </PopoverContent>
      </Popover>
      {hasVisual(d.template) ? (
        <Popover>
          <Tip label={t("toolbar.visual")}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon-lg" aria-label={t("toolbar.visual")}>
                <ImageIcon />
              </Button>
            </PopoverTrigger>
          </Tip>
          <PopoverContent side="top" className="w-72">
            <div className="text-xs font-medium text-muted-foreground">{t("toolbar.visual")}</div>
            <VisualGrid
              design={d}
              uploads={uploads}
              onUpload={onUpload}
              onChange={(visual, image) => setStyle(image === undefined ? { visual } : { visual, image, crop: image === d.style.image ? d.style.crop : null })}
            />
          </PopoverContent>
        </Popover>
      ) : null}
      {/* The uploaded picture: its crop, and the frame it sits in. */}
      {hasVisual(d.template) && d.style.visual === "upload" && d.style.image ? (
        <>
          <Tip label={t("image.crop")}>
            <Button variant="ghost" size="icon-lg" aria-label={t("image.crop")} onClick={onCrop}>
              <Crop />
            </Button>
          </Tip>
          <Popover>
            <Tip label={t("image.frame")}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon-lg" aria-label={t("image.frame")}>
                  <AppWindow />
                </Button>
              </PopoverTrigger>
            </Tip>
            <PopoverContent side="top" className="w-[340px]">
              <div className="text-xs font-medium text-muted-foreground">{t("image.frame")}</div>
              <FramePicker design={d} onChange={(frame) => setStyle({ frame, crop: cropForFrame(d.style.crop, frame) })} />
            </PopoverContent>
          </Popover>
        </>
      ) : null}
      {/* No brand has no logo to move. */}
      {isProductBrand(d.brand) ? (
        <Tip label={pos === "top" ? t("toolbar.logoToBottom") : t("toolbar.logoToTop")}>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={pos === "top" ? t("toolbar.logoToBottom") : t("toolbar.logoToTop")}
            onClick={() => setStyle({ logo: pos === "top" ? "bottom" : "top" })}
          >
            {pos === "top" ? <ArrowDownToLine /> : <ArrowUpToLine />}
          </Button>
        </Tip>
      ) : null}
      {canAddText(d) ? <AddTextMenu design={d} addText={addText} /> : null}
      <Sep />
      <Popover>
        {onUse ? (
          <Tip label={t("toolbar.export")}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon-lg" aria-label={t("toolbar.export")}>
                <Download />
              </Button>
            </PopoverTrigger>
          </Tip>
        ) : (
          <PopoverTrigger asChild>
            <Button className="h-9">
              <Download />
              {t("toolbar.export")}
            </Button>
          </PopoverTrigger>
        )}
        <PopoverContent side="top" align="end" className="w-[340px]">
          <ExportPanel design={d} onCheckAll={onCheckAll} onCaption={(caption) => change((x) => ({ ...x, caption }))} linkSource={linkSource} />
        </PopoverContent>
      </Popover>
      {onUse ? (
        <Button className="h-9" onClick={onUse} disabled={using} aria-live="polite">
          {using ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          {using ? t("cover.using") : t("cover.use")}
        </Button>
      ) : null}
    </div>
  )
}

function AddTextMenu({ design, addText, trigger }: { design: Design; addText: (p: "eyebrow" | "sub") => void; trigger?: ReactNode }) {
  const t = useTranslations("studio.toolbar")
  const items: ["eyebrow" | "sub", string][] = [
    ["eyebrow", t("addEyebrow")],
    ["sub", t("addSub")],
  ]
  const available = items.filter(([k]) => !(k === "eyebrow" && design.template === "statement"))
  return (
    <DropdownMenu>
      {trigger ? (
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      ) : (
        <Tip label={t("addText")}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-lg" aria-label={t("addText")}>
              <Type />
            </Button>
          </DropdownMenuTrigger>
        </Tip>
      )}
      <DropdownMenuContent side="top" align="start" className="w-48" onCloseAutoFocus={(e) => e.preventDefault()}>
        {available.map(([k, label]) => {
          const has = Boolean(design.slots[k])
          return (
            <DropdownMenuItem key={k} disabled={has} onSelect={() => addText(k)}>
              {has ? <Check /> : <Plus />}
              {label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ------------------------------------------------------------------ */
/* Phone sheets                                                        */
/* ------------------------------------------------------------------ */

function PhoneSheets({
  sheet,
  setSheet,
  ...props
}: ControlProps & {
  onCrop: () => void
  sheet: null | "format" | "style" | "caption" | "export"
  setSheet: (s: null | "format" | "style" | "caption" | "export") => void
}) {
  const t = useTranslations("studio")
  const { design: d, change, setStyle, captions } = props
  const brandName = useBrandName()
  const { retitle } = useDesignName()
  const titles = { format: isCoverTemplate(d.template) ? t("toolbar.template") : t("toolbar.format"), style: t("toolbar.style"), caption: t("toolbar.caption"), export: t("toolbar.export") }
  const pos = logoPosition(d)
  return (
    <Drawer open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)}>
      <DrawerContent className="max-h-[85svh]">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle>{sheet ? titles[sheet] : ""}</DrawerTitle>
        </DrawerHeader>
        <div className="overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {sheet === "format" && isCoverTemplate(d.template) ? (
            <div className="flex flex-col gap-1" role="radiogroup" aria-label={t("toolbar.template")}>
              {coverTemplatesFor(d.brand).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={d.template === id}
                  onClick={() => {
                    change((x) => retitle(x, withTemplate(x, id)))
                    setSheet(null)
                  }}
                  className="flex h-11 items-center gap-3 rounded-lg px-2 text-left text-sm active:bg-muted"
                >
                  <span className="flex-1">{t(`templates.${id}`)}</span>
                  <Check className={cn("size-4", d.template !== id && "invisible")} />
                </button>
              ))}
            </div>
          ) : sheet === "format" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1" role="radiogroup" aria-label={t("toolbar.size")}>
                {formatsFor(d.template).map((id) => {
                  const f = getStudioFormat(id)
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={d.format === id}
                      onClick={() => {
                        change((x) => ({ ...x, format: id }))
                        setSheet(null)
                      }}
                      className="flex h-11 items-center gap-3 rounded-lg px-2 text-left text-sm active:bg-muted"
                    >
                      <FormatIcon format={id} max={18} />
                      <span className="flex-1">{t(`formats.${id}`)}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {f.width} × {f.height}
                      </span>
                      <Check className={cn("size-4", d.format !== id && "invisible")} />
                    </button>
                  )
                })}
              </div>
              {d.slides ? <Slides slide={props.slide} setSlide={props.setSlide} /> : null}
            </div>
          ) : null}
          {sheet === "style" ? (
            <div className="flex flex-col gap-5">
              <Field label={t("toolbar.brand")}>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {STUDIO_BRANDS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      role="radio"
                      aria-checked={d.brand === b}
                      aria-label={brandName(b)}
                      onClick={() => change((x) => (x.brand === b ? x : retitle(x, rebrand(x, b, captions))))}
                      className={cn("grid size-11 place-items-center rounded-xl border", d.brand === b && "border-blue-600 ring-1 ring-blue-600")}
                    >
                      <LogoTile brand={b} size={26} className={b === NO_BRAND ? "text-muted-foreground" : undefined} />
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t("toolbar.background")}>
                {isProductBrand(d.brand) ? (
                  <BackgroundSwatches design={d} size={36} onChange={(c) => setStyle({ ...c, subStrong: false })} />
                ) : (
                  <BackgroundPicker design={d} size={30} onChange={(c) => setStyle({ ...c, subStrong: false })} />
                )}
              </Field>
              <Field label={t("toolbar.pattern")}>
                <PatternGrid design={d} onChange={(pattern) => setStyle({ pattern })} />
              </Field>
              {hasVisual(d.template) ? (
                <Field label={t("toolbar.visual")}>
                  <VisualGrid
                    design={d}
                    uploads={props.uploads}
                    onUpload={props.onUpload}
                    onChange={(visual, image) => setStyle(image === undefined ? { visual } : { visual, image, crop: image === d.style.image ? d.style.crop : null })}
                  />
                </Field>
              ) : null}
              {hasVisual(d.template) && d.style.visual === "upload" && d.style.image ? (
                <Field label={t("image.frame")}>
                  <FramePicker design={d} onChange={(frame) => setStyle({ frame, crop: cropForFrame(d.style.crop, frame) })} />
                  <Button variant="outline" className="h-10" onClick={props.onCrop}>
                    <Crop />
                    {t("image.crop")}
                  </Button>
                </Field>
              ) : null}
              {isProductBrand(d.brand) ? (
              <Field label={t("toolbar.logo")}>
                <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                  {(["top", "bottom"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={pos === p}
                      onClick={() => setStyle({ logo: p })}
                      className={cn("h-9 rounded-md text-sm", pos === p ? "bg-background font-medium shadow-sm" : "text-muted-foreground")}
                    >
                      {t(`toolbar.${p}`)}
                    </button>
                  ))}
                </div>
              </Field>
              ) : null}
              {canAddText(d) ? (
                <Field label={t("toolbar.text")}>
                  <div className="grid grid-cols-2 gap-2">
                    {(["eyebrow", "sub"] as const)
                      .filter((k) => !(k === "eyebrow" && d.template === "statement"))
                      .map((k) => (
                        <Button key={k} variant="outline" className="h-10" disabled={Boolean(d.slots[k])} onClick={() => props.addText(k)}>
                          {d.slots[k] ? <Check /> : <Plus />}
                          {k === "eyebrow" ? t("toolbar.addEyebrow") : t("toolbar.addSub")}
                        </Button>
                      ))}
                  </div>
                </Field>
              ) : null}
            </div>
          ) : null}
          {sheet === "caption" ? <CaptionBox caption={d.caption} onChange={(caption) => change((x) => ({ ...x, caption }))} /> : null}
          {sheet === "export" ? <ExportPanel design={d} onCaption={(caption) => change((x) => ({ ...x, caption }))} linkSource={props.linkSource} /> : null}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      {children}
    </div>
  )
}
