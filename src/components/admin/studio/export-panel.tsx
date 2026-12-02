"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Check, Copy, Download, Images, LayoutGrid, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { BLOG_COVER_ID, getStudioFormat } from "@/lib/brand/studio/formats"
import { exportFormats, type Caption, type Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { canShareImages, downloadBlob, fileBase, renderFiles, shareFiles, zipFiles, type ExportFile } from "./export"
import { studioToast } from "./toast"

type RunState =
  | { kind: "idle" }
  | { kind: "working"; done: number; total: number }
  | { kind: "ready"; files: ExportFile[] }
  | { kind: "done"; shared: boolean }

/**
 * Exports a design: this size, or every size it takes. On a computer it
 * downloads (a ZIP for several files); on a phone it prepares the images,
 * then "Save to Photos" opens the share sheet, which needs a fresh tap.
 */
export function useExport(design: Design, formats: string[], idleLabel?: string) {
  const t = useTranslations("studio.export")
  const [state, setState] = useState<RunState>({ kind: "idle" })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const share = useRef(false)
  useEffect(() => {
    share.current = canShareImages()
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])
  // A changed design makes prepared files stale.
  const key = JSON.stringify([design, formats])
  const lastKey = useRef(key)
  useEffect(() => {
    if (lastKey.current !== key) {
      lastKey.current = key
      setState((s) => (s.kind === "ready" || s.kind === "done" ? { kind: "idle" } : s))
    }
  }, [key])

  const finish = (shared: boolean) => {
    setState({ kind: "done", shared })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState({ kind: "idle" }), 2000)
  }

  async function run() {
    if (state.kind === "working") return
    if (state.kind === "ready") {
      // Phone, second tap: inside the tap, so the share sheet may open.
      try {
        const r = await shareFiles(state.files, design.name || design.slots.headline)
        if (r === "shared") finish(true)
      } catch {
        state.files.forEach((f) => downloadBlob(f.blob, f.name))
        finish(false)
      }
      return
    }
    setState({ kind: "working", done: 0, total: formats.length * (design.slides ? 3 : 1) })
    try {
      const files = await renderFiles(design, formats, (done, total) => setState({ kind: "working", done, total }))
      if (share.current) {
        setState({ kind: "ready", files })
        return
      }
      if (files.length === 1) downloadBlob(files[0].blob, files[0].name)
      else downloadBlob(await zipFiles(files), `${fileBase(design)}.zip`)
      finish(false)
    } catch (err) {
      console.error(err)
      studioToast.error(t("failed"))
      setState({ kind: "idle" })
    }
  }

  const label =
    state.kind === "working"
      ? t("working", { done: state.done, total: state.total })
      : state.kind === "ready"
        ? t("save")
        : state.kind === "done"
          ? state.shared
            ? t("saved")
            : t("downloaded")
          : (idleLabel ?? t("download"))
  const icon =
    state.kind === "working" ? <Loader2 className="animate-spin" /> : state.kind === "done" ? <Check /> : state.kind === "ready" ? <Images /> : <Download />
  return { state, run, label, icon }
}

function ExportButton({ design, formats, primary, label }: { design: Design; formats: string[]; primary?: boolean; label?: string }) {
  const x = useExport(design, formats, label)
  return (
    <Button
      type="button"
      variant={primary || x.state.kind === "ready" ? "default" : "outline"}
      onClick={x.run}
      aria-live="polite"
      className="min-w-[8.5rem] tabular-nums"
    >
      {x.icon}
      <span>{x.label}</span>
    </Button>
  )
}

export function ExportPanel({ design, onCheckAll, onCaption }: { design: Design; onCheckAll?: () => void; onCaption: (c: Caption) => void }) {
  const t = useTranslations("studio")
  const f = getStudioFormat(design.format)
  const all = exportFormats(design)
  const phone = typeof window !== "undefined" && canShareImages()
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{t(`formats.${f.id}`)}</div>
          <div className="truncate text-xs text-muted-foreground tabular-nums">
            {t("export.png", { w: f.width, h: f.height })}
            {design.slides ? ` · ${t("export.slides", { count: 3 })}` : ""}
          </div>
        </div>
        <ExportButton design={design} formats={[design.format]} primary />
      </div>
      {design.format === BLOG_COVER_ID ? (
        // A cover has one size; the check shows the site's crops of it.
        onCheckAll ? (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 truncate text-sm font-medium">{t("cover.check")}</div>
            <Button type="button" variant="outline" onClick={onCheckAll}>
              <LayoutGrid />
              {t("export.check")}
            </Button>
          </div>
        ) : null
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{t("export.allSizes")}</div>
              <div className="truncate text-xs text-muted-foreground">
                {phone ? t("export.allSizesMetaPhone", { count: all.length }) : t("export.allSizesMeta", { count: all.length })}
              </div>
            </div>
            {onCheckAll ? (
              <Button type="button" variant="ghost" onClick={onCheckAll}>
                <LayoutGrid />
                {t("export.check")}
              </Button>
            ) : null}
            <ExportButton design={design} formats={all} />
          </div>
          <div className="-mx-2.5 h-px bg-border" />
          <CaptionBox caption={design.caption} onChange={onCaption} />
        </>
      )}
    </div>
  )
}

export function CaptionBox({ caption, onChange }: { caption: Caption; onChange: (c: Caption) => void }) {
  const t = useTranslations("studio.export")
  const [lang, setLang] = useState<"en" | "id">("en")
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(caption[lang])
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      studioToast.error(t("failed"))
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor="studio-caption" className="text-sm font-medium">
          {t("caption")}
        </label>
        <div role="radiogroup" aria-label={t("caption")} className="inline-flex rounded-lg bg-muted p-0.5">
          {(["en", "id"] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={lang === l}
              onClick={() => setLang(l)}
              className={cn(
                "h-6 rounded-md px-2 text-xs font-medium transition-colors duration-150",
                lang === l ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <Textarea
        id="studio-caption"
        rows={6}
        lang={lang}
        value={caption[lang]}
        onChange={(e) => onChange({ ...caption, [lang]: e.target.value })}
        className="resize-none text-sm"
      />
      <Button type="button" variant="outline" onClick={copy} aria-live="polite">
        {copied ? <Check /> : <Copy />}
        {copied ? t("copied") : t("copy")}
      </Button>
    </div>
  )
}

export { ExportButton }
