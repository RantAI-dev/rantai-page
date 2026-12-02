"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { getCoreRowModel, useReactTable, type ColumnDef, type HeaderContext, type Table } from "@tanstack/react-table"
import { ArrowRight, ChevronRight, Info, LayoutGrid, Link2, PenTool, Table2 } from "lucide-react"

import { DataTable } from "@/components/data-table/data-table"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { DataTablePagination } from "@/components/data-table/data-table-pagination"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Post } from "@/components/admin/studio/post"
import { getBrand } from "@/lib/brand/tokens"
import type { SiteId, SourceId, TrackedPostRow } from "@/lib/analytics/types"
import type { Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { useAnalytics } from "./frame"
import { PathLabel, PostThumb, postTitle, siteOf, SiteTile, SourceIcon, Spark, sourceColor, isSocial, useFormat, useSourceLabel } from "./ui"

/*
 * "Posts that brought people": the CMS's data table (to sort and tidy) or a
 * gallery of the live posts (to recognise). The table is the default; the
 * choice is remembered in this browser, as on Your designs.
 */

const VIEW_KEY = "analytics-posts-view"
type View = "table" | "gallery"

export function usePostsView() {
  const [view, setView] = useState<View>("table")
  useEffect(() => {
    try {
      // The saved choice only exists in the browser, so it is read after the first paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(VIEW_KEY) === "gallery") setView("gallery")
    } catch {
      // private window: the table it is
    }
  }, [])
  function choose(v: View) {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // not remembered, still switched
    }
  }
  return [view, choose] as const
}

export function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const t = useTranslations("analytics.posts")
  return (
    <div role="radiogroup" aria-label={t("view")} className="inline-flex rounded-lg bg-foreground/[0.06] p-0.5">
      {(
        [
          ["table", <Table2 key="i" />, t("viewTable")],
          ["gallery", <LayoutGrid key="i" />, t("viewGallery")],
        ] as const
      ).map(([v, icon, label]) => (
        <Tooltip key={v}>
          <TooltipTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={view === v}
              aria-label={label}
              onClick={() => onChange(v)}
              className={cn(
                "grid size-7 place-items-center rounded-md transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4",
                view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {icon}
            </button>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

/** "Agents", or "rantai.dev" for the company site. */
export const siteShort = (site: SiteId) => (site === "rantai" ? "rantai.dev" : getBrand(siteOf(site).brand).name.replace(/^RantAI (?=\S)/, ""))

const designOf = (designs: Record<string, Design>, r: TrackedPostRow) => (r.link.designId ? designs[r.link.designId] : null)

/**
 * The table's look inside a grey panel: no outer box, quiet headers, rows that
 * lift on hover. The data table sets each column's width from its size in a
 * fixed layout, so the sizes of the columns shown at a width must add up to
 * less than the panel there (the extra is shared out, the post the most).
 */
const TABLE_IN_PANEL = cn(
  "[&>div:first-child]:rounded-none [&>div:first-child]:border-0",
  "[&_thead_tr]:border-foreground/10 [&_th]:h-8 [&_th]:text-[12.5px] [&_th]:font-medium [&_th]:text-muted-foreground",
  "[&_th:first-child]:pl-1 [&_td:first-child]:pl-1 [&_th:last-child]:pr-1 [&_td:last-child]:pr-1",
  "[&_tbody_tr]:border-foreground/10 [&_tbody_tr:hover]:bg-foreground/[0.04] [&_td]:h-14 [&_td]:py-1.5"
)

type Variant = "overview" | "full"

function usePostColumns(variant: Variant, sortable: boolean): ColumnDef<TrackedPostRow>[] {
  const t = useTranslations("analytics.posts")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  const { designs, postHref, openPost } = useAnalytics()
  return useMemo<ColumnDef<TrackedPostRow>[]>(() => {
    const head =
      (label: string, right?: boolean): ColumnDef<TrackedPostRow>["header"] =>
      // eslint-disable-next-line react/display-name
      ({ column }: HeaderContext<TrackedPostRow, unknown>) =>
        sortable && column.getCanSort() ? (
          <div className={cn(right && "flex justify-end")}>
            <DataTableColumnHeader column={column} label={label} className={cn(right && "-mr-1.5 ml-0")} />
          </div>
        ) : (
          <div className={cn(right && "text-right")}>{label}</div>
        )
    const cols: ColumnDef<TrackedPostRow>[] = [
      {
        id: "post",
        header: head(t("post")),
        cell: ({ row }) => {
          const r = row.original
          const design = designOf(designs, r)
          const shared = fmt.day(r.link.createdAt.slice(0, 10))
          return (
            <div className="flex min-w-0 items-center gap-3">
              <PostThumb design={design} width={36} height={45} />
              <div className="grid min-w-0 leading-[1.3]">
                <Link
                  href={postHref(r.link.code)}
                  scroll={false}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                    e.preventDefault()
                    openPost(r.link.code)
                  }}
                  className={cn("truncate font-medium outline-none hover:underline focus-visible:underline", !design && "text-muted-foreground")}
                  title={postTitle(design, r.designName, t("deleted"))}
                >
                  {postTitle(design, r.designName, t("deleted"))}
                </Link>
                <small className="flex min-w-0 items-center gap-[5px] overflow-hidden text-[12.5px] whitespace-nowrap text-muted-foreground">
                  {variant === "full" ? (
                    <>
                      <SiteTile site={r.site} size={14} />
                      <span className="truncate">{siteOf(r.site).label}</span>
                      <span className="inline-flex items-center gap-[5px] md:hidden">
                        · <SourceIcon source={r.link.platform} size={12} /> {shared}
                      </span>
                    </>
                  ) : (
                    <>
                      <SourceIcon source={r.link.platform} size={12} />
                      <span>
                        {sourceLabel(r.link.platform)} · {shared}
                      </span>
                      <span className="inline-flex items-center gap-[5px] max-md:hidden">
                        · <SiteTile site={r.site} size={14} /> {siteShort(r.site)}
                      </span>
                    </>
                  )}
                </small>
              </div>
            </div>
          )
        },
        size: 220,
        enableSorting: false,
        enableHiding: false,
      },
    ]
    if (variant === "full") {
      cols.push(
        {
          id: "platform",
          header: head(t("platform")),
          cell: ({ row }) => (
            <span className="flex items-center gap-2 whitespace-nowrap">
              <SourceIcon source={row.original.link.platform} />
              {sourceLabel(row.original.link.platform)}
            </span>
          ),
          meta: { label: t("platform"), className: "max-lg:hidden" },
          size: 104,
          enableSorting: sortable,
        },
        {
          id: "shared",
          header: head(t("shared")),
          cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{fmt.day(row.original.link.createdAt.slice(0, 10))}</span>,
          meta: { label: t("shared"), className: "max-md:hidden" },
          size: 76,
          enableSorting: sortable,
        }
      )
    }
    cols.push({
      id: "landing",
      header: head(t("landing")),
      cell: ({ row }) =>
        row.original.topLandingPath ? (
          <span className="flex min-w-0">
            <PathLabel site={row.original.site} path={row.original.topLandingPath} withHost={variant === "full"} home={t("home")} />
          </span>
        ) : (
          <span className="text-muted-foreground">–</span>
        ),
      meta: { label: t("landing"), className: variant === "full" ? "max-xl:hidden" : "max-lg:hidden" },
      size: variant === "full" ? 160 : 120,
      enableSorting: false,
    })
    cols.push({
      id: "visitors",
      header: head(t("visitors"), true),
      cell: ({ row }) => <div className="text-right font-medium tabular-nums">{fmt.n(row.original.visitors)}</div>,
      meta: { label: t("visitors") },
      size: 76,
      enableSorting: sortable,
      enableHiding: false,
    })
    if (variant === "full") {
      cols.push({
        id: "visits",
        header: head(t("visits"), true),
        cell: ({ row }) => <div className="text-right text-muted-foreground tabular-nums">{fmt.n(row.original.visits)}</div>,
        meta: { label: t("visits"), className: "max-xl:hidden" },
        size: 68,
        enableSorting: sortable,
      })
    }
    cols.push({
      id: "first14",
      header: head(t("first14"), true),
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Spark values={row.original.first14} width={80} height={22} color={sourceColor(row.original.link.platform)} />
        </div>
      ),
      meta: { label: t("first14"), className: "max-md:hidden" },
      size: 100,
      enableSorting: false,
    })
    return cols
  }, [designs, fmt, openPost, postHref, sortable, sourceLabel, t, variant])
}

/** The overview's table: the best posts, no paging (the Posts page has them all). */
function OverviewTable({ rows }: { rows: TrackedPostRow[] }) {
  const { openPost } = useAnalytics()
  const columns = usePostColumns("overview", false)
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), getRowId: (r) => r.link.code })
  return <DataTable table={table} onRowClick={(r) => openPost(r.link.code)} className={cn(TABLE_IN_PANEL, "[&>div:last-child]:hidden")} />
}

/** The Posts page's table: every post, sorted and paged through the URL. */
export function FullPostsTable({ table, empty }: { table: Table<TrackedPostRow>; empty?: ReactNode }) {
  const { openPost } = useAnalytics()
  return <DataTable table={table} onRowClick={(r) => openPost(r.link.code)} emptyState={empty} className={TABLE_IN_PANEL} />
}

export { usePostColumns }

/** Live posts in columns, each with its visitors and first-14-days curve. */
export function PostsGallery({ rows }: { rows: TrackedPostRow[] }) {
  const t = useTranslations("analytics.posts")
  const fmt = useFormat()
  const sourceLabel = useSourceLabel()
  const { designs, openPost } = useAnalytics()
  return (
    <div className="gap-3 [columns:2] sm:[columns:3_180px] md:gap-4">
      {rows.map((r) => {
        const design = designOf(designs, r)
        const title = postTitle(design, r.designName, t("deleted"))
        return (
          <button
            key={r.link.code}
            type="button"
            onClick={() => openPost(r.link.code)}
            aria-label={t("rowLabel", { name: title, platform: sourceLabel(r.link.platform), visitors: fmt.n(r.visitors) })}
            className="group mb-4 block w-full break-inside-avoid rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="pointer-events-none relative block overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-[3px] group-hover:shadow-[0_1px_2px_rgba(0,0,0,.06),0_22px_44px_-18px_rgba(0,0,0,.32)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 dark:group-hover:shadow-[0_0_0_1px_var(--border)]">
              {design ? (
                <Post design={design} />
              ) : (
                <span className="grid aspect-[4/5] place-items-center bg-foreground/[0.05] text-[12.5px] text-muted-foreground">{t("deleted")}</span>
              )}
              <span className="absolute top-2 left-2 inline-flex h-6 items-center gap-[5px] rounded-full bg-white/95 pr-2 pl-1.5 text-xs font-medium text-[#0a0a0a] shadow-[0_1px_3px_rgba(0,0,0,.18)]">
                <SourceIcon source={r.link.platform} size={12} />
                {sourceLabel(r.link.platform)}
              </span>
            </span>
            <span className="mt-2 flex min-w-0 items-center gap-2">
              <b className="text-lg font-semibold tracking-[-0.01em] tabular-nums">{fmt.n(r.visitors)}</b>
              <span className="text-[13px] text-muted-foreground">{t("visitors").toLowerCase()}</span>
              <Spark values={r.first14} width={64} height={20} color={sourceColor(r.link.platform)} className="ml-auto" />
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
              <span className="shrink-0 tabular-nums">{fmt.day(r.link.createdAt.slice(0, 10))}</span>·<span className="truncate">{title}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Social visitors without a tracked link: one quiet line under the posts. */
export function UntrackedLine({ count }: { count: number }) {
  const t = useTranslations("analytics.posts")
  const fmt = useFormat()
  if (!count) return null
  return (
    <p className="mx-1 mt-2.5 flex items-center gap-1.5 overflow-hidden text-[12.5px] whitespace-nowrap text-muted-foreground">
      <Info className="size-3 shrink-0" />
      <span className="truncate">{t("untracked", { count: fmt.n(count) })}</span>
    </p>
  )
}

/**
 * No tracked post in this view. For a social source (or all): how tracking
 * works, Export → Share the link → See visitors, and the way to Studio. For
 * search, direct or other: one line, since posts don't bring those.
 */
export function PostsEmpty({ source }: { source: SourceId | "all" }) {
  const t = useTranslations("analytics.posts")
  const sourceLabel = useSourceLabel()
  if (source !== "all" && !isSocial(source)) {
    return <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t("emptyNonSocial", { source: sourceLabel(source) })}</p>
  }
  const step = (box: ReactNode, label: string) => (
    <div className="grid justify-items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      <div className="grid h-16 w-[74px] place-items-center rounded-[10px] bg-background shadow-[0_0_0_1px_var(--border)] sm:h-[72px] sm:w-[86px]">{box}</div>
      {label}
    </div>
  )
  const arrow = <ArrowRight aria-hidden="true" className="mb-[18px] size-4 shrink-0 text-muted-foreground/60" />
  return (
    <div className="grid justify-items-center gap-2.5 px-4 pt-7 pb-8 text-center">
      <div aria-hidden="true" className="flex items-center gap-1.5 sm:gap-2.5">
        {step(<ExamplePost />, t("flowExport"))}
        {arrow}
        {step(
          <span className="inline-flex h-[22px] items-center gap-1 rounded-md bg-(--an-pick-bg) px-[7px] text-[11px] font-medium text-(--an-pick-fg)">
            <Link2 className="size-3" />
            s/k3vq
          </span>,
          t("flowShare")
        )}
        {arrow}
        {step(
          <span className="flex h-9 items-end gap-[3px]">
            {[14, 26, 36, 22, 12, 8].map((h, i) => (
              <i
                key={i}
                className="block w-[7px] origin-bottom rounded-t-[2px] bg-(--s-linkedin) motion-safe:animate-[an-grow_1.6s_cubic-bezier(.23,1,.32,1)_infinite_alternate]"
                style={{ height: h, animationDelay: `${i * 90}ms` }}
              />
            ))}
          </span>,
          t("flowSee")
        )}
      </div>
      <h3 className="mt-1.5 text-base font-semibold">{t("emptyTitle")}</h3>
      <p className="max-w-[46ch] text-sm text-balance text-muted-foreground">{t("emptyBody")}</p>
      <Button asChild className="mt-1">
        <Link href="/admin/studio">
          <PenTool />
          {t("openStudio")}
        </Link>
      </Button>
    </div>
  )
}

/** A tiny sample post for the empty state's first step: grey lines, not a real design. */
function ExamplePost() {
  return (
    <span className="grid h-[55px] w-11 content-start gap-[3px] rounded-[4px] bg-white p-1.5 shadow-[0_0_0_1px_rgba(0,0,0,.08)]">
      <i className="block h-[3px] w-full rounded-full bg-[#0a0a0a]/80" />
      <i className="block h-[3px] w-3/4 rounded-full bg-[#0a0a0a]/80" />
      <i className="block h-[2px] w-2/3 rounded-full bg-[#0a0a0a]/30" />
      <i className="mt-2 block h-3 w-full rounded-[2px] bg-[#1A6FD6]/20" />
      <i className="mt-1 block h-[5px] w-1/3 rounded-full bg-[#050A30]" />
    </span>
  )
}

/** The overview's block: title, sub, view toggle and "All n" on top, then the posts. */
export function PostsBlock({ rows, count, trackedVisitors, untracked, source }: { rows: TrackedPostRow[]; count: number; trackedVisitors: number; untracked: number; source: SourceId | "all" }) {
  const t = useTranslations("analytics.posts")
  const fmt = useFormat()
  const { hrefFor } = useAnalytics()
  const [view, setView] = usePostsView()
  const shown = rows.slice(0, 8)
  return (
    <section className="min-w-0 rounded-2xl bg-(--an-panel) px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-[18px]">
      <div className="mb-2.5 flex min-h-8 items-center gap-2">
        <h2 className="truncate text-sm font-semibold whitespace-nowrap">{t("title")}</h2>
        {count ? <span className="min-w-0 truncate text-[13px] text-muted-foreground max-md:hidden">{t("sub", { visitors: fmt.n(trackedVisitors), count })}</span> : null}
        {count ? (
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ViewToggle view={view} onChange={setView} />
            {count > shown.length ? (
              <Link
                href={hrefFor("/admin/analytics/posts")}
                aria-label={t("all", { count })}
                className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[13px] whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground"
              >
                <span className="max-sm:hidden">{t("all", { count })}</span>
                <ChevronRight className="size-3.5" />
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
      {count === 0 ? <PostsEmpty source={source} /> : view === "gallery" ? <PostsGallery rows={shown} /> : <OverviewTable rows={shown} />}
      {count ? <UntrackedLine count={untracked} /> : null}
    </section>
  )
}

export { DataTablePagination }
