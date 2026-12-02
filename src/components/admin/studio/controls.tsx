"use client"

import { useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ImageOff, Layers, Loader2, Upload } from "lucide-react"
import { toast } from "sonner"

import { backgroundHex, paletteOf } from "@/lib/brand/studio/palette"
import { backgroundsOf, patternsOf, type Design, type DesignStyle } from "@/lib/brand/studio/templates"
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/upload"
import { cn } from "@/lib/utils"

import { patternUri } from "./post"
import { Swatch } from "./ui"

/* The design's style controls, shared by the desktop toolbar's popovers and
 * the phone's sheets. */

export function BackgroundSwatches({ design, onChange, size = 22 }: { design: Design; onChange: (bg: DesignStyle["bg"]) => void; size?: number }) {
  const t = useTranslations("studio")
  return (
    <div role="radiogroup" aria-label={t("toolbar.background")} className="flex items-center gap-1.5 px-1">
      {backgroundsOf(design.brand).map((bg) => (
        <Swatch
          key={bg}
          color={backgroundHex(design.brand, bg)}
          pressed={design.style.bg === bg}
          label={t(`backgrounds.${bg}`)}
          title={t(`backgrounds.${bg}`)}
          size={size}
          onClick={() => onChange(bg)}
        />
      ))}
    </div>
  )
}

export function PatternGrid({ design, onChange }: { design: Design; onChange: (id: string | null) => void }) {
  const t = useTranslations("studio.toolbar")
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
  return (
    <div role="radiogroup" aria-label={t("pattern")} className="grid grid-cols-4 gap-2">
      {tile(null, t("noPattern"), { background: pal.bg })}
      {patternsOf(design.brand).map((p) =>
        tile(p.id, p.name, {
          backgroundColor: pal.bg,
          backgroundImage: `url("${patternUri(p.id, variant)}")`,
          backgroundSize: `${Math.round(p.tile.width * 0.3)}px ${Math.round(p.tile.height * 0.3)}px`,
        })
      )}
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
      toast.error(t("upload.type"))
      return
    }
    setUploading(true)
    try {
      const blob = await readImage(file)
      if (blob.size > MAX_UPLOAD_BYTES) {
        toast.error(t("upload.tooLarge", { max: MAX_UPLOAD_LABEL }))
        return
      }
      const src = await uploadImage(blob)
      onUpload(src)
      onChange("upload", src)
    } catch {
      toast.error(t("upload.failed"))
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
