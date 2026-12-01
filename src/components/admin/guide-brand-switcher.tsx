"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Check, ChevronsUpDown } from "lucide-react"

import {
  GUIDE_BRAND_COOKIE,
  GUIDE_BRAND_COOKIE_MAX_AGE,
  GUIDE_BRAND_PARAM,
  isBrandId,
  resolveGuideBrand,
} from "@/lib/brand/selection"
import { BRANDS, LOGO_RULES, getBrand, type Brand, type BrandId } from "@/lib/brand/tokens"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton, SIDEBAR_FADE, useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

/*
 * The brand the guide shows, shared by the guide's pages and the shell (the
 * sidebar's switcher, ⌘K). A brand page publishes the brand the server
 * resolved for it (`?brand=`, then the cookie), so the switcher always
 * matches the page; before a page has published, the switcher resolves the
 * same way from the URL and the cookie the layout read.
 */

let current: BrandId | null = null
const listeners = new Set<() => void>()

export const guideBrandStore = {
  get: () => current,
  set(brand: BrandId) {
    if (current === brand) return
    current = brand
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

/** The brand on screen: what the page published, else the URL, else the cookie. */
export function useCurrentGuideBrand(cookieBrand: string | null | undefined): BrandId {
  const params = useSearchParams()
  const published = React.useSyncExternalStore(guideBrandStore.subscribe, guideBrandStore.get, () => null)
  return published ?? resolveGuideBrand(params.get(GUIDE_BRAND_PARAM), cookieBrand)
}

function writeCookie(brand: BrandId) {
  document.cookie = `${GUIDE_BRAND_COOKIE}=${brand}; path=/; max-age=${GUIDE_BRAND_COOKIE_MAX_AGE}; samesite=lax`
}

/** Switches the guide to a brand: remembered (cookie) and in the URL, on the same page. */
export function useSwitchGuideBrand() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return React.useCallback(
    (brand: BrandId) => {
      if (!isBrandId(brand)) return
      writeCookie(brand)
      guideBrandStore.set(brand)
      const next = new URLSearchParams(params.toString())
      next.set(GUIDE_BRAND_PARAM, brand)
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    },
    [router, pathname, params]
  )
}

/** The brand's logo on its white tile, at a given size. */
function Tile({ brand, className }: { brand: Brand; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center bg-white ring-1 ring-black/10", className)}
      style={{ borderRadius: `${LOGO_RULES.tile.radius * 100}%` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static logo */}
      <img src={encodeURI(brand.logo.src)} alt="" className="size-[62%] object-contain" />
    </span>
  )
}

/**
 * The Brand section's switcher, under "Menu" in the sidebar (the Lakehouse
 * console's tenant switcher): the brand's tile, its name and a chevron; the
 * menu lists the five brands. On the icon rail it is the tile alone and the
 * menu opens to the right.
 */
export function GuideBrandSwitcher({ cookieBrand }: { cookieBrand: string | null }) {
  const t = useTranslations("brand.switcher")
  const { state, isMobile } = useSidebar()
  const iconMode = state === "collapsed" && !isMobile
  const brandId = useCurrentGuideBrand(cookieBrand)
  const brand = getBrand(brandId)
  const switchTo = useSwitchGuideBrand()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          tooltip={iconMode ? `${t("label")}: ${brand.name}` : undefined}
          aria-label={`${t("label")}: ${brand.name}`}
          className="h-10 gap-2 rounded-lg px-1.5 ring-1 ring-sidebar-border transition-[background-color,box-shadow] duration-150 ease-ui hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-1! group-data-[collapsible=icon]:ring-0"
        >
          <Tile brand={brand} className="size-7 group-data-[collapsible=icon]:size-6" />
          <span className={cn("grid min-w-0 flex-1 text-left leading-tight", SIDEBAR_FADE)}>
            <span className="truncate text-[11px] text-sidebar-foreground/60">{t("label")}</span>
            <span className="truncate text-sm font-medium text-sidebar-foreground">{brand.name}</span>
          </span>
          <ChevronsUpDown className={cn("size-4 shrink-0 text-sidebar-foreground/50", SIDEBAR_FADE)} aria-hidden />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={iconMode ? "right" : "bottom"}
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-60"
      >
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("choose")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={brandId} onValueChange={(v) => isBrandId(v) && switchTo(v)}>
          {BRANDS.map((b) => (
            <DropdownMenuRadioItem key={b.id} value={b.id} className="gap-2.5 pr-2 pl-2 [&>span:first-child]:hidden">
              <Tile brand={b} className="size-6" />
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              <span className="size-2.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: b.accent }} aria-hidden />
              <Check className={cn("size-4 shrink-0", b.id === brandId ? "opacity-100" : "opacity-0")} aria-hidden />
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
