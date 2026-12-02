"use client"

import { useMemo, useState, useTransition } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight, Code, Globe } from "lucide-react"

import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { SOURCES, type AnalyticsFilter, type Overview, type PostDetail, type SiteRow, type SourceId, type TrackedPostRow } from "@/lib/analytics/types"
import type { Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { ChartLegend, VisitorsChart, type SharedPost } from "./charts"
import { AnalyticsFrame, useAnalytics } from "./frame"
import { DataTablePagination, FullPostsTable, PostsBlock, PostsEmpty, PostsGallery, usePostColumns, usePostsView, ViewToggle } from "./posts"
import { SiteCards, SitesList, sourcesFor, StatTiles, TopPages } from "./sections"
import { Panel, siteOf, useFormat } from "./ui"

/*
 * The three Analytics pages (mockup direction A, "chart first"). The server
 * pages read the filter from the URL, call `queries.ts` and hand the result
 * here.
 */

interface Common {
  filter: AnalyticsFilter
  designs: Record<string, Design>
  detail: PostDetail | null
  requested: string | null
}

// ---------------------------------------------------------------- overview

export function AnalyticsOverview({ overview, ...common }: Common & { overview: Overview }) {
  return (
    <TooltipProvider delayDuration={400}>
      <AnalyticsFrame {...common} rows={overview.posts}>
        {overview.hasData ? <OverviewBody overview={overview} /> : <NoData />}
      </AnalyticsFrame>
    </TooltipProvider>
  )
}

function OverviewBody({ overview }: { overview: Overview }) {
  const t = useTranslations("analytics")
  const sources = sourcesFor(overview.filter.source)
  const pages = overview.sites.flatMap((s) => s.topPages)
  return (
    <>
      <h1 className="sr-only">{t("nav.title")}</h1>
      <StatTiles overview={overview} />
      <ChartPanel overview={overview} sources={sources} />
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)]">
        <PostsBlock
          rows={overview.posts}
          count={overview.trackedPostCount}
          trackedVisitors={overview.totals.trackedVisitors}
          untracked={overview.untrackedSocialVisitors}
          source={overview.filter.source}
        />
        <div className="grid gap-3 md:max-xl:grid-cols-2">
          <SitesList sites={overview.sites} sources={sources} />
          <TopPages pages={pages} title={t("pages.title")} withHost={overview.filter.site === "all"} />
        </div>
      </div>
    </>
  )
}

function ChartPanel({ overview, sources }: { overview: Overview; sources: SourceId[] }) {
  const t = useTranslations("analytics.chart")
  const fmt = useFormat()
  const { designs } = useAnalytics()
  const [hidden, setHidden] = useState<Set<SourceId>>(new Set())
  const shown = sources.filter((s) => !hidden.has(s))
  const totals = useMemo(() => {
    const out = Object.fromEntries(SOURCES.map((s) => [s, 0])) as Record<SourceId, number>
    for (const d of overview.days) for (const s of SOURCES) out[s] += d.visitors[s]
    return out
  }, [overview.days])
  const shared = useMemo(() => {
    const byCode = new Map(overview.posts.map((r) => [r.link.code, r]))
    const out: Record<string, SharedPost[]> = {}
    for (const d of overview.days) {
      if (!d.shared.length) continue
      out[d.day] = d.shared.map((code) => {
        const r = byCode.get(code)
        return { code, platform: r?.link.platform ?? "instagram", design: r?.link.designId ? designs[r.link.designId] : null }
      })
    }
    return out
  }, [overview.days, overview.posts, designs])
  const anyShared = Object.keys(shared).length > 0
  function toggle(s: SourceId) {
    setHidden((h) => {
      const next = new Set(h)
      if (next.has(s)) next.delete(s)
      else if (next.size < sources.length - 1) next.add(s) // one source always stays
      return next
    })
  }
  const from = fmt.day(overview.from)
  const to = fmt.day(overview.to)
  return (
    <Panel
      className="mb-3"
      title={t("title")}
      sub={
        <>
          {t("range", { from, to })}
          {anyShared ? <span className="max-md:hidden"> · {t("dotsNote")}</span> : null}
        </>
      }
    >
      <VisitorsChart days={overview.days} sources={shown} shared={shared} label={t("label", { from, to })} />
      {sources.length > 1 ? <ChartLegend sources={sources} totals={totals} hidden={hidden} onToggle={toggle} /> : null}
    </Panel>
  )
}

/** Nothing collected for this view yet: the page's designed empty state. */
function NoData() {
  const t = useTranslations("analytics.empty")
  const { filter, setFilter } = useAnalytics()
  const step = (box: React.ReactNode, label: string) => (
    <div className="grid justify-items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      <div className="grid h-16 w-[74px] place-items-center rounded-[10px] bg-background shadow-[0_0_0_1px_var(--border)] sm:h-[72px] sm:w-[86px]">{box}</div>
      {label}
    </div>
  )
  const arrow = <ArrowRight aria-hidden="true" className="mb-[18px] size-4 shrink-0 text-muted-foreground/60" />
  return (
    <section className="grid justify-items-center gap-2.5 rounded-2xl bg-(--an-panel) px-4 pt-10 pb-12 text-center">
      <h1 className="sr-only">{t("title")}</h1>
      <div aria-hidden="true" className="flex items-center gap-1.5 sm:gap-2.5">
        {step(<Globe className="size-6 text-muted-foreground" />, t("flowSite"))}
        {arrow}
        {step(
          <span className="inline-flex h-[22px] items-center gap-1 rounded-md bg-(--an-pick-bg) px-[7px] text-[11px] font-medium text-(--an-pick-fg)">
            <Code className="size-3" />
            a.js
          </span>,
          t("flowSnippet")
        )}
        {arrow}
        {step(
          <span className="flex h-9 items-end gap-[3px]">
            {[10, 18, 26, 34].map((h, i) => (
              <i key={i} className="block w-[7px] rounded-t-[2px] bg-foreground/15" style={{ height: h }} />
            ))}
          </span>,
          t("flowSee")
        )}
      </div>
      <h2 className="mt-1.5 text-base font-semibold">{t("title")}</h2>
      <p className="max-w-[48ch] text-sm text-balance text-muted-foreground">{filter.site === "all" ? t("body") : t("siteBody", { host: siteOf(filter.site).label })}</p>
      {filter.site !== "all" ? (
        <Button variant="outline" className="mt-1" onClick={() => setFilter({ site: "all" })}>
          {t("allSites")}
        </Button>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------- posts

export function AnalyticsPosts({ rows, pageCount, total, trackedVisitors, ...common }: Common & { rows: TrackedPostRow[]; pageCount: number; total: number; trackedVisitors: number }) {
  return (
    <TooltipProvider delayDuration={400}>
      <AnalyticsFrame {...common} rows={rows}>
        <PostsList rows={rows} pageCount={pageCount} total={total} trackedVisitors={trackedVisitors} />
      </AnalyticsFrame>
    </TooltipProvider>
  )
}

function PostsList({ rows, pageCount, total, trackedVisitors }: { rows: TrackedPostRow[]; pageCount: number; total: number; trackedVisitors: number }) {
  const t = useTranslations("analytics")
  const fmt = useFormat()
  const { filter } = useAnalytics()
  const [view, setView] = usePostsView()
  const [isPending, startTransition] = useTransition()
  const columns = usePostColumns("full", true)
  const { table } = useDataTable({
    data: rows,
    columns,
    pageCount,
    shallow: false,
    startTransition,
    initialState: { sorting: [{ id: "visitors" as never, desc: true }], pagination: { pageIndex: 0, pageSize: 20 } },
    getRowId: (r) => r.link.code,
  })
  return (
    <section className={cn("min-w-0 rounded-2xl bg-(--an-panel) px-3.5 pt-3.5 pb-4 transition-opacity sm:px-5 sm:pt-4 sm:pb-[18px]", isPending && "opacity-60")}>
      <h1 className="sr-only">{t("nav.posts")}</h1>
      <div className="mb-2.5 flex min-h-8 items-center gap-2">
        <h2 className="truncate text-sm font-semibold">{t("posts.title")}</h2>
        {total ? <span className="min-w-0 truncate text-[13px] text-muted-foreground max-md:hidden">{t("posts.sub", { visitors: fmt.n(trackedVisitors), count: total })}</span> : null}
        {total ? (
          <div className="ml-auto shrink-0">
            <ViewToggle view={view} onChange={setView} />
          </div>
        ) : null}
      </div>
      {total === 0 ? (
        <PostsEmpty source={filter.source} />
      ) : view === "gallery" ? (
        <>
          <PostsGallery rows={rows} />
          <DataTablePagination table={table} />
        </>
      ) : (
        <FullPostsTable table={table} />
      )}
    </section>
  )
}

// ---------------------------------------------------------------- sites

export function AnalyticsSites({ sites, hasData, ...common }: Common & { sites: SiteRow[]; hasData: boolean }) {
  return (
    <TooltipProvider delayDuration={400}>
      <AnalyticsFrame {...common} rows={[]}>
        {hasData ? <SitesBody sites={sites} /> : <NoData />}
      </AnalyticsFrame>
    </TooltipProvider>
  )
}

function SitesBody({ sites }: { sites: SiteRow[] }) {
  const t = useTranslations("analytics")
  const { filter } = useAnalytics()
  const sources = sourcesFor(filter.source)
  return (
    <>
      <h1 className="sr-only">{t("nav.sites")}</h1>
      <SiteCards sites={sites} sources={sources} />
      <div className="mt-3">
        <TopPages pages={sites.flatMap((s) => s.topPages)} limit={14} title={t("sites.pages")} withHost={filter.site === "all"} />
      </div>
    </>
  )
}
