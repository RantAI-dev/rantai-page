"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ChevronDown, ChevronRight } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarRail,
  SIDEBAR_FADE,
  SIDEBAR_MOTION,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import {
  ADMIN_NAV_GROUPS,
  activeAdminGroup,
  activeAdminHref,
  type AdminNavGroup,
  type AdminNavItem,
} from "./nav-config"
import {
  ACCOUNT_AVATAR_CLASS,
  ACCOUNT_CARD_CLASS,
  SIDEBAR_CLASS,
  SIDEBAR_CONTENT_CLASS,
  SIDEBAR_FOOTER_CLASS,
  SIDEBAR_GROUP_CLASS,
  SIDEBAR_MENU_CLASS,
  SIDEBAR_SUB_CLASS,
  initialsOf,
  navRowClass,
} from "./sidebar-classes"
import { useSidebarGroups } from "./use-sidebar-groups"
import { UserMenu } from "./user-menu"

/** The CMS's name beside the logo. A product name: not translated. */
export const CMS_NAME = "RantAI CMS"

const DEFAULT_OPEN_IDS = ADMIN_NAV_GROUPS.filter((g) => g.defaultOpen).map((g) => g.id)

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
        {/* A 32 px slot (the rail's icon column). The official logo, never recoloured: on the dark
            sidebar it sits on its white app-icon tile (DESIGN.md §5); the PNG's own margin is the
            tile's padding. */}
        <span className="grid size-8 shrink-0 place-items-center" aria-hidden>
          <span className="grid size-7 place-items-center overflow-hidden rounded-md dark:bg-white">
            <Image src="/rant-ai.png" alt="" width={56} height={56} className="size-7" priority />
          </span>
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

type FlyoutState = { id: string; top: number; left: number } | null

/**
 * The CMS's sidebar, ported from the RantAI Lakehouse console's `AppSidebar`:
 *
 *  · a one-page entry is a row that links to its page;
 *  · a section (Brand) opens and closes in place when expanded, its pages
 *    nested under a line, and opens a flyout of its pages on the icon rail;
 *  · the account card at the bottom is the account menu's one trigger.
 */
export function AdminSidebar({ email }: { email: string | null }) {
  const t = useTranslations()
  const pathname = usePathname()
  const activeHref = activeAdminHref(pathname)
  const { state, isMobile, setOpenMobile } = useSidebar()
  const iconMode = state === "collapsed" && !isMobile
  const activeGroup = activeAdminGroup(pathname)
  const { isOpen: isGroupOpen, toggle: toggleGroup } = useSidebarGroups({
    activeId: activeGroup?.id,
    defaultOpenIds: DEFAULT_OPEN_IDS,
  })

  const [flyoutState, setFlyout] = React.useState<FlyoutState>(null)
  // The flyout belongs to the icon rail: expanding the sidebar puts it away for good.
  const [flyoutRail, setFlyoutRail] = React.useState(iconMode)
  if (flyoutRail !== iconMode) {
    setFlyoutRail(iconMode)
    setFlyout(null)
  }
  const flyout = iconMode ? flyoutState : null
  const flyoutRef = React.useRef<HTMLDivElement>(null)
  const closeFlyout = React.useCallback(() => setFlyout(null), [])

  // Moving to another page closes the flyout and, on a phone, the sheet.
  const lastPath = React.useRef(pathname)
  React.useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    closeFlyout()
    setOpenMobile(false)
  }, [pathname, closeFlyout, setOpenMobile])

  React.useEffect(() => {
    if (!flyout) return
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (flyoutRef.current?.contains(target)) return
      if ((target as HTMLElement)?.closest?.("[data-section-trigger]")) return
      setFlyout(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFlyout(null)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [flyout])

  const openFlyout = (id: string, el: HTMLElement) => {
    if (flyout?.id === id) return setFlyout(null)
    const r = el.getBoundingClientRect()
    setFlyout({ id, top: r.top, left: r.right + 8 })
  }

  /** One page row in a section (nested) or in the flyout (with its icon). */
  const linkRow = (item: AdminNavItem, active: boolean, showIcon = true) => {
    const Icon = item.icon
    return (
      <Link
        href={item.href}
        onClick={closeFlyout}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden ring-sidebar-ring transition-colors duration-150 ease-ui focus-visible:ring-2",
          active
            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        )}
      >
        {showIcon ? <Icon className="size-4 shrink-0" /> : null}
        <span className="truncate">{t(item.labelKey)}</span>
      </Link>
    )
  }

  const renderEntry = (group: AdminNavGroup) => {
    const single = group.items.length === 1
    const first = group.items[0]
    const Icon = group.icon
    const label = t(single ? first.labelKey : group.labelKey)
    const active = group.items.some((it) => it.href === activeHref)

    if (single) {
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
    }

    // A section. Expanded, the row folds its pages open and shut in place; on the icon rail the
    // same row opens a flyout of them. One element in both states, so nothing swaps as the
    // sidebar moves: its box narrows, its label fades and its pages fold away with it.
    const expanded = !iconMode && isGroupOpen(group.id)
    const flyoutOpen = iconMode && flyout?.id === group.id
    const lit = iconMode ? active || flyoutOpen : active && !expanded
    return (
      <SidebarMenuItem key={group.id}>
        <SidebarMenuButton
          isActive={lit}
          className={navRowClass(lit)}
          data-section-trigger
          title={iconMode ? label : undefined}
          aria-expanded={iconMode ? flyoutOpen : expanded}
          onClick={(e) => (iconMode ? openFlyout(group.id, e.currentTarget) : toggleGroup(group.id))}
        >
          <Icon className="size-4 shrink-0" />
          <span className={cn("flex-1 truncate text-left leading-5", SIDEBAR_FADE)}>{label}</span>
          <ChevronRight
            className={cn(
              "size-3.5 shrink-0 text-sidebar-foreground/50 transition-[rotate,opacity] duration-200 ease-ui",
              expanded && "rotate-90",
              "group-data-[collapsible=icon]:opacity-0"
            )}
            aria-hidden
          />
        </SidebarMenuButton>
        {/* The pages fold (0fr) and unfold (1fr) in the sidebar's time; folded they are inert. */}
        <div
          className={cn(
            "grid transition-[grid-template-rows]",
            SIDEBAR_MOTION,
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
          inert={!expanded}
        >
          <div className="min-h-0 overflow-hidden">
            <SidebarMenuSub className={SIDEBAR_SUB_CLASS}>
              {group.items.map((item) => (
                <SidebarMenuSubItem key={item.id}>{linkRow(item, item.href === activeHref, false)}</SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </div>
        </div>
      </SidebarMenuItem>
    )
  }

  const flyoutGroup = ADMIN_NAV_GROUPS.find((g) => g.id === flyout?.id)
  const name = email ?? t("admin.shell.account.fallbackName")

  return (
    <Sidebar collapsible="icon" side="left" className={SIDEBAR_CLASS}>
      <SidebarBrand />

      <SidebarContent className={cn(SIDEBAR_CONTENT_CLASS, "no-scrollbar overflow-y-auto")}>
        <SidebarGroup className={SIDEBAR_GROUP_CLASS}>
          <SidebarMenu className={SIDEBAR_MENU_CLASS}>{ADMIN_NAV_GROUPS.map(renderEntry)}</SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* The flyout (icon rail only): the section's pages, beside the row that opened it. */}
      {flyout && flyoutGroup
        ? createPortal(
            <div
              ref={flyoutRef}
              role="menu"
              aria-label={t(flyoutGroup.labelKey)}
              style={{
                position: "fixed",
                top: Math.max(8, Math.min(flyout.top, window.innerHeight - 40 - flyoutGroup.items.length * 34)),
                left: flyout.left,
              }}
              className="z-[60] w-56 origin-left rounded-xl border border-sidebar-border bg-sidebar p-1.5 text-sidebar-foreground shadow-2xl transition-[opacity,scale] duration-150 ease-ui starting:scale-[0.97] starting:opacity-0"
            >
              <p className="px-2 py-1 text-[11px] font-medium tracking-wide text-sidebar-foreground/60 uppercase">
                {t(flyoutGroup.labelKey)}
              </p>
              {flyoutGroup.items.map((item) => (
                <React.Fragment key={item.id}>{linkRow(item, item.href === activeHref)}</React.Fragment>
              ))}
            </div>,
            document.body
          )
        : null}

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
                className={cn(
                  ACCOUNT_CARD_CLASS,
                  "hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent"
                )}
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
                <ChevronDown
                  className={cn("ml-auto size-4 shrink-0 text-sidebar-foreground/60", SIDEBAR_FADE)}
                  aria-hidden
                />
              </SidebarMenuButton>
            </UserMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-label={t("admin.shell.toggleSidebar")} />
    </Sidebar>
  )
}
