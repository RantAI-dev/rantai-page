"use client"

import { useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ImageOff, Layers, Loader2, Upload } from "lucide-react"

import { NO_BRAND, isProductBrand, type StudioBrand, type StudioPattern } from "@/lib/brand/studio/brands"
import { FRAMES, type ImageFrame } from "@/lib/brand/studio/image"
import { backgroundHex, colourSource, paletteOf } from "@/lib/brand/studio/palette"
import { BACKGROUNDS, BRAND_ORDER, patternsOf, type Background, type Design, type DesignStyle } from "@/lib/brand/studio/templates"
import type { BrandId } from "@/lib/brand/tokens"
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/upload"
import { cn } from "@/lib/utils"

import { patternUri } from "./post"
import { Swatch, useBrandName } from "./ui"
import { studioToast } from "./toast"

/* The design's style controls, shared by the desktop toolbar's popovers and
 * the phone's sheets. */

/** A background choice: one of five, from the design's brand or (No brand) the brand it borrows from. */
export type BackgroundChoice = Pick<DesignStyle, "bg" | "palette">

/** The swatch's name: "Light", or "Claw · Light" when No brand borrows it. */
function useBackgroundLabel() {
  const t = useTranslations("studio")
  const brandName = useBrandName()
  return (source: StudioBrand, bg: Background, withBrand = false) => {
    const name = bg === "accent" && !isProductBrand(source) ? t("backgrounds.graphite") : t(`backgrounds.${bg}`)
    return withBrand && isProductBrand(source) ? `${brandName(source).replace(/^RantAI (?=\S)/, "")} · ${name}` : name
  }
}

/** The five backgrounds of the colours the design draws with, as one row of swatches. */
export function BackgroundSwatches({ design, onChange, size = 22 }: { design: Design; onChange: (c: BackgroundChoice) => void; size?: number }) {
  const t = useTranslations("studio")
  const label = useBackgroundLabel()
  const source = colourSource(design)
  return (
    <div role="radiogroup" aria-label={t("toolbar.background")} className="flex items-center gap-1.5 px-1">
      {BACKGROUNDS.map((bg) => (
        <Swatch
          key={bg}
          color={backgroundHex(source, bg)}
          pressed={design.style.bg === bg}
          label={label(source, bg, !isProductBrand(design.brand))}
          title={label(source, bg, !isProductBrand(design.brand))}
          size={size}
          onClick={() => onChange({ bg, palette: design.style.palette })}
        />
      ))}
    </div>
  )
}

/**
 * Every background No brand may take: the neutral greys first, then each
 * brand's five, one labelled row per brand so the colours stay easy to scan.
 */
export function BackgroundPicker({ design, onChange, size = 24 }: { design: Design; onChange: (c: BackgroundChoice) => void; size?: number }) {
  const t = useTranslations("studio")
  const brandName = useBrandName()
  const label = useBackgroundLabel()
  const groups: (BrandId | null)[] = [null, ...BRAND_ORDER]
  return (
    <div role="radiogroup" aria-label={t("toolbar.background")} className="flex flex-col gap-2.5">
      {groups.map((palette) => {
        const source: StudioBrand = palette ?? design.brand
        return (
          <div key={palette ?? "neutral"} className="flex items-center gap-3">
            <span className="w-[4.75rem] shrink-0 truncate text-xs text-muted-foreground">
              {palette ? brandName(palette).replace(/^RantAI (?=\S)/, "") : t("toolbar.neutral")}
            </span>
            <div className="flex items-center gap-1.5">
              {BACKGROUNDS.map((bg) => (
                <Swatch
                  key={bg}
                  color={backgroundHex(source, bg)}
                  pressed={design.style.palette === palette && design.style.bg === bg}
                  label={label(source, bg, true)}
                  title={label(source, bg, true)}
                  size={size}
                  onClick={() => onChange({ bg, palette })}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The patterns, as previews on the design's own background. No brand sees
 * every brand's, grouped per brand under the neutral ones.
 */
export function PatternGrid({ design, onChange }: { design: Design; onChange: (id: string | null) => void }) {
  const t = useTranslations("studio.toolbar")
  const brandName = useBrandName()
  const pal = paletteOf(design)
  const variant = pal.dark ? "dark" : "light"
  const tile = (id: string | null, label: string, style: React.CSSProperties) => (
    <button
      key={id ?? "none"}
      type="button"
      role="radio"
      aria-checked={design.style.pattern === id}
      aria-label={label}
      title={label}
      onClick={() => onChange(id)}
      className={cn(
        "aspect-square rounded-lg ring-1 ring-black/10 transition-shadow duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:ring-white/15",
        design.style.pattern === id && "ring-2 ring-blue-600 dark:ring-blue-400"
      )}
      style={style}
    />
  )
  const preview = (p: StudioPattern, scale = 0.3) =>
    tile(p.id, p.name, {
      backgroundColor: pal.bg,
      backgroundImage: `url("${patternUri(p.id, variant)}")`,
      backgroundSize: `${Math.round(p.tile.width * scale)}px ${Math.round(p.tile.height * scale)}px`,
    })
  const all = patternsOf(design.brand)
  if (isProductBrand(design.brand)) {
    return (
      <div role="radiogroup" aria-label={t("pattern")} className="grid grid-cols-4 gap-2">
        {tile(null, t("noPattern"), { background: pal.bg })}
        {all.map((p) => preview(p))}
      </div>
    )
  }
  const groups: [string, string, readonly StudioPattern[]][] = [
    ["neutral", t("neutral"), all.filter((p) => p.brand === NO_BRAND)],
    ...BRAND_ORDER.map((b): [string, string, readonly StudioPattern[]] => [b, brandName(b).replace(/^RantAI (?=\S)/, ""), all.filter((p) => p.brand === b)]),
  ]
  return (
    <div role="radiogroup" aria-label={t("pattern")} className="flex flex-col gap-3">
      {groups.map(([key, name, list]) => (
        <div key={key} className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">{name}</span>
          <div className="grid grid-cols-6 gap-1.5">
            {key === "neutral" ? tile(null, t("noPattern"), { background: pal.bg }) : null}
            {list.map((p) => preview(p, 0.22))}
          </div>
        </div>
      ))}
    </div>
  )
}

const MAX_SIDE = 2160
const TYPES = ["image/png", "image/jpeg", "image/webp"]

const toBlob = (c: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, quality))

/**
 * An image file made ready to upload: no larger than 2160 px on its long
 * side, as WebP (PNG where the browser can't write WebP), or JPEG when that
 * would still pass the upload limit's 2 MB.
 */
export async function readImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement("canvas")
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height)
    const webp = await toBlob(c, "image/webp", 0.9)
    if (webp && webp.size < MAX_UPLOAD_BYTES * 0.95) return webp
    const jpeg = await toBlob(c, "image/jpeg", 0.88)
    if (!jpeg) throw new Error("encode")
    return jpeg
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Uploads an image to Blob (`brand/uploads/` for a design's images,
 * `thumbnails/` for a blog cover) and answers its URL. */
export async function uploadImage(blob: Blob, folder: "brand/uploads" | "thumbnails" = "brand/uploads", name?: string): Promise<string> {
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg"
  const form = new FormData()
  form.append("file", new File([blob], name ?? `studio-${Date.now()}.${ext}`, { type: blob.type }))
  form.append("folder", folder)
  const res = await fetch("/api/admin/upload", { method: "POST", body: form })
  if (!res.ok) throw new Error(`upload ${res.status}`)
  const { url } = (await res.json()) as { url?: string }
  if (!url) throw new Error("upload")
  return url
}

export function VisualGrid({
  design,
  uploads,
  onChange,
  onUpload,
}: {
  design: Design
  uploads: string[]
  onChange: (visual: DesignStyle["visual"], image?: string | null) => void
  onUpload: (src: string) => void
}) {
  const t = useTranslations("studio")
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const v = design.style.visual
  // The design's own image first, so a reopened design shows what it uses.
  const images = [...new Set([...(design.style.image ? [design.style.image] : []), ...uploads])]
  const option = (key: string, pressed: boolean, label: string, content: ReactNode, onClick: () => void) => (
    <button
      key={key}
      type="button"
      role="radio"
      aria-checked={pressed}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid aspect-[1.2] place-items-center content-center gap-1 overflow-hidden rounded-lg border bg-background text-[11px] text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed && "border-blue-600 ring-1 ring-blue-600 dark:border-blue-400 dark:ring-blue-400"
      )}
    >
      {content}
    </button>
  )
  async function pick(file: File | undefined) {
    if (!file) return
    if (!TYPES.includes(file.type)) {
      studioToast.error(t("upload.type"))
      return
    }
    setUploading(true)
    try {
      const blob = await readImage(file)
      if (blob.size > MAX_UPLOAD_BYTES) {
        studioToast.error(t("upload.tooLarge", { max: MAX_UPLOAD_LABEL }))
        return
      }
      const src = await uploadImage(blob)
      onUpload(src)
      onChange("upload", src)
    } catch {
      studioToast.error(t("upload.failed"))
    } finally {
      setUploading(false)
    }
  }
  return (
    <div role="radiogroup" aria-label={t("toolbar.visual")} className="grid grid-cols-3 gap-2">
      {option("mock", v === "mock", t("toolbar.visualMock"), <><Layers className="size-4" />{t("toolbar.visualMock")}</>, () => onChange("mock"))}
      {images.map((src, i) =>
        option(
          `u${i}`,
          v === "upload" && design.style.image === src,
          t("toolbar.visualUploaded"),
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover object-top-left" />,
          () => onChange("upload", src)
        )
      )}
      <button
        type="button"
        aria-label={t("toolbar.visualUpload")}
        aria-busy={uploading}
        disabled={uploading}
        onClick={() => input.current?.click()}
        className="grid aspect-[1.2] place-items-center content-center gap-1 overflow-hidden rounded-lg border border-dashed bg-background text-[11px] text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {uploading ? t("upload.uploading") : t("toolbar.visualUpload")}
      </button>
      {option("none", v === "none", t("toolbar.visualNone"), <><ImageOff className="size-4" />{t("toolbar.visualNone")}</>, () => onChange("none"))}
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ""
        }}
      />
    </div>
  )
}

/** The frames an uploaded picture can sit in, each drawn small with the picture itself. */
export function FramePicker({ design, onChange }: { design: Design; onChange: (frame: ImageFrame) => void }) {
  const t = useTranslations("studio.image")
  const src = design.style.image
  const pic = (className: string, extra?: React.CSSProperties) => (
    <span
      className={cn("block bg-muted bg-cover bg-top-left", className)}
      style={{ ...(src ? { backgroundImage: `url("${src}")` } : {}), ...extra }}
    />
  )
  const drawings: Record<ImageFrame, ReactNode> = {
    browser: (
      <span className="block w-[46px] overflow-hidden rounded-[3px] bg-white shadow-[0_1px_3px_rgba(0,0,0,.25)]">
        <span className="flex h-[7px] items-center gap-[2px] bg-[#DFE1E5] px-[3px]">
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <span key={c} className="size-[3px] rounded-full" style={{ background: c }} />
          ))}
        </span>
        {pic("h-[26px]")}
      </span>
    ),
    window: (
      <span className="block w-[46px] overflow-hidden rounded-[4px] bg-[#ECECEC] shadow-[0_1px_3px_rgba(0,0,0,.25)]">
        <span className="flex h-[5px] items-center gap-[2px] px-[3px]">
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <span key={c} className="size-[2.5px] rounded-full" style={{ background: c }} />
          ))}
        </span>
        {pic("h-[27px]")}
      </span>
    ),
    phone: (
      <span className="relative block rounded-[6px] bg-[#0E0E10] p-[2px] shadow-[0_1px_3px_rgba(0,0,0,.25)]">
        {pic("h-[34px] w-[16px] rounded-[4px]", { backgroundPosition: "top center" })}
        <span className="absolute top-[4px] left-1/2 h-[2px] w-[6px] -translate-x-1/2 rounded-full bg-black" />
      </span>
    ),
    card: pic("h-[30px] w-[46px] rounded-[5px] shadow-[0_2px_6px_rgba(0,0,0,.25)]"),
    none: pic("h-[30px] w-[46px]"),
  }
  return (
    <div role="radiogroup" aria-label={t("frame")} className="grid grid-cols-5 gap-1.5">
      {FRAMES.map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={design.style.frame === f}
          onClick={() => onChange(f)}
          className={cn(
            "flex flex-col items-center gap-1 rounded-lg p-1 text-[11px] text-muted-foreground outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            design.style.frame === f && "bg-brand-1/15 font-medium text-[#0A5A94] hover:bg-brand-1/20 dark:text-[#A5D7FB]"
          )}
        >
          <span className="grid h-11 w-full place-items-center">{drawings[f]}</span>
          <span className="w-full truncate text-center">{t(`frames.${f}`)}</span>
        </button>
      ))}
    </div>
  )
}
