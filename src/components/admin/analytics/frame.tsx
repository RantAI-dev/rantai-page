"use client"

import { createContext, Suspense, useCallback, useContext, useMemo, useRef, useState, useTransition, type ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { STUDIO_CSS } from "@/components/admin/studio/export"
import type { AnalyticsFilter, PostDetail, TrackedPostRow } from "@/lib/analytics/types"
import type { Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { drawerView, filterQuery } from "./filter"
import { FilterSentence } from "./filter-sentence"
import { PostDrawer } from "./post-drawer"
import { ANALYTICS_CSS } from "./ui"

interface AnalyticsApi {
  filter: AnalyticsFilter
  designs: Record<string, Design>
  /** Goes to the same page with another filter (the post drawer closes). */
  setFilter: (patch: Partial<AnalyticsFilter>) => void
  /** Opens a tracked post's drawer; its URL (`?post=`) can be shared. */
  openPost: (code: string) => void
  /** The href of an Analytics page with the current filter. */
  hrefFor: (path: string) => string
  /** This page's href with a post's drawer open. */
  postHref: (code: string) => string
}

const AnalyticsContext = createContext<AnalyticsApi | null>(null)

export function useAnalytics(): AnalyticsApi {
  const ctx = useContext(AnalyticsContext)
  if (!ctx) throw new Error("useAnalytics needs an AnalyticsFrame")
  return ctx
}

/**
 * What every Analytics page shares: the tokens and post fonts, the filter
 * sentence on top, and the post drawer. A filter change fetches the page
 * again on the server; the old numbers stay, dimmed, until the new ones land.
 */
export function AnalyticsFrame(props: {
  filter: AnalyticsFilter
  designs: Record<string, Design>
  /** Rows already on the page, so a drawer opens at once with what is known. */
  rows: TrackedPostRow[]
  detail: PostDetail | null
  /** The `?post=` value this render answered for, as in the URL (null without one). */
  requested: string | null
  children: ReactNode
}) {
  return (
    <Suspense>
      <Frame {...props} />
    </Suspense>
  )
}

function Frame({
  filter,
  designs,
  rows,
  detail,
  requested,
  children,
}: {
  filter: AnalyticsFilter
  designs: Record<string, Design>
  rows: TrackedPostRow[]
  detail: PostDetail | null
  requested: string | null
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [, startDrawer] = useTransition()

  // The drawer follows `?post=`, but opens and closes at once, before the URL settles.
  const urlCode = searchParams.get("post")
  const [optimistic, setOptimistic] = useState<string | null | undefined>(undefined)
  const [lastUrl, setLastUrl] = useState(urlCode)
  if (urlCode !== lastUrl) {
    setLastUrl(urlCode)
    setOptimistic(undefined)
  }
  const code = optimistic !== undefined ? optimistic : urlCode
  // Whether this tab pushed the drawer's URL (then Back closes it).
  const pushed = useRef(false)

  const setFilter = useCallback(
    (patch: Partial<AnalyticsFilter>) => {
      const next = { ...filter, ...patch }
      setOptimistic(null)
      pushed.current = false
      startTransition(() => router.push(`${pathname}${filterQuery(next)}`, { scroll: false }))
    },
    [filter, pathname, router]
  )

  const openPost = useCallback(
    (c: string) => {
      const href = `${pathname}${filterQuery(filter, { post: c })}`
      const replace = code !== null
      setOptimistic(c)
      if (!replace) pushed.current = true
      startDrawer(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })))
    },
    [code, filter, pathname, router]
  )

  const closePost = useCallback(() => {
    setOptimistic(null)
    if (pushed.current) {
      pushed.current = false
      router.back()
    } else startDrawer(() => router.replace(`${pathname}${filterQuery(filter)}`, { scroll: false }))
  }, [filter, pathname, router])

  const hrefFor = useCallback((path: string) => `${path}${filterQuery(filter)}`, [filter])
  const postHref = useCallback((c: string) => `${pathname}${filterQuery(filter, { post: c })}`, [filter, pathname])

  const api = useMemo(() => ({ filter, designs, setFilter, openPost, hrefFor, postHref }), [filter, designs, setFilter, openPost, hrefFor, postHref])

  const row = code ? (detail?.row.link.code === code ? detail.row : rows.find((r) => r.link.code === code)) : undefined

  return (
    <AnalyticsContext.Provider value={api}>
      <style>{ANALYTICS_CSS + STUDIO_CSS}</style>
      {/* The navbar names the page; the filters read as a sentence on top. */}
      <div className="mb-5 flex min-h-8 items-center">
        <FilterSentence />
      </div>
      <div className={cn("transition-opacity duration-200", pending && "opacity-60")} aria-busy={pending}>
        {children}
      </div>
      <PostDrawer
        code={code}
        row={row ?? null}
        detail={detail && detail.row.link.code === code ? detail : null}
        view={drawerView({ code, hasRow: Boolean(row), answeredFor: requested })}
        onClose={closePost}
      />
    </AnalyticsContext.Provider>
  )
}
