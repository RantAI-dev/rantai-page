"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Check, Copy, Link2, PenTool } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import type { PostDetail, TrackedPostRow } from "@/lib/analytics/types"

import { ColumnsChart } from "./charts"
import { useAnalytics } from "./frame"
import { PathLabel, PostThumb, postTitle, shortLabel, siteOf, SiteTile, sourceColor, SourceIcon, useFormat, useSourceLabel } from "./ui"

/**
 * A tracked post: its link, its visitors since it was shared, and where they
 * went. A drawer over the page (`?post=<code>`), so it can be linked; it
 * opens at once with what the list knew, and fills in when the details land.
 */
export function PostDrawer({
  code,
  row,
  detail,
  view,
  onClose,
}: {
  code: string | null
  row: TrackedPostRow | null
  detail: PostDetail | null
  view: "closed" | "post" | "loading" | "missing"
  onClose: () => void
}) {
  const t = useTranslations("analytics.detail")
  return (
    <Sheet open={code !== null} onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent
        side="right"
        closeLabel={t("close")}
        // Focus stays on the drawer, not on its first button (which would open that button's tooltip).
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[440px]"
      >
        <div className="flex h-12 shrink-0 items-center border-b pr-12 pl-4">
          <SheetTitle className="truncate text-sm font-semibold">{t("title")}</SheetTitle>
        </div>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4">
          {view === "post" && row ? (
            <Detail row={row} detail={detail} />
          ) : view === "loading" ? (
            <Loading />
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">{t("notFound")}</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Loading() {
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3.5">
        <Skeleton className="h-[90px] w-[72px]" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-[150px] w-full" />
    </div>
  )
}

function Detail({ row, detail }: { row: TrackedPostRow; detail: PostDetail | null }) {
  const t = useTranslations("analytics")
  const ts = useTranslations("studio")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  const { designs } = useAnalytics()
  const design = row.link.designId ? designs[row.link.designId] : null
  const title = postTitle(design, row.designName, t("posts.deleted"))
  const platform = sourceLabel(row.link.platform)
  const format = design ? ts(`formats.${getStudioFormat(design.format).id}`) : null
  const target = row.link.targetUrl.replace(/^https:\/\//, "").replace(/\/$/, "")
  const total = detail ? detail.days.reduce((a, d) => a + d.visitors, 0) : null
  const visits = detail ? detail.landingPages.reduce((a, p) => a + p.visits, 0) : null
  const pagesMax = detail ? Math.max(1, ...detail.landingPages.map((p) => p.visits)) : 1

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px]">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5">
        <PostThumb design={design} width={72} height={90} className="rounded-lg" />
        <div className="grid min-w-0 gap-0.5">
          <h3 className="mb-1 text-[15px] leading-[1.3] font-semibold">{title}</h3>
          <SheetDescription asChild>
            <div className="flex min-w-0 items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
              <SourceIcon source={row.link.platform} size={13} className="text-foreground" />
              <span className="truncate">{format && format.startsWith(platform) ? format : format ? `${platform} · ${format}` : platform}</span>
            </div>
          </SheetDescription>
          <div className="flex min-w-0 items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
            <SiteTile site={row.site} size={14} />
            <span className="truncate">{t("detail.sharedOn", { host: siteOf(row.site).label, date: fmt.day(row.link.createdAt.slice(0, 10)) })}</span>
          </div>
        </div>
      </div>

      <div>
        <div className="flex h-10 min-w-0 items-center gap-2 rounded-[10px] bg-(--an-panel) pr-1 pl-3">
          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-[13.5px]" title={row.link.targetUrl}>
            <span className="text-muted-foreground">{shortLabel(row.link.shortUrl).replace(/[^/]+$/, "")}</span>
            {row.link.code}
          </span>
          <CopyButton text={row.link.shortUrl} label={t("detail.copy")} done={t("detail.copied")} />
        </div>
        <p className="mx-0.5 mt-1.5 truncate text-[12.5px] text-muted-foreground">{t("detail.goesTo", { target, platform })}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            [t("detail.visitors"), total],
            [t("detail.visits"), visits],
            [t("detail.last7"), detail?.last7 ?? null],
          ] as const
        ).map(([label, v]) => (
          <div key={label} className="grid gap-0.5">
            <small className="truncate text-[12.5px] text-muted-foreground">{label}</small>
            {v === null ? <Skeleton className="h-7 w-16" /> : <b className="text-xl font-semibold tracking-[-0.01em] tabular-nums">{fmt.n(v)}</b>}
          </div>
        ))}
      </div>

      <div>
        <h4 className="mb-2 text-[13px] font-semibold">{t("detail.sinceShared")}</h4>
        {detail ? (
          <ColumnsChart days={detail.days} color={sourceColor(row.link.platform)} label={t("chart.sinceShared")} />
        ) : (
          <Skeleton className="h-[150px] w-full" />
        )}
      </div>

      <div>
        <h4 className="mb-2 text-[13px] font-semibold">{t("detail.where")}</h4>
        {detail ? (
          <div className="grid gap-0.5">
            {detail.landingPages.map((p) => (
              <a
                key={p.path}
                href={`https://${siteOf(row.site).host}${p.path}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative grid h-9 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg pr-2 transition-colors duration-150 hover:bg-foreground/[0.03]"
              >
                <span className="relative flex h-7 min-w-0 items-center gap-2 pl-2 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded-md bg-foreground/[0.055] group-hover:bg-foreground/10"
                    style={{ width: `${(p.visits / pagesMax) * 100}%` }}
                  />
                  <SiteTile site={row.site} size={18} className="relative" />
                  <span className="relative flex min-w-0">
                    <PathLabel site={row.site} path={p.path} home={t("posts.home")} />
                  </span>
                  {p.path === row.topLandingPath ? <span className="relative text-[12.5px] text-muted-foreground">{t("detail.landing")}</span> : null}
                </span>
                <span className="relative flex items-center gap-3 tabular-nums">
                  <span className="min-w-[5ch] text-right font-medium">{fmt.n(p.visits)}</span>
                  <span className="min-w-[4ch] text-right text-[13px] text-muted-foreground">{fmt.pct(visits ? p.visits / visits : 0)}</span>
                </span>
              </a>
            ))}
          </div>
        ) : (
          <Skeleton className="h-28 w-full" />
        )}
      </div>

      {row.link.designId && design ? (
        <div>
          <Button asChild variant="outline">
            <Link href={`/admin/studio/designs/${row.link.designId}`}>
              <PenTool />
              {t("detail.openStudio")}
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** An icon button that copies, and says so. */
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // nothing copied: the button simply stays as it was
    }
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={copied ? done : label} onClick={copy} aria-live="polite">
          {copied ? <Check className="text-(--an-ok)" /> : <Copy />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{copied ? done : label}</TooltipContent>
    </Tooltip>
  )
}
