"use client"

import Link from "next/link"
import { useLocale, useMessages, useTranslations } from "next-intl"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Download, ExternalLink, Hash, X } from "lucide-react"

import { pageMarkdown } from "@/lib/brand/docs"
import { DEFAULT_GUIDE_BRAND, withGuideBrand } from "@/lib/brand/selection"
import { getBrand, type Brand, type BrandId } from "@/lib/brand/tokens"
import { guideBrandStore } from "@/components/admin/guide-brand-switcher"
import {
  BRAND_AI_FILES,
  brandPageMarkdownPath,
  brandPagePath,
  brandT,
  neighbours,
  type BrandPageId,
  type BrandT,
} from "@/lib/brand/pages"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { useCopy } from "./use-copy"

const GuideBrandContext = createContext<BrandId>(DEFAULT_GUIDE_BRAND)

/** The brand this page shows (the sidebar's switcher). */
export function useGuideBrand(): Brand {
  return getBrand(useContext(GuideBrandContext))
}

/** A guide link that keeps the brand on screen. */
export function useGuideHref() {
  const brand = useContext(GuideBrandContext)
  return (path: string) => withGuideBrand(path, brand)
}

/** The `brand` messages, with full keys: t("logos.files.title"). */
export function useBrandT(): BrandT {
  const t = useTranslations("brand")
  return (key, values) => t(key as never, values as never)
}

const iconButton = cn(
  buttonVariants({ variant: "outline", size: "icon" }),
  "transition-[background-color,transform] duration-150 ease-out active:scale-[0.94]"
)

/* ------------------------------------------------------------------ */
/* Headings with anchors                                              */
/* ------------------------------------------------------------------ */

function Anchor({ id }: { id: string }) {
  return (
    <a
      href={`#${id}`}
      aria-label="Link to this section"
      className="ml-1.5 inline-flex align-middle text-muted-foreground opacity-0 transition-opacity duration-150 ease-out group-hover/h:opacity-100 focus-visible:opacity-100"
    >
      <Hash className="size-4" />
    </a>
  )
}

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} data-toc="2" className="group/h mt-12 scroll-mt-16 text-xl font-semibold tracking-[-0.02em] first:mt-0">
      {children}
      <Anchor id={id} />
    </h2>
  )
}

export function H3({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h3 id={id} data-toc="3" className="group/h mt-8 scroll-mt-16 text-base font-semibold tracking-[-0.01em]">
      {children}
      <Anchor id={id} />
    </h3>
  )
}

/** One short line under a heading. */
export function Lead({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{children}</p>
}

/* ------------------------------------------------------------------ */
/* Preview block with tabs                                            */
/* ------------------------------------------------------------------ */

export interface PreviewTab {
  id: string
  label: string
  content: ReactNode
}

/** A rounded stage with the live sample centred, and tabs above it. The
 * first tab is the preview; the others hold code, values or files. */
export function Preview({
  tabs,
  stageClassName,
  stageStyle,
  className,
}: {
  tabs: PreviewTab[]
  stageClassName?: string
  stageStyle?: React.CSSProperties
  className?: string
}) {
  return (
    <Tabs defaultValue={tabs[0].id} className={cn("mt-4 gap-3", className)}>
      <TabsList variant="line" className="h-8 gap-3">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.id} value={tab.id} className="px-0.5 after:bg-(--ga) after:transition-[opacity,background-color] after:duration-200">
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab, i) => (
        <TabsContent key={tab.id} value={tab.id} className="mt-0 animate-in fade-in-0 duration-200">
          {i === 0 ? (
            <div
              className={cn(
                "relative flex min-h-56 items-center justify-center overflow-hidden rounded-xl p-6 ring-1 ring-foreground/10",
                stageClassName
              )}
              style={stageStyle}
            >
              {tab.content}
            </div>
          ) : (
            tab.content
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

/* ------------------------------------------------------------------ */
/* Code                                                               */
/* ------------------------------------------------------------------ */

const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*'|`[^`]*`)|(--[\w-]+)|(#[0-9A-Fa-f]{6}\b)|\b(import|from|export|const|return|var|function)\b|(\b\d+(?:\.\d+)?(?:px|em|%)?)/g

const CODE_COLORS = {
  comment: "text-[#6A737D] dark:text-[#8B949E]",
  string: "text-[#0A7B5B] dark:text-[#7EE2B8]",
  variable: "text-[#1558B0] dark:text-[#8CC2FF]",
  hex: "text-[#9A5200] dark:text-[#F2C27B]",
  keyword: "text-[#B4532A] dark:text-[#FF9E7A]",
  number: "text-[#5B3FD1] dark:text-[#B9A8FF]",
}

function highlight(code: string) {
  const out: ReactNode[] = []
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index ?? 0
    if (i > last) out.push(code.slice(last, i))
    const kind = m[1]
      ? "comment"
      : m[2]
        ? "string"
        : m[3]
          ? "variable"
          : m[4]
            ? "hex"
            : m[5]
              ? "keyword"
              : "number"
    out.push(
      <span key={i} className={CODE_COLORS[kind]}>
        {m[0]}
      </span>
    )
    last = i + m[0].length
  }
  if (last < code.length) out.push(code.slice(last))
  return out
}

/** Syntax-coloured code with a copy button. */
export function CodeBlock({ code, mono, label }: { code: string; mono: string; label?: string }) {
  const t = useBrandT()
  const api = useCopy()
  const copied = api.copied === "code"
  return (
    <div className="relative overflow-hidden rounded-xl bg-muted/60 ring-1 ring-foreground/10">
      {label ? <p className="border-b border-foreground/10 px-4 py-2 text-xs text-muted-foreground">{label}</p> : null}
      <button
        type="button"
        onClick={() => api.copy("code", code)}
        aria-label={copied ? t("common.copied") : t("common.copyCode")}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "absolute right-2 bg-background/70 transition-[background-color,transform] duration-150 ease-out active:scale-[0.94]",
          label ? "top-1" : "top-2"
        )}
      >
        {copied ? <Check className="text-[#0C7D4D]" /> : <Copy />}
      </button>
      <pre className={cn(mono, "overflow-x-auto p-4 pr-12 text-[13px] leading-relaxed whitespace-pre-wrap break-words")}>
        <code>{highlight(code)}</code>
      </pre>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tables                                                             */
/* ------------------------------------------------------------------ */

export interface Column<Row> {
  key: string
  label: string
  /** Hidden below the sm breakpoint; put its value under the first cell. */
  wide?: boolean
  align?: "right"
  render: (row: Row) => ReactNode
}

/** A reference table in the shadcn API-table style. On a phone, columns
 * marked `wide` move under the first cell instead of scrolling sideways. */
export function SpecTable<Row>({ columns, rows, rowKey }: { columns: Column<Row>[]; rows: Row[]; rowKey: (r: Row) => string }) {
  const [first, ...rest] = columns
  const wide = rest.filter((c) => c.wide)
  return (
    <table className="mt-4 w-full table-fixed border-collapse text-sm">
      <thead>
        <tr className="border-b border-foreground/10">
          {columns.map((c) => (
            <th
              key={c.key}
              className={cn(
                "py-2.5 pr-3 text-left font-medium last:pr-0",
                c.wide && "max-sm:hidden",
                c.align === "right" && "text-right"
              )}
            >
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={rowKey(row)} className="border-b border-foreground/10 align-top">
            <td className="py-3 pr-3">
              {first.render(row)}
              {wide.length ? (
                <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted-foreground sm:hidden">
                  {wide.map((c) => (
                    <span key={c.key}>
                      {c.label}: {c.render(row)}
                    </span>
                  ))}
                </div>
              ) : null}
            </td>
            {rest.map((c) => (
              <td
                key={c.key}
                className={cn("py-3 pr-3 break-words last:pr-0", c.wide && "max-sm:hidden", c.align === "right" && "text-right")}
              >
                {c.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Inline code-like value (hex, px) in the sans face with tabular figures. */
export function Value({ children }: { children: ReactNode }) {
  return <span className="rounded-md bg-muted px-1.5 py-0.5 text-[13px] tabular-nums">{children}</span>
}

/* ------------------------------------------------------------------ */
/* Do / don't and usage cards                                         */
/* ------------------------------------------------------------------ */

/** A visual with a short heading and one line under it. `ok` marks a do
 * (green tick) or a don't (red cross). */
export function RuleCard({
  ok,
  title,
  line,
  children,
  stageClassName,
  stageStyle,
}: {
  ok?: boolean
  title: string
  line?: string
  children: ReactNode
  stageClassName?: string
  stageStyle?: React.CSSProperties
}) {
  const t = useBrandT()
  return (
    <figure className="flex min-w-0 flex-col gap-2.5">
      <div
        className={cn(
          "relative grid min-h-36 place-items-center overflow-hidden rounded-xl p-4 ring-1 ring-foreground/10",
          stageClassName
        )}
        style={stageStyle}
      >
        {children}
        {ok !== undefined ? (
          <span
            className={cn(
              "absolute top-2 right-2 grid size-5 place-items-center rounded-full text-white shadow-sm",
              ok ? "bg-[#0C7D4D]" : "bg-[#C42B1C]"
            )}
          >
            {ok ? (
              <Check className="size-3" strokeWidth={3} aria-label={t("common.do")} />
            ) : (
              <X className="size-3" strokeWidth={3} aria-label={t("common.dont")} />
            )}
          </span>
        ) : null}
      </div>
      <figcaption className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {line ? <p className="text-xs text-pretty text-muted-foreground">{line}</p> : null}
      </figcaption>
    </figure>
  )
}

export function RuleGrid({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  return (
    <div
      className={cn(
        "mt-4 grid gap-4 sm:grid-cols-2",
        cols === 3 && "lg:grid-cols-3",
        cols === 4 && "lg:grid-cols-4"
      )}
    >
      {children}
    </div>
  )
}

/** A small outlined download link. */
export function DownloadChip({ href, file, label }: { href: string; file: string; label: string }) {
  const t = useBrandT()
  return (
    <a
      href={/^https?:\/\//.test(href) ? href : encodeURI(href)}
      download={file}
      className={cn(
        buttonVariants({ variant: "outline", size: "xs" }),
        "tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
      aria-label={t("common.download", { file })}
    >
      <Download data-icon="inline-start" />
      {label}
    </a>
  )
}

/* ------------------------------------------------------------------ */
/* Page frame                                                         */
/* ------------------------------------------------------------------ */

function useMarkdown(id: BrandPageId) {
  const messages = useMessages() as { brand: Parameters<typeof brandT>[0] }
  const brand = useContext(GuideBrandContext)
  return () => pageMarkdown(id, brandT(messages.brand), window.location.origin, brand)
}

/** "Copy page" as a split button: copies the page as Markdown; the menu
 * opens it, and the files for AI tools. */
function CopyPage({ id }: { id: BrandPageId }) {
  const t = useBrandT()
  const href = useGuideHref()
  const api = useCopy()
  const markdown = useMarkdown(id)
  const copied = api.copied === "page"
  return (
    <div className="flex">
      <Button
        variant="outline"
        size="default"
        onClick={() => api.copy("page", markdown())}
        className="min-w-[7.75rem] justify-start rounded-r-none transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
      >
        {copied ? <Check className="text-[#0C7D4D]" /> : <Copy />}
        {copied ? t("common.copied") : t("frame.copyPage")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={t("frame.moreForAi")} className={cn(iconButton, "rounded-l-none border-l-0")}>
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem asChild>
            <a href={href(brandPageMarkdownPath(id))} target="_blank" rel="noreferrer">
              <ExternalLink />
              {t("frame.openMarkdown")}
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href={href(BRAND_AI_FILES.llmsFull)} download="rantai-brand-llms-full.txt">
              <Download />
              llms-full.txt
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={BRAND_AI_FILES.tokens} download="rantai-tokens.json">
              <Download />
              tokens.json
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={href(BRAND_AI_FILES.skill)} download="SKILL.md">
              <Download />
              SKILL.md
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

interface TocItem {
  id: string
  label: string
  level: 2 | 3
}

/** "On this page": built from the H2/H3 headings in the page, with the
 * section in view highlighted. */
function Toc() {
  const t = useBrandT()
  const locale = useLocale()
  const [items, setItems] = useState<TocItem[]>([])
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const read = () => {
      const heads = [...document.querySelectorAll<HTMLElement>("[data-doc] [data-toc]")]
      setItems(
        heads.map((h) => ({
          id: h.id,
          label: h.textContent ?? "",
          level: h.dataset.toc === "3" ? 3 : 2,
        }))
      )
      return heads
    }
    const heads = read()
    // The section in view is the last heading that has passed the line just
    // under the sticky admin bar.
    let frame = 0
    const spy = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        let current = heads[0]?.id ?? null
        for (const h of heads) if (h.getBoundingClientRect().top < 120) current = h.id
        // At the very bottom, the last heading wins even if it never reached the line.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = heads.at(-1)?.id ?? current
        setActive(current)
      })
    }
    spy()
    window.addEventListener("scroll", spy, { passive: true })
    window.addEventListener("resize", spy)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", spy)
      window.removeEventListener("resize", spy)
    }
  }, [locale])

  if (!items.length) return null
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  return (
    <nav aria-label={t("frame.onThisPage")} className="text-sm">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{t("frame.onThisPage")}</p>
      <ul className="flex flex-col border-l border-foreground/10">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => {
                const el = document.getElementById(item.id)
                if (!el) return
                e.preventDefault()
                el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
                history.replaceState(null, "", `#${item.id}`)
                setActive(item.id)
              }}
              className={cn(
                "-ml-px block truncate border-l-2 py-1 pl-3 text-[13px] transition-[color,border-color] duration-200 ease-out",
                item.level === 3 && "pl-6",
                active === item.id
                  ? "border-(--ga) font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** The frame every brand page shares: header with Copy page and prev/next,
 * the content column, "On this page" on wide screens, and prev/next at the
 * bottom. */
export function DocPage({ id, brand, children }: { id: BrandPageId; brand: BrandId; children: ReactNode }) {
  return (
    <GuideBrandContext.Provider value={brand}>
      <DocFrame id={id}>{children}</DocFrame>
    </GuideBrandContext.Provider>
  )
}

function DocFrame({ id, children }: { id: BrandPageId; children: ReactNode }) {
  const t = useBrandT()
  const brand = useGuideBrand()
  const href = useGuideHref()
  const { previous, next } = neighbours(id)
  const label = (p: BrandPageId) => t(`nav.${p}`)
  // Tell the shell (the sidebar's switcher, ⌘K) which brand this page shows.
  useEffect(() => guideBrandStore.set(brand.id), [brand.id])
  // The doc's accent bits follow the brand: its accent on light, its pale tint on dark (both
  // keep 3:1 against the page for lines and markers).
  const accent = {
    "--guide-accent": brand.accent,
    "--guide-accent-dark": brand.pale,
  } as React.CSSProperties
  return (
    <div
      style={accent}
      className="mx-auto flex w-full max-w-[72rem] gap-10 [--ga:var(--guide-accent)] [--ring:var(--ga)] xl:gap-14 dark:[--ga:var(--guide-accent-dark)]"
    >
      <article data-doc className="min-w-0 flex-1 xl:max-w-[48rem]">
        <header className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            {id === "overview" ? t("frame.guide") : <Link href={href(brandPagePath("overview"))} className="transition-colors duration-150 hover:text-foreground">{t("frame.guide")}</Link>}
            <span className="text-muted-foreground/50"> · </span>
            <span className="text-foreground/80 transition-colors duration-200">{brand.name}</span>
          </p>
          <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0 truncate text-3xl font-semibold tracking-[-0.03em]">{t(`pages.${id}.title`)}</h1>
            <div className="flex shrink-0 items-center gap-2">
              <span className="max-sm:hidden">
                <CopyPage id={id} />
              </span>
              {[
                { to: previous, icon: ArrowLeft, name: "previous" as const },
                { to: next, icon: ArrowRight, name: "next" as const },
              ].map(({ to, icon: Icon, name }) =>
                to ? (
                  <Tooltip key={name}>
                    <TooltipTrigger asChild>
                      <Link href={href(brandPagePath(to))} aria-label={`${t(`frame.${name}`)}: ${label(to)}`} className={iconButton}>
                        <Icon />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent>{label(to)}</TooltipContent>
                  </Tooltip>
                ) : (
                  <span key={name} aria-hidden className={cn(iconButton, "pointer-events-none opacity-40")}>
                    <Icon />
                  </span>
                )
              )}
            </div>
          </div>
          <p className="text-base text-pretty text-muted-foreground">{t(`pages.${id}.description`)}</p>
          <span className="sm:hidden">
            <CopyPage id={id} />
          </span>
        </header>

        <div className="mt-8">{children}</div>

        <nav aria-label={t("frame.pages")} className="mt-14 flex items-center justify-between gap-3 border-t border-foreground/10 pt-6">
          {previous ? (
            <Link href={href(brandPagePath(previous))} className={cn(buttonVariants({ variant: "outline" }), "transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]")}>
              <ArrowLeft data-icon="inline-start" />
              {label(previous)}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={href(brandPagePath(next))} className={cn(buttonVariants({ variant: "outline" }), "transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]")}>
              {label(next)}
              <ArrowRight data-icon="inline-end" />
            </Link>
          ) : null}
        </nav>
      </article>
      <aside className="hidden w-52 shrink-0 xl:block">
        <div className="sticky top-16 max-h-[calc(100dvh-5rem)] overflow-y-auto">
          <Toc />
        </div>
      </aside>
    </div>
  )
}
