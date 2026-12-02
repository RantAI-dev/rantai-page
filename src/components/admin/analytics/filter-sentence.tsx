"use client"

import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ChevronDown } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RANGES, SITES, SOURCES, type RangeId, type SiteId, type SourceId } from "@/lib/analytics/types"
import { cn } from "@/lib/utils"

import { useAnalytics } from "./frame"
import { isSocial, SiteTile, SourceIcon, useSourceLabel } from "./ui"

/**
 * "Visitors to [All sites] from [All sources] in [Last 30 days]": the filter
 * as a sentence, with Studio's highlighted inline menus. On a phone the
 * joining words drop, so the three menus stay on one row.
 */
export function FilterSentence() {
  const t = useTranslations("analytics.filters")
  const { filter, setFilter } = useAnalytics()
  const sourceLabel = useSourceLabel()
  const siteLabel = (s: SiteId | "all") => (s === "all" ? t("allSites") : SITES.find((x) => x.id === s)!.label)

  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground">
      {t.rich("lead", {
        w: (chunks) => <span className="max-sm:hidden">{chunks}</span>,
        site: () => (
          <SentenceMenu
            ariaLabel={t("site")}
            value={filter.site}
            chosen={filter.site !== "all"}
            label={siteLabel(filter.site)}
            short={filter.site === "all" ? t("allSitesShort") : undefined}
            icon={filter.site !== "all" ? <SiteTile site={filter.site} /> : null}
            onChange={(v) => setFilter({ site: v as SiteId | "all" })}
            groups={[
              [{ value: "all", label: t("allSites") }],
              SITES.map((s) => ({ value: s.id, label: s.label, icon: <SiteTile site={s.id} size={18} /> })),
            ]}
          />
        ),
        source: () => (
          <SentenceMenu
            ariaLabel={t("source")}
            value={filter.source}
            chosen={filter.source !== "all"}
            label={filter.source === "all" ? t("allSources") : sourceLabel(filter.source)}
            short={filter.source === "all" ? t("allSourcesShort") : undefined}
            icon={filter.source !== "all" ? <SourceIcon source={filter.source} /> : null}
            onChange={(v) => setFilter({ source: v as SourceId | "all" })}
            groups={[
              [{ value: "all", label: t("allSources") }],
              SOURCES.filter(isSocial).map((s) => ({ value: s, label: sourceLabel(s), icon: <SourceIcon source={s} /> })),
              SOURCES.filter((s) => !isSocial(s)).map((s) => ({ value: s, label: sourceLabel(s), icon: <SourceIcon source={s} /> })),
            ]}
            heads={[null, t("social"), null]}
          />
        ),
        range: () => (
          <SentenceMenu
            ariaLabel={t("range")}
            value={filter.range}
            chosen={filter.range !== "30d"}
            label={t(`ranges.${filter.range}`)}
            short={t(`rangesShort.${filter.range}`)}
            onChange={(v) => setFilter({ range: v as RangeId })}
            groups={[RANGES.map((r) => ({ value: r, label: t(`ranges.${r}`) }))]}
          />
        ),
      })}
    </p>
  )
}

interface Option {
  value: string
  label: string
  icon?: ReactNode
}

/**
 * One menu in the sentence, drawn as a highlighted word: soft grey while it
 * says "all", a soft brand-blue tint once narrowed. Its width eases to the
 * new label instead of jumping (Studio's `FilterMenu`).
 */
function SentenceMenu({
  ariaLabel,
  value,
  label,
  short,
  icon,
  chosen,
  groups,
  heads,
  onChange,
}: {
  ariaLabel: string
  value: string
  label: string
  /** What the trigger says on a phone, when shorter ("30 days"). */
  short?: string
  icon?: ReactNode
  chosen: boolean
  groups: Option[][]
  heads?: (string | null)[]
  onChange: (v: string) => void
}) {
  const content = (
    <>
      {icon}
      {short ? (
        <>
          <span className="min-w-0 truncate sm:hidden">{short}</span>
          <span className="min-w-0 truncate max-sm:hidden">{label}</span>
        </>
      ) : (
        <span className="min-w-0 truncate">{label}</span>
      )}
      <ChevronDown className="size-3.5 shrink-0 opacity-60" />
    </>
  )
  const measure = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = measure.current
    if (!el) return
    const read = () => {
      const w = Math.ceil(el.getBoundingClientRect().width)
      if (w) setWidth(w)
    }
    read()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${ariaLabel}: ${label}`}
          style={width ? { width } : undefined}
          className={cn(
            "relative inline-flex h-8 max-w-[44vw] shrink-0 items-center gap-1.5 overflow-hidden rounded-lg px-2.5 text-sm font-medium whitespace-nowrap outline-none xl:max-w-none",
            "transition-[width,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            "focus-visible:ring-3 focus-visible:ring-ring/50",
            chosen
              ? "bg-brand-1/15 text-[#0A5A94] hover:bg-brand-1/25 aria-expanded:bg-brand-1/25 dark:bg-brand-1/[0.16] dark:text-[#A5D7FB] dark:hover:bg-brand-1/25"
              : "bg-foreground/[0.06] text-foreground hover:bg-foreground/10 aria-expanded:bg-foreground/10 dark:bg-foreground/[0.08] dark:hover:bg-foreground/[0.13]"
          )}
        >
          {content}
          <span ref={measure} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 inline-flex h-full w-max items-center gap-1.5 px-2.5">
            {content}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-56">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {groups.map((g, i) => (
            <Fragment key={i}>
              {i > 0 && !heads?.[i] ? <DropdownMenuSeparator /> : null}
              {heads?.[i] ? <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{heads[i]}</DropdownMenuLabel> : null}
              {g.map((o) => (
                <DropdownMenuRadioItem key={o.value} value={o.value} className="gap-2">
                  <span aria-hidden="true" className="grid size-[18px] shrink-0 place-items-center">
                    {o.icon}
                  </span>
                  {o.label}
                </DropdownMenuRadioItem>
              ))}
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
