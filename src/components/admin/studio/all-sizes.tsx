"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowLeft, Check, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { checkDesign, coverCropChecks, type CropCheck, type Warning } from "@/lib/brand/studio/checks"
import { COVER_CROPS, getStudioFormat } from "@/lib/brand/studio/formats"
import { exportFormats, type Design } from "@/lib/brand/studio/templates"

import { ExportButton } from "./export-panel"
import { measurePost } from "./measure"
import { Post } from "./post"
import { useWarningText } from "./warnings"

/**
 * Every size the design takes, side by side, each with its checks: the look
 * before "Download all" (mockup B's All sizes). A size opens on click.
 */
export function AllSizes({ design, slide, onOpen, onBack }: { design: Design; slide: number; onOpen: (format: string) => void; onBack: () => void }) {
  const t = useTranslations("studio")
  const formats = exportFormats(design)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft />
          {t("allSizes.back", { format: t(`formats.${design.format}`) })}
        </Button>
        <span className="ml-auto" />
        <ExportButton design={design} formats={formats} primary label={t("allSizes.download")} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 md:px-6">
        <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-7">
          {formats.map((id) => (
            <SizeCard key={id} design={{ ...design, format: id }} slide={slide} onOpen={() => onOpen(id)} />
          ))}
        </div>
      </div>
    </div>
  )
}

function SizeCard({ design, slide, onOpen }: { design: Design; slide: number; onOpen: () => void }) {
  const t = useTranslations("studio")
  const text = useWarningText()
  const f = getStudioFormat(design.format)
  const ref = useRef<HTMLDivElement>(null)
  const [warnings, setWarnings] = useState<Warning[] | null>(null)
  const H = 260
  const width = Math.min(420, (H * f.width) / f.height)
  useEffect(() => {
    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current?.querySelector<HTMLElement>("[data-post]")
        if (el) setWarnings(checkDesign(design, measurePost(el, design)))
      })
    }
    run()
    void document.fonts?.ready.then(run)
    return () => cancelAnimationFrame(raf)
  }, [design])
  const label = t(`formats.${f.id}`)
  return (
    <div className="flex flex-col items-start gap-2" style={{ width: `min(${Math.max(width, 236)}px, 100%)` }}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={t("allSizes.open", { format: label })}
        className="group rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ width: `min(${width}px, 100%)` }}
      >
        <div
          ref={ref}
          className="pointer-events-none overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-[2px] group-hover:shadow-[0_1px_2px_rgba(0,0,0,.06),0_18px_40px_-18px_rgba(0,0,0,.3)] motion-reduce:transition-none dark:group-hover:shadow-[0_0_0_1px_var(--border)]"
        >
          <Post design={design} slide={slide} />
        </div>
      </button>
      <div className="flex items-center gap-2 text-sm whitespace-nowrap">
        <b className="font-medium">{label}</b>
        <span className="text-xs text-muted-foreground tabular-nums">
          {f.width} × {f.height}
        </span>
        {warnings === null ? null : warnings.length === 0 ? (
          <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#E3F3EA] px-2 text-xs font-medium text-[#0C7D4D]">
            <Check className="size-3" />
            {t("checks.ok")}
          </span>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex h-5 items-center gap-1 rounded-full bg-[#FDF1E2] px-2 text-xs font-medium text-[#9A5200] outline-none">
                <TriangleAlert className="size-3" />
                {t("checks.count", { count: warnings.length })}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {warnings.map((w) => (
                <div key={w.id}>{text(w)}</div>
              ))}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  )
}

/** Where the site shows a cover, how wide (px) the check draws it. */
const CROP_WIDTH: Record<(typeof COVER_CROPS)[number]["id"], number> = { article: 440, card: 300, row: 150, link: 380 }

/**
 * A blog cover the way the site shows it: whole on the article, cropped on
 * cards, phone lists and link previews. Each crop says what it cuts off.
 */
export function CoverCrops({ design, onBack }: { design: Design; onBack: () => void }) {
  const t = useTranslations("studio")
  const ref = useRef<HTMLDivElement>(null)
  const [checks, setChecks] = useState<CropCheck[] | null>(null)
  const f = getStudioFormat(design.format)
  useEffect(() => {
    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current?.querySelector<HTMLElement>("[data-post]")
        if (el) setChecks(coverCropChecks(design, measurePost(el, design)))
      })
    }
    run()
    void document.fonts?.ready.then(run)
    return () => cancelAnimationFrame(raf)
  }, [design])
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft />
          {t("crops.back")}
        </Button>
        <span className="ml-1 text-sm font-medium">{t("crops.title")}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 md:px-6">
        {/* Measured once, at a size the checks can read; the crops below are views of it. */}
        <div ref={ref} aria-hidden="true" className="pointer-events-none fixed top-0 -left-[10000px] w-[960px]">
          <Post design={design} />
        </div>
        <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-7">
          {COVER_CROPS.map((c) => {
            const check = checks?.find((x) => x.id === c.id)
            const r = check?.rect ?? { x: 0, y: 0, w: f.width, h: f.height }
            const width = CROP_WIDTH[c.id]
            return (
              <div key={c.id} className="flex flex-col items-start gap-2" style={{ width: `min(${Math.max(width, 236)}px, 100%)` }}>
                <div
                  className="relative overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] dark:shadow-[0_0_0_1px_var(--border)]"
                  style={{ width: `min(${width}px, 100%)`, aspectRatio: `${c.width} / ${c.height}` }}
                >
                  <div
                    className="pointer-events-none absolute"
                    style={{ width: `${(f.width / r.w) * 100}%`, left: `${(-r.x / r.w) * 100}%`, top: `${(-r.y / r.h) * 100}%` }}
                  >
                    <Post design={design} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <b className="font-medium whitespace-nowrap">{t(`crops.${c.id}`)}</b>
                  <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                    {c.width}:{c.height}
                  </span>
                  {check === undefined ? null : check.cut.length === 0 ? (
                    <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#E3F3EA] px-2 text-xs font-medium text-[#0C7D4D]">
                      <Check className="size-3" />
                      {t("checks.ok")}
                    </span>
                  ) : (
                    <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#FDF1E2] px-2 text-xs font-medium whitespace-nowrap text-[#9A5200]">
                      <TriangleAlert className="size-3" />
                      {t("crops.cut", { parts: check.cut.map((p) => t(`parts.${p}`)).join(", ") })}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
