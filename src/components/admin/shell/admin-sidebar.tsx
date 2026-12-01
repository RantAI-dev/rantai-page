"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SIDEBAR_FADE,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import {
  ADMIN_NAV_GROUPS,
  activeAdminGroup,
  activeAdminHref,
  activeAdminSection,
  isSection,
  type AdminNavGroup,
} from "./nav-config"
import {
  ACCOUNT_AVATAR_CLASS,
  ACCOUNT_CARD_CLASS,
  SIDEBAR_CLASS,
  SIDEBAR_CONTENT_CLASS,
  SIDEBAR_FOOTER_CLASS,
  SIDEBAR_GROUP_CLASS,
  SIDEBAR_MENU_CLASS,
  SIDEBAR_VIEW_PANE_CLASS,
  initialsOf,
  navRowClass,
} from "./sidebar-classes"
import { UserMenu } from "./user-menu"
import { GuideBrandSwitcher, useCurrentGuideBrand } from "@/components/admin/guide-brand-switcher"
import { withGuideBrand } from "@/lib/brand/selection"

/** The CMS's name beside the logo. A product name: not translated. */
export const CMS_NAME = "RantAI CMS"

/**
 * The sidebar's header: the logo and the CMS's name, as tall as the navbar
 * (`--app-navbar-h`) so their bottom borders make one straight line. Nothing
 * in it depends on the page, so the loading shell draws this same component.
 */
export function SidebarBrand() {
  return (
    <SidebarHeader className="flex h-(--app-navbar-h) shrink-0 flex-col justify-center border-b border-sidebar-border px-2 py-0">
      <Link
        href="/admin"
        className="flex min-w-0 items-center justify-start gap-2 rounded-md outline-hidden ring-sidebar-ring focus-visible:ring-2"
      >
        {/* A 32 px slot (the rail's icon column). The official logo, full colour on the light
            sidebar; on the dark one, its pure-white version (DESIGN.md §5: mono white is allowed on
            dark app UI, where a white tile would be heavy). Both are in the page and CSS picks one
            by the `.dark` class, so nothing flashes on load or when the theme changes. Both are
            decorative: the link's name is the CMS name beside them, which a hidden image's alt
            text would only repeat (and in dark mode the full-colour one is not rendered at all).
            Sized by ink, not box (DESIGN.md §5): both files hold the mark at 95% × 76% of the
            square, so a 24 px box gives about 23 × 18 px of ink, close to the Lakehouse console's
            mark beside its name, and the same in both themes. */}
        <span className="grid size-8 shrink-0 place-items-center">
          <Image src="/rant-ai.png" alt="" aria-hidden width={48} height={48} className="size-6 dark:hidden" priority />
          <Image
            src="/brand/logos/rantai-mono-white-512.png"
            alt=""
            aria-hidden
            width={48}
            height={48}
            className="hidden size-6 dark:block"
            priority
          />
        </span>
        <span className={cn("grid min-w-0 flex-1 gap-0.5 whitespace-nowrap leading-none", SIDEBAR_FADE)}>
          <span className="truncate text-sm font-semibold tracking-[-0.084px] text-sidebar-foreground">
            {CMS_NAME}
          </span>
        </span>
      </Link>
    </SidebarHeader>
  )
}

/**
 * The CMS's sidebar, on the RantAI Lakehouse console's model:
 *
 *  · the main menu: one-page entries link to their page; a section (Content,
 *    Brand) links to its first page and swaps the sidebar to its own view;
 *  · a section's view: "Back to menu", the section's name, its pages. It is
 *    what shows on any page inside the section. "Back to menu" slides the
 *    main menu back without leaving the page; going to a page outside the
 *    section brings the menu back too;
 *  · the two views sit side by side and slide together (`SIDEBAR_VIEW_PANE_CLASS`),
 *    so the width never changes; the one out of view is inert. Collapsed to
 *    the icon rail, both views are icons with tooltips;
 *  · under both views, the public site; in the footer, the account card.
 */
export function AdminSidebar({
  email,
  guideBrandCookie,
}: {
  email: string | null
  /** The brand guide's remembered brand (the `brand-guide-brand` cookie), for its switcher. */
  guideBrandCookie: string | null
}) {
  const t = useTranslations()
  const guideBrand = useCurrentGuideBrand(guideBrandCookie)
  // The brand guide's links keep the brand on screen.
  const sectionHref = (group: AdminNavGroup, href: string) =>
    group.id === "brand" ? withGuideBrand(href, guideBrand) : href
  const [sectionScrolled, setSectionScrolled] = React.useState(false)
  const pathname = usePathname()
  const activeHref = activeAdminHref(pathname)
  const activeGroup = activeAdminGroup(pathname)
  const routeSection = activeAdminSection(pathname)
  const { state, isMobile, setOpenMobile } = useSidebar()
  const iconMode = state === "collapsed" && !isMobile

  // "Back to menu" holds for this visit only: any page change drops it, so a page inside a
  // section opens on the section's view again.
  const [backed, setBacked] = React.useState<{ path: string } | null>(null)
  const showSection = routeSection && backed?.path !== pathname ? routeSection : undefined

  // The section view keeps its last section while it slides out, so it never empties mid-move.
  const [shownSection, setShownSection] = React.useState<AdminNavGroup | undefined>(routeSection)
  if (showSection && showSection !== shownSection) setShownSection(showSection)
  const sectionIn = Boolean(showSection)

  // The view that gets the focus once it has moved in, when the person asked for the move.
  const contentRef = React.useRef<HTMLDivElement>(null)
  const focusOnArrival = React.useRef<string | null>(null)
  React.useEffect(() => {
    const target = focusOnArrival.current
    if (!target) return
    focusOnArrival.current = null
    contentRef.current?.querySelector<HTMLElement>(`[data-view-focus="${target}"]`)?.focus({ preventScroll: true })
  }, [sectionIn, pathname])

  // On a phone, choosing a page closes the sheet; entering a section keeps it open on the
  // section's pages.
  const keepSheet = React.useRef(false)
  const lastPath = React.useRef(pathname)
  React.useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    if (keepSheet.current) keepSheet.current = false
    else setOpenMobile(false)
  }, [pathname, setOpenMobile])

  const backToMenu = () => {
    focusOnArrival.current = `menu-${routeSection?.id}`
    setBacked({ path: pathname })
  }

  const menuEntry = (group: AdminNavGroup) => {
    const first = group.items[0]
    const Icon = group.icon
    const label = t(isSection(group) ? group.labelKey : first.labelKey)
    const active = activeGroup?.id === group.id
    if (!isSection(group))
      return (
        <SidebarMenuItem key={group.id}>
          <SidebarMenuButton asChild isActive={active} tooltip={label} className={navRowClass(active)}>
            <Link href={first.href} aria-current={active ? "page" : undefined}>
              <Icon className="size-4 shrink-0" />
              <span className={cn("truncate leading-5", SIDEBAR_FADE)}>{label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )
    // A section: goes to its first page, and its view slides in. From inside the section (after
    // "Back to menu"), it slides the view back in place.
    return (
      <SidebarMenuItem key={group.id}>
        <SidebarMenuButton asChild isActive={active} tooltip={label} className={navRowClass(active)}>
          <Link
            href={sectionHref(group, first.href)}
            data-view-focus={`menu-${group.id}`}
            onClick={() => {
              focusOnArrival.current = "section"
              keepSheet.current = isMobile
              setBacked(null)
            }}
          >
            <Icon className="size-4 shrink-0" />
            <span className={cn("flex-1 truncate leading-5", SIDEBAR_FADE)}>{label}</span>
            <ChevronRight className={cn("size-3.5 shrink-0 text-sidebar-foreground/50", SIDEBAR_FADE)} aria-hidden />
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  const name = email ?? t("admin.shell.account.fallbackName")
  const section = shownSection

  return (
    <Sidebar collapsible="icon" side="left" className={SIDEBAR_CLASS}>
      <SidebarBrand />

      <SidebarContent className={cn(SIDEBAR_CONTENT_CLASS, "gap-0 overflow-hidden")}>
        {/* The two views fill the space above the site row. The main menu leaves to the left as a
            section's view comes in from the right. */}
        <div ref={contentRef} className="relative min-h-0 flex-1">
        <div
          className={cn(
            SIDEBAR_VIEW_PANE_CLASS,
            "no-scrollbar overflow-y-auto group-data-[collapsible=icon]:overflow-hidden",
            sectionIn && "-translate-x-full"
          )}
          inert={sectionIn}
          data-sidebar-view="menu"
        >
          <SidebarGroup className={SIDEBAR_GROUP_CLASS}>
            <SidebarMenu className={SIDEBAR_MENU_CLASS}>{ADMIN_NAV_GROUPS.map(menuEntry)}</SidebarMenu>
          </SidebarGroup>
        </div>

        <div
          className={cn(
            SIDEBAR_VIEW_PANE_CLASS,
            "no-scrollbar overflow-y-auto group-data-[collapsible=icon]:overflow-hidden",
            !sectionIn && "translate-x-full"
          )}
          inert={!sectionIn}
          data-sidebar-view="section"
          onScroll={(e) => setSectionScrolled(e.currentTarget.scrollTop > 0)}
        >
          {section ? (
            <>
              {/* "Menu" stays at the top while the section scrolls under it: the sidebar's colour
                  behind it, and a soft fade under it only once something is beneath. */}
              <div className="sticky top-0 z-10 bg-sidebar px-2 pt-2 pb-0.5">
                <SidebarMenu className={SIDEBAR_MENU_CLASS}>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip={t("admin.shell.backToMenu")}
                      aria-label={t("admin.shell.backToMenu")}
                      className={cn(navRowClass(false), "relative justify-center")}
                      data-view-focus="section"
                      onClick={backToMenu}
                    >
                      {/* The chevron at the row's left edge; the label centred in the full row. */}
                      <ChevronLeft className="absolute left-2 size-4 shrink-0" />
                      <span className={cn("truncate leading-5", SIDEBAR_FADE)}>{t("admin.shell.menu")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-full h-3 bg-gradient-to-b from-sidebar to-transparent transition-opacity duration-150 ease-ui",
                    sectionScrolled ? "opacity-100" : "opacity-0"
                  )}
                />
              </div>
            <SidebarGroup className={cn(SIDEBAR_GROUP_CLASS, "pt-1")}>
              <SidebarMenu className={SIDEBAR_MENU_CLASS}>
                {section.id === "brand" ? (
                  <SidebarMenuItem className="mb-1">
                    <GuideBrandSwitcher cookieBrand={guideBrandCookie} />
                  </SidebarMenuItem>
                ) : null}
                {/* The section's name, where its pages start; on the rail it fades, its row stays,
                    so no icon moves as the sidebar collapses. */}
                <li
                  className={cn(
                    "flex h-8 items-end px-2 pb-1 text-xs font-medium whitespace-nowrap text-sidebar-foreground/60",
                    SIDEBAR_FADE
                  )}
                  aria-hidden
                >
                  {t(section.labelKey)}
                </li>
                {section.items.map((item) => {
                  const active = item.href === activeHref
                  const label = t(item.labelKey)
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton asChild isActive={active} tooltip={label} className={navRowClass(active)}>
                        <Link href={sectionHref(section, item.href)} aria-current={active ? "page" : undefined}>
                          <Icon className="size-4 shrink-0" />
                          <span className={cn("truncate leading-5", SIDEBAR_FADE)}>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
            </>
          ) : null}
        </div>
        </div>

        {/* The public site, in a new tab: the last row of the navigation, pinned under both views
            (owner 2026-12-01). The footer holds the account card alone. */}
        <SidebarGroup className={cn(SIDEBAR_GROUP_CLASS, "shrink-0")}>
          <SidebarMenu className={SIDEBAR_MENU_CLASS}>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={t("admin.shell.openSite")} className={navRowClass(false)}>
                <a href="/" target="_blank" rel="noopener">
                  <ExternalLink className="size-4 shrink-0" />
                  <span className={cn("truncate leading-5", SIDEBAR_FADE)}>{t("admin.shell.openSite")}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className={SIDEBAR_FOOTER_CLASS}>
        <SidebarMenu>
          <SidebarMenuItem>
            {/* The account menu's one trigger (Lakehouse BI-61): avatar, name, chevron; the
                role and email are in the menu's header. Collapsed, the avatar alone opens it. */}
            <UserMenu
              email={email}
              side={iconMode ? "right" : "top"}
              align={iconMode ? "end" : "start"}
              tooltip={iconMode ? name : undefined}
            >
              <SidebarMenuButton
                aria-label={t("admin.shell.account.menu", { name })}
                className={cn(ACCOUNT_CARD_CLASS, "hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent")}
              >
                <span className={ACCOUNT_AVATAR_CLASS} aria-hidden>
                  {initialsOf(name)}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-left text-sm font-medium whitespace-nowrap text-sidebar-foreground",
                    SIDEBAR_FADE
                  )}
                >
                  {name}
                </span>
                <ChevronDown className={cn("ml-auto size-4 shrink-0 text-sidebar-foreground/60", SIDEBAR_FADE)} aria-hidden />
              </SidebarMenuButton>
            </UserMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-label={t("admin.shell.toggleSidebar")} />
    </Sidebar>
  )
}
