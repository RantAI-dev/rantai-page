"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { ChevronRight, ExternalLink, Images } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { SOURCES, type Overview, type PageRow, type SiteRow, type SourceId } from "@/lib/analytics/types"
import { cn } from "@/lib/utils"

import { RANGE_DAYS, changePct } from "./filter"
import { useAnalytics } from "./frame"
import { Delta, MixBar, Panel, PathLabel, PostThumb, postTitle, siteOf, SiteTile, Spark, sourceColor, useFormat, useSourceLabel } from "./ui"

/** A row's share of the longest, drawn as a soft bar behind its label. */
function Fill({ share }: { share: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-0 rounded-md bg-foreground/[0.055] transition-[width,background-color] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:bg-foreground/10"
      style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
    />
  )
}

const ROW = "group relative grid h-9 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg pr-2 text-left outline-none transition-colors duration-150 hover:bg-foreground/[0.03] focus-visible:ring-3 focus-visible:ring-ring/50"
const LABEL = "relative flex h-7 min-w-0 items-center gap-2 pl-2 whitespace-nowrap [&>*:not(:first-child)]:relative"

/** Column names above a list of bars. */
function ColsHead({ first, rest }: { first: string; rest: { label: string; className?: string }[] }) {
  return (
    <div className="-mt-1 mb-1 grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-2 text-xs text-muted-foreground">
      <span>{first}</span>
      <span className="flex gap-2.5">
        {rest.map((c) => (
          <span key={c.label} className={c.className}>
            {c.label}
          </span>
        ))}
      </span>
    </div>
  )
}

/** The four tiles on top: visitors, visits, the social share, and the best post. */
export function StatTiles({ overview }: { overview: Overview }) {
  const t = useTranslations("analytics.tiles")
  const tp = useTranslations("analytics.posts")
  const fmt = useFormat()
  const { designs, openPost } = useAnalytics()
  const { totals, filter } = overview
  const prev = totals.previous
  const days = RANGE_DAYS[filter.range]
  const vs = t("vsBefore", { days })
  const social = totals.visitors ? totals.socialVisitors / totals.visitors : 0
  const prevSocial = prev && prev.visitors ? prev.socialVisitors / prev.visitors : null
  const best = overview.posts[0]
  const siteCount = overview.sites.length
  const tile = "grid min-w-0 content-start gap-1 rounded-2xl bg-(--an-panel) px-3.5 pt-3 pb-3.5 sm:px-[18px] sm:pt-3.5 sm:pb-4"
  const value = "text-[22px] leading-[1.15] font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums sm:text-[26px]"
  const label = "truncate text-[13px] text-muted-foreground"
  const meta = "truncate text-[12.5px] text-muted-foreground"
  return (
    <div className="mb-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.35fr)]">
      <div className={tile}>
        <div className={label}>{t("visitors")}</div>
        <div className="flex items-center gap-2.5">
          <span className={cn(value, "min-w-[6.2ch]")}>{fmt.n(totals.visitors)}</span>
          <Delta value={changePct(totals.visitors, prev?.visitors)} title={vs} />
        </div>
        <div className={meta}>{filter.site === "all" ? t("acrossSites", { count: siteCount }) : siteOf(filter.site).label}</div>
      </div>
      <div className={tile}>
        <div className={label}>{t("visits")}</div>
        <div className="flex items-center gap-2.5">
          <span className={cn(value, "min-w-[6.2ch]")}>{fmt.n(totals.visits)}</span>
          <Delta value={changePct(totals.visits, prev?.visits)} title={vs} />
        </div>
        <div className={meta}>{t("perVisitor", { value: fmt.dec(totals.visitors ? totals.visits / totals.visitors : 0) })}</div>
      </div>
      <div className={cn(tile, "max-lg:col-span-2")}>
        <div className={label}>{t("social")}</div>
        <div className="flex items-center gap-2.5">
          <span className={cn(value, "min-w-[4ch]")}>{fmt.pct(social)}</span>
          <Delta value={prevSocial === null ? null : (social - prevSocial) * 100} points title={vs} />
        </div>
        <div className={meta}>{t("socialMeta", { visitors: fmt.n(totals.socialVisitors), tracked: fmt.n(totals.trackedVisitors) })}</div>
      </div>
      {best ? (
        <button
          type="button"
          onClick={() => openPost(best.link.code)}
          aria-label={`${t("best")}: ${postTitle(best.link.designId ? designs[best.link.designId] : null, best.designName, tp("deleted"))}`}
          className={cn(tile, "grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 text-left outline-none transition-colors duration-150 hover:bg-(--an-panel-hover) focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:col-span-2")}
        >
          <PostThumb design={best.link.designId ? designs[best.link.designId] : null} width={44} height={55} platform={best.link.platform} className="row-span-3" />
          <div className={label}>{t("best")}</div>
          <div className="flex items-center gap-2.5">
            <span className={value}>{fmt.n(best.visitors)}</span>
            <span className="text-[13px] text-muted-foreground">{t("visitorsUnit")}</span>
          </div>
          <div className={meta}>{postTitle(best.link.designId ? designs[best.link.designId] : null, best.designName, tp("deleted"))}</div>
        </button>
      ) : (
        <Link href="/admin/studio" className={cn(tile, "grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 transition-colors duration-150 hover:bg-(--an-panel-hover) max-lg:col-span-2")}>
          <span className="row-span-3 grid h-[55px] w-11 place-items-center rounded-md bg-foreground/[0.04] text-muted-foreground ring-1 ring-foreground/[0.08]">
            <Images className="size-4" />
          </span>
          <div className={label}>{t("best")}</div>
          <div className="truncate font-medium">{t("noBest")}</div>
          <div className={meta}>{t("noBestMeta")}</div>
        </Link>
      )}
    </div>
  )
}

/** Sites by visitors: a bar, the source mix, visitors and the social share. Picking one filters the page. */
export function SitesList({ sites, sources, more = true }: { sites: SiteRow[]; sources: SourceId[]; more?: boolean }) {
  const t = useTranslations("analytics.sites")
  const fmt = useFormat()
  const { setFilter, hrefFor } = useAnalytics()
  const max = Math.max(1, ...sites.map((s) => s.visitors))
  return (
    <Panel
      title={t("title")}
      end={
        more ? (
          <Link
            href={hrefFor("/admin/analytics/sites")}
            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground"
          >
            {t("title")}
            <ChevronRight className="size-3.5" />
          </Link>
        ) : null
      }
    >
      <ColsHead
        first={t("site")}
        rest={[
          { label: t("mix"), className: "w-16 max-sm:hidden" },
          { label: t("visitors"), className: "min-w-[5ch] text-right" },
          { label: t("social"), className: "min-w-[4ch] text-right" },
        ]}
      />
      <div className="grid gap-0.5">
        {sites.map((s) => (
          <button
            key={s.site}
            type="button"
            onClick={() => setFilter({ site: s.site })}
            aria-label={t("rowLabel", { host: siteOf(s.site).label, visitors: fmt.n(s.visitors), social: fmt.pct(s.socialShare) })}
            className={ROW}
          >
            <span className={LABEL}>
              <Fill share={s.visitors / max} />
              <SiteTile site={s.site} size={18} />
              <span className="truncate">{siteOf(s.site).label}</span>
            </span>
            <span className="relative flex items-center gap-2.5 whitespace-nowrap tabular-nums">
              <MixBar mix={s.sourceMix} sources={sources} className="w-16 max-sm:hidden" />
              <span className="min-w-[5ch] text-right font-medium">{fmt.n(s.visitors)}</span>
              <span className="min-w-[4ch] text-right text-[13px] text-muted-foreground">{fmt.pct(s.socialShare)}</span>
            </span>
          </button>
        ))}
      </div>
    </Panel>
  )
}

/** The landing pages with the most visits, across the sites in view. */
export function TopPages({ pages, limit = 6, title, withHost }: { pages: PageRow[]; limit?: number; title: string; withHost: boolean }) {
  const t = useTranslations("analytics")
  const fmt = useFormat()
  const rows = [...pages].sort((a, b) => b.visits - a.visits).slice(0, limit)
  const max = Math.max(1, ...rows.map((r) => r.visits))
  return (
    <Panel title={title}>
      <ColsHead
        first={t("pages.page")}
        rest={[
          { label: t("pages.visits"), className: "min-w-[5ch] text-right" },
          { label: t("pages.views"), className: "min-w-[5ch] text-right max-sm:hidden" },
        ]}
      />
      <div className="grid gap-0.5">
        {rows.map((r) => {
          const host = siteOf(r.site).host
          return (
            <a key={`${r.site}${r.path}`} href={`https://${host}${r.path}`} target="_blank" rel="noopener noreferrer" className={ROW}>
              <span className={LABEL}>
                <Fill share={r.visits / max} />
                <SiteTile site={r.site} size={18} />
                <PathLabel site={r.site} path={r.path} withHost={withHost} home={t("posts.home")} />
              </span>
              <span className="relative flex items-center gap-2.5 whitespace-nowrap tabular-nums">
                <span className="min-w-[5ch] text-right font-medium">{fmt.n(r.visits)}</span>
                <span className="min-w-[5ch] text-right text-[13px] text-muted-foreground max-sm:hidden">{fmt.n(r.pageviews)}</span>
              </span>
            </a>
          )
        })}
      </div>
    </Panel>
  )
}

/** One card per site (the Sites page): visitors and change, its curve, the mix, and its top pages. */
export function SiteCards({ sites, sources }: { sites: SiteRow[]; sources: SourceId[] }) {
  const t = useTranslations("analytics")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  const { setFilter } = useAnalytics()
  return (
    <div className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
      {sites.map((s) => {
        const host = siteOf(s.site).host
        const pages = s.topPages.slice(0, 3)
        const max = Math.max(1, ...pages.map((p) => p.visits))
        return (
          <Panel
            key={s.site}
            title={
              <button type="button" onClick={() => setFilter({ site: s.site })} className="inline-flex items-center gap-2 rounded-md outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                <SiteTile site={s.site} size={22} />
                {siteOf(s.site).label}
              </button>
            }
            end={
              <Tooltip>
                <TooltipTrigger asChild>
                  <a
                    href={`https://${host}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("sites.open", { host: siteOf(s.site).label })}
                    className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </TooltipTrigger>
                <TooltipContent>{t("sites.open", { host: siteOf(s.site).label })}</TooltipContent>
              </Tooltip>
            }
          >
            <div className="flex items-center gap-2.5">
              <span className="min-w-[6ch] text-2xl font-semibold tabular-nums">{fmt.n(s.visitors)}</span>
              <Delta value={s.changePct} />
              <span className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">{t("sites.socialShare", { value: fmt.pct(s.socialShare) })}</span>
            </div>
            <Spark values={s.spark} width={300} height={40} stretch className="mt-2.5 mb-3 h-10 w-full" />
            <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-[4px]">
              {sources.map((k) =>
                s.sourceMix[k] > 0 ? (
                  <Tooltip key={k}>
                    <TooltipTrigger asChild>
                      <i className="block h-full" style={{ flex: s.sourceMix[k], background: sourceColor(k) }} />
                    </TooltipTrigger>
                    <TooltipContent>
                      {sourceLabel(k)} · {fmt.n(s.sourceMix[k])}
                    </TooltipContent>
                  </Tooltip>
                ) : null
              )}
            </div>
            <div className="mt-3 grid gap-0.5">
              {pages.map((p) => (
                <a key={p.path} href={`https://${host}${p.path}`} target="_blank" rel="noopener noreferrer" className={ROW}>
                  <span className={LABEL}>
                    <Fill share={p.visits / max} />
                    <PathLabel site={p.site} path={p.path} home={t("posts.home")} />
                  </span>
                  <span className="relative min-w-[5ch] text-right font-medium tabular-nums">{fmt.n(p.visits)}</span>
                </a>
              ))}
            </div>
          </Panel>
        )
      })}
    </div>
  )
}

/** The sources drawn for a filter: one, or all of them in legend order. */
export const sourcesFor = (source: SourceId | "all"): SourceId[] => (source === "all" ? [...SOURCES] : [source])
