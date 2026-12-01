"use client"

import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ExternalLink, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CMS_NAME } from "./admin-sidebar"
import { openCommandPalette } from "./command-palette"
import { LanguageToggle } from "./language-toggle"
import { pageTitleKey } from "./nav-config"

/*
 * The navbar's boxes, ported 1:1 from the Lakehouse console (`app-navbar.tsx`)
 * and shared with the loading shell. As tall as `--app-navbar-h` (48 px): its
 * 32 px controls with 8 px above, below and at both side edges. The sidebar's
 * logo row reads the same variable, so their bottom borders make one line.
 */
export const NAVBAR_CLASS =
  "sticky top-0 z-20 flex h-(--app-navbar-h) shrink-0 items-center gap-4 border-b border-border bg-background/90 px-2 backdrop-blur-md"
// Two columns on a phone, where the search is hidden, so the right-hand controls stay at the right
// edge (with three, they slid into the empty middle column); three from `md`.
export const NAVBAR_GRID_CLASS =
  "grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
export const NAVBAR_TRIGGER_CLASS = "size-8 shrink-0 rounded-lg"
const NAVBAR_ICON_BUTTON_CLASS =
  "size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"

/** The page's title at the navbar's left, from the nav config. */
export function NavbarTitle() {
  const t = useTranslations()
  const key = pageTitleKey(usePathname())
  return (
    <div className="hidden min-w-0 sm:block">
      <p className="truncate text-sm font-semibold text-foreground">{key ? t(key) : CMS_NAME}</p>
    </div>
  )
}

/** The box in the middle of the navbar that opens ⌘K: about 400 px, narrower on a small laptop, hidden on a phone. */
export function NavbarSearch() {
  const t = useTranslations("admin.shell.search")
  return (
    <div className="relative hidden w-72 md:block lg:w-[25rem]">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 shrink-0 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        readOnly
        onClick={() => openCommandPalette()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            openCommandPalette()
          }
        }}
        placeholder={t("placeholder")}
        className="h-8 w-full cursor-pointer rounded-lg border-border bg-muted/40 py-2 pr-14 pl-9 text-sm leading-5 shadow-none transition-[background-color,border-color] duration-150 ease-ui placeholder:text-muted-foreground hover:bg-muted/70 focus-visible:bg-background"
        aria-label={t("open")}
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 hidden h-5 -translate-y-1/2 items-center rounded border border-border bg-background px-1.5 font-mono text-[10px] text-muted-foreground lg:flex">
        ⌘ K
      </kbd>
    </div>
  )
}

/**
 * The sticky top bar on every CMS page, three columns so the search sits in
 * the middle of the content area whatever the sidebar does.
 * Left: sidebar toggle and the page's title. Middle: ⌘K. Right: open the
 * public site, and the EN · ID switch. The account menu is the sidebar's
 * footer card, as in the Lakehouse console.
 */
export function AdminNavbar() {
  const t = useTranslations("admin.shell")
  return (
    <header className={NAVBAR_CLASS}>
      <div className={NAVBAR_GRID_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger variant="ghost" size="icon" className={NAVBAR_TRIGGER_CLASS} aria-label={t("toggleSidebar")} />
            </TooltipTrigger>
            <TooltipContent className="hidden md:inline-flex">
              {t("toggleSidebar")}
              <kbd className="ml-1 font-sans text-background/70">⌘B</kbd>
            </TooltipContent>
          </Tooltip>
          <NavbarTitle />
        </div>
        <NavbarSearch />
        <div className="flex min-w-0 items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className={NAVBAR_ICON_BUTTON_CLASS} asChild>
                <a href="/" target="_blank" rel="noopener" aria-label={t("openSite")}>
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("openSite")}</TooltipContent>
          </Tooltip>
          <LanguageToggle />
        </div>
      </div>
    </header>
  )
}
