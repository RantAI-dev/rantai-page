"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, Copy, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { LINK_PLATFORMS, type LinkPlatform, type TrackedLink } from "@/lib/analytics/types"
import { isProductBrand } from "@/lib/brand/studio/brands"
import { siteOf as studioSiteOf, type Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { shortLabel, SourceIcon } from "./ui"

/*
 * Studio export: the design's tracked link for the platform it will be posted
 * on (plan §6, mockup `export.html`). One link per design per platform; it is
 * made when the panel opens for a saved design, or on the first copy (an
 * unsaved design saves first). Failures stay quiet: a retry in the hint line,
 * and the export itself never waits on it.
 */

/** The platform a post size is for. */
export function platformOf(format: string): LinkPlatform {
  if (format.startsWith("linkedin")) return "linkedin"
  if (format.startsWith("youtube")) return "youtube"
  if (format.startsWith("x-")) return "x"
  if (format.startsWith("threads")) return "threads"
  return "instagram"
}

export interface LinkSource {
  /** The saved design's id, or null while it is not saved. */
  savedId: string | null
  /** Saves the design if needed; its id, or null when that failed. */
  ensureSaved: () => Promise<string | null>
}

type Status = "idle" | "making" | "failed"

export interface TrackedLinkState {
  platform: LinkPlatform
  setPlatform: (p: LinkPlatform) => void
  link: TrackedLink | null
  status: Status
  /** Whether the design is saved (else its link is made on the first copy). */
  saved: boolean
  /** The link for the current platform, made (and the design saved) if needed; null on failure. */
  ensure: () => Promise<TrackedLink | null>
}

async function listLinks(designId: string): Promise<TrackedLink[]> {
  const res = await fetch(`/api/admin/analytics/links?designId=${encodeURIComponent(designId)}`)
  if (!res.ok) throw new Error(String(res.status))
  const data = (await res.json()) as TrackedLink[] | { links: TrackedLink[] }
  return Array.isArray(data) ? data : data.links
}

async function createLink(designId: string, platform: LinkPlatform): Promise<TrackedLink> {
  const res = await fetch("/api/admin/analytics/links", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ designId, platform }),
  })
  if (!res.ok) throw new Error(String(res.status))
  return (await res.json()) as TrackedLink
}

export function useTrackedLink(design: Design, source: LinkSource | undefined): TrackedLinkState {
  const [platform, setPlatform] = useState<LinkPlatform>(() => platformOf(design.format))
  const [links, setLinks] = useState<Partial<Record<LinkPlatform, TrackedLink>>>({})
  const [status, setStatus] = useState<Status>("idle")
  const inflight = useRef<Partial<Record<LinkPlatform, Promise<TrackedLink | null>>>>({})
  const listed = useRef<string | null>(null)

  // A new size picks its platform again.
  const [lastFormat, setLastFormat] = useState(design.format)
  if (design.format !== lastFormat) {
    setLastFormat(design.format)
    setPlatform(platformOf(design.format))
  }

  const make = useCallback(
    (p: LinkPlatform, id: string | null): Promise<TrackedLink | null> => {
      if (!source) return Promise.resolve(null)
      const pending = inflight.current[p]
      if (pending) return pending
      const run = (async () => {
        setStatus("making")
        try {
          const designId = id ?? (await source.ensureSaved())
          if (!designId) throw new Error("not saved")
          const link = await createLink(designId, p)
          setLinks((l) => ({ ...l, [p]: link }))
          setStatus("idle")
          return link
        } catch {
          setStatus("failed")
          return null
        } finally {
          delete inflight.current[p]
        }
      })()
      inflight.current[p] = run
      return run
    },
    [source]
  )

  // A saved design: read its links once, then make the one for this platform.
  const savedId = source?.savedId ?? null
  useEffect(() => {
    if (!savedId || listed.current === savedId) return
    listed.current = savedId
    let live = true
    listLinks(savedId)
      .then((list) => {
        if (!live) return
        setLinks(Object.fromEntries(list.map((l) => [l.platform, l])))
      })
      .catch(() => {
        // made on demand below or on copy
      })
    return () => {
      live = false
    }
  }, [savedId])
  useEffect(() => {
    if (!savedId || links[platform] || status === "failed") return
    const t = setTimeout(() => void make(platform, savedId), 250)
    return () => clearTimeout(t)
  }, [savedId, platform, links, make, status])

  const changePlatform = useCallback((p: LinkPlatform) => {
    setPlatform(p)
    setStatus((s) => (s === "failed" ? "idle" : s))
  }, [])

  const ensure = useCallback(async () => links[platform] ?? make(platform, savedId), [links, platform, make, savedId])

  return { platform, setPlatform: changePlatform, link: links[platform] ?? null, status, saved: savedId !== null, ensure }
}

/**
 * Copies text that may still be on its way (a link being made). Safari only
 * lets a page write to the clipboard inside the tap, so the promise goes into
 * the ClipboardItem; elsewhere the text is awaited, then written.
 */
export async function copyLater(text: Promise<string | null>): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== "undefined" && "write" in navigator.clipboard) {
      const blob = text.then((t) => {
        if (t === null) throw new Error("nothing to copy")
        return new Blob([t], { type: "text/plain" })
      })
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })])
      return true
    }
  } catch {
    // fall through to writeText
  }
  try {
    const t = await text
    if (t === null) return false
    await navigator.clipboard.writeText(t)
    return true
  } catch {
    return false
  }
}

/** One row: which platform the link is for, the short link, Tracked, Copy. Then a one-line hint. */
export function TrackedLinkRow({ design, state }: { design: Design; state: TrackedLinkState }) {
  const t = useTranslations("analytics.link")
  const ts = useTranslations("analytics.sources")
  const { platform, setPlatform, link, status, ensure } = state
  const [copied, setCopied] = useState(false)
  const host = isProductBrand(design.brand) ? studioSiteOf(design.brand) : "rantai.dev"
  const label = ts(platform)

  async function copy() {
    const ok = await copyLater(ensure().then((l) => l?.shortUrl ?? null))
    if (!ok) return
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const short = link ? shortLabel(link.shortUrl) : null
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-9 min-w-0 items-center gap-1.5 rounded-lg border pr-0.5 pl-1">
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t("for", { platform: label })}
                  className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-md pr-1 pl-1.5 outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <SourceIcon source={platform} />
                  <ChevronDown className="size-3 opacity-55" />
                </button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{t("for", { platform: label })}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("where")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={platform} onValueChange={(v) => setPlatform(v as LinkPlatform)}>
              {LINK_PLATFORMS.map((p) => (
                <DropdownMenuRadioItem key={p} value={p} className="gap-2">
                  <SourceIcon source={p} />
                  {ts(p)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="min-w-0 flex-1 truncate text-[13.5px]" title={link ? t("opens", { host, platform: label }) : undefined}>
          {short ? (
            <>
              <span className="text-muted-foreground">{short.replace(/[^/]+$/, "")}</span>
              <b className="font-medium">{link!.code}</b>
            </>
          ) : (
            <span className="text-muted-foreground">
              rantai.dev/s/<span className="tracking-[0.12em]">····</span>
            </span>
          )}
        </span>
        {link ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-[#E3F3EA] px-[7px] text-[11.5px] font-medium whitespace-nowrap text-[#0C7D4D] dark:bg-[rgba(83,197,138,.14)] dark:text-[#53c58a]">
                <Check className="size-3" />
                {t("tracked")}
              </span>
            </TooltipTrigger>
            <TooltipContent>{t("trackedTip")}</TooltipContent>
          </Tooltip>
        ) : status === "making" ? (
          <Loader2 aria-label={t("making")} className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" onClick={copy} aria-label={copied ? t("copied") : t("copy")} aria-live="polite">
              {copied ? <Check className="text-[#0C7D4D] dark:text-[#53c58a]" /> : <Copy />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? t("copied") : t("copy")}</TooltipContent>
        </Tooltip>
      </div>
      <p className="mx-0.5 truncate text-xs text-muted-foreground">
        {status === "failed" ? (
          <>
            {t("failed")}{" "}
            <button type="button" onClick={() => void ensure()} className="text-foreground underline decoration-border underline-offset-2 hover:decoration-current">
              {t("retry")}
            </button>
          </>
        ) : !link && !state.saved && status === "idle" ? (
          t("pending")
        ) : platform === "instagram" ? (
          t("hintInstagram")
        ) : (
          t.rich("hint", {
            a: (chunks) => (
              <Link href={`/admin/analytics/posts?source=${platform}`} className="text-foreground underline decoration-border underline-offset-2 hover:decoration-current">
                {chunks}
              </Link>
            ),
          })
        )}
      </p>
    </div>
  )
}

/** The link as it sits at the end of the caption: a soft highlight, not editable. */
export function CaptionLink({ link, flash, host }: { link: TrackedLink | null; flash?: boolean; host: string }) {
  const t = useTranslations("analytics.link")
  const text = link ? shortLabel(link.shortUrl) : "rantai.dev/s/····"
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <mark
          className={cn(
            "rounded px-[3px] py-px text-[13.5px] font-medium transition-colors duration-300",
            link ? "bg-[rgba(92,182,249,.15)] text-[#0a5a94] dark:bg-[rgba(92,182,249,.16)] dark:text-[#a5d7fb]" : "bg-muted text-muted-foreground",
            flash && "bg-[rgba(92,182,249,.28)]"
          )}
        >
          {text}
        </mark>
      </TooltipTrigger>
      <TooltipContent>{t("inCaption", { host })}</TooltipContent>
    </Tooltip>
  )
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * A caption split at a plain link to the design's site on its last line
 * ("agents.rantai.dev", "https://www.rantai.dev/"): the text before it, and
 * that line. The tracked link takes that line's place.
 */
export function splitSiteUrl(caption: string, host: string): { body: string; url: string | null } {
  const lines = caption.replace(/\s+$/, "").split("\n")
  const last = lines[lines.length - 1].trim()
  const site = new RegExp(`^(?:https?://)?(?:www\\.)?${escape(host.replace(/^www\./, ""))}/?$`, "i")
  if (!site.test(last)) return { body: caption, url: null }
  return { body: lines.slice(0, -1).join("\n").replace(/\n+$/, ""), url: last }
}

/**
 * The caption as it is copied: with its link, which replaces a plain link to
 * the site at its end, or follows the text. Without a link, the caption as written.
 */
export function captionWithLink(caption: string, link: TrackedLink | null, host: string): string {
  if (!link) return caption
  const { body } = splitSiteUrl(caption, host)
  return `${body.trimEnd()}\n\n${shortLabel(link.shortUrl)}`
}
