import {
  BookOpen,
  ChartColumn,
  ChartNoAxesColumn,
  Globe,
  Images,
  FolderOpen,
  FileText,
  History,
  LayoutDashboard,
  LayoutGrid,
  Newspaper,
  Palette,
  PenTool,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react"

import { BRAND_PAGES } from "@/components/admin/brand-nav"

/*
 * The CMS's information architecture, in one place: the sidebar, the navbar's
 * page title, the loading shell and the ⌘K palette all read it (the pattern of
 * the RantAI Lakehouse console's `nav-config.ts`).
 *
 * Labels are message keys from the root of the CMS's messages
 * (`admin.nav.blog`, or another namespace such as `brand.nav.logos`), so an
 * area that owns its own messages can bring its own labels.
 */

export type AdminNavItem = {
  /** A stable id, unique across the config (React keys, tests). */
  id: string
  /** Message key from the root, e.g. `admin.nav.blog`. */
  labelKey: string
  href: string
  icon: LucideIcon
}

/**
 * A top-level entry of the main menu: one page (a row that links to it), or
 * a section of several pages. Entering a section swaps the sidebar to that
 * section's own view (its pages under "Back to menu"), as the Lakehouse
 * console does on a conversation.
 */
export type AdminNavGroup = {
  id: string
  /** The section's own label; a one-page group shows its page's label. */
  labelKey: string
  icon: LucideIcon
  items: AdminNavItem[]
}

/**
 * The brand guide's pages, a section of their own: the brand guide's list
 * (`BRAND_PAGES`), in its order, with its labels (`brand.nav.<id>`).
 */
export const BRAND_NAV_ITEMS: AdminNavItem[] = BRAND_PAGES.map((p) => ({
  id: `brand-${p.id}`,
  labelKey: `brand.nav.${p.id}`,
  href: p.path,
  icon: p.icon,
}))

/** The content the team edits every week: a section of its own. */
export const CONTENT_NAV_ITEMS: AdminNavItem[] = [
  { id: "blog", labelKey: "admin.nav.blog", href: "/admin/blog", icon: FileText },
  { id: "tags", labelKey: "admin.nav.tags", href: "/admin/tags", icon: Tag },
  { id: "books", labelKey: "admin.nav.books", href: "/admin/books", icon: BookOpen },
]

/** Brand Studio: the wall of posts to remix, and the designs saved from it. */
export const STUDIO_NAV_ITEMS: AdminNavItem[] = [
  { id: "studio-posts", labelKey: "admin.nav.studioPosts", href: "/admin/studio", icon: LayoutGrid },
  { id: "studio-designs", labelKey: "admin.nav.studioDesigns", href: "/admin/studio/designs", icon: FolderOpen },
  // Covers made with the Thumbnail generator Studio replaced: view only.
  { id: "studio-old-covers", labelKey: "admin.nav.studioOldCovers", href: "/admin/studio/old-covers", icon: History },
]

/** Analytics: where visitors to the five sites come from, and which Studio post brought them. */
export const ANALYTICS_NAV_ITEMS: AdminNavItem[] = [
  { id: "analytics-overview", labelKey: "analytics.nav.overview", href: "/admin/analytics", icon: ChartColumn },
  { id: "analytics-posts", labelKey: "analytics.nav.posts", href: "/admin/analytics/posts", icon: Images },
  { id: "analytics-sites", labelKey: "analytics.nav.sites", href: "/admin/analytics/sites", icon: Globe },
]

/** One page: a row that links straight to it. */
function page(id: string, href: string, icon: LucideIcon): AdminNavGroup {
  const labelKey = `admin.nav.${id}`
  return { id, labelKey, icon, items: [{ id, labelKey, href, icon }] }
}

/**
 * The main menu: Dashboard, the Content section, Studio, Analytics, Team,
 * and the Brand section. Studio is a daily tool, so it is a section of its own; to file
 * it under Brand instead, put `STUDIO_NAV_ITEMS` at the top of `BRAND_NAV_ITEMS`.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  page("dashboard", "/admin", LayoutDashboard),
  { id: "content", labelKey: "admin.nav.content", icon: Newspaper, items: CONTENT_NAV_ITEMS },
  { id: "studio", labelKey: "admin.nav.studio", icon: PenTool, items: STUDIO_NAV_ITEMS },
  { id: "analytics", labelKey: "analytics.nav.title", icon: ChartNoAxesColumn, items: ANALYTICS_NAV_ITEMS },
  page("team", "/admin/team", Users),
  { id: "brand", labelKey: "admin.nav.brand", icon: Palette, items: BRAND_NAV_ITEMS },
]

/** Whether a group is a section (several pages, its own sidebar view). */
export const isSection = (group: AdminNavGroup) => group.items.length > 1

export const ADMIN_NAV_SECTIONS: AdminNavGroup[] = ADMIN_NAV_GROUPS.filter(isSection)

export const ALL_ADMIN_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items)

/**
 * Pages under a sidebar entry with a title of their own (the editors). They
 * are not in the sidebar; their entry stays lit while they are open.
 */
export const ADMIN_SECONDARY_TITLES: { pattern: string; labelKey: string }[] = [
  // The brand guide's overview is titled after the section, not "Overview".
  { pattern: "/admin/brand", labelKey: "admin.nav.brand" },
  // Studio's wall is titled after the section.
  { pattern: "/admin/studio", labelKey: "admin.nav.studio" },
  // Analytics' overview is titled after the section.
  { pattern: "/admin/analytics", labelKey: "analytics.nav.title" },
  { pattern: "/admin/blog/new", labelKey: "admin.titles.newPost" },
  { pattern: "/admin/blog/[id]/edit", labelKey: "admin.titles.editPost" },
  { pattern: "/admin/tags/new", labelKey: "admin.titles.newTag" },
  { pattern: "/admin/tags/[id]/edit", labelKey: "admin.titles.editTag" },
  { pattern: "/admin/books/new", labelKey: "admin.titles.newBook" },
  { pattern: "/admin/books/[id]/edit", labelKey: "admin.titles.editBook" },
  { pattern: "/admin/team/new", labelKey: "admin.titles.newMember" },
  { pattern: "/admin/team/[id]/edit", labelKey: "admin.titles.editMember" },
]

function normalize(pathname: string): string {
  return pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/"
}

/** An entry's href matches the path itself or a page below it; the dashboard only itself. */
function hrefMatches(href: string, path: string): boolean {
  if (href === "/admin") return path === "/admin"
  return path === href || path.startsWith(`${href}/`)
}

/**
 * The sidebar entry to light for a pathname: the longest href that matches,
 * so a nested page lights its closest entry (`/admin/brand/logos` lights
 * Logos, not Overview) and an editor lights its list.
 */
export function activeAdminHref(pathname: string): string | undefined {
  const path = normalize(pathname)
  return ALL_ADMIN_NAV_ITEMS.filter((item) => hrefMatches(item.href, path)).sort(
    (a, b) => b.href.length - a.href.length
  )[0]?.href
}

/** The group holding the active entry. */
export function activeAdminGroup(pathname: string): AdminNavGroup | undefined {
  const href = activeAdminHref(pathname)
  return href ? ADMIN_NAV_GROUPS.find((g) => g.items.some((it) => it.href === href)) : undefined
}

/** The section the page belongs to, whose view the sidebar shows; none for a one-page entry. */
export function activeAdminSection(pathname: string): AdminNavGroup | undefined {
  const group = activeAdminGroup(pathname)
  return group && isSection(group) ? group : undefined
}

/** Whether a route pattern (`[id]` = any one segment) matches a pathname. */
export function routeMatches(pattern: string, pathname: string): boolean {
  const patternParts = normalize(pattern).split("/")
  const pathParts = normalize(pathname).split("/")
  if (patternParts.length !== pathParts.length) return false
  return patternParts.every((part, i) =>
    part.startsWith("[") && part.endsWith("]") ? pathParts[i].length > 0 : part === pathParts[i]
  )
}

/**
 * The navbar's title for a pathname, as a message key: an editor's own title
 * first, then the entry it belongs to. `undefined` for a path no entry names.
 */
export function pageTitleKey(pathname: string): string | undefined {
  const secondary = ADMIN_SECONDARY_TITLES.find((s) => routeMatches(s.pattern, pathname))
  if (secondary) return secondary.labelKey
  const href = activeAdminHref(pathname)
  return ALL_ADMIN_NAV_ITEMS.find((item) => item.href === href)?.labelKey
}
