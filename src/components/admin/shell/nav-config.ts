import {
  BookOpen,
  FileText,
  Grid3x3,
  ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  MessageSquareQuote,
  Palette,
  Share2,
  Shapes,
  SquareRoundCorner,
  SwatchBook,
  Tag,
  Type,
  Users,
  type LucideIcon,
} from "lucide-react"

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

export type AdminNavGroup = {
  id: string
  /** The section's own label; a one-page group shows its page's label. */
  labelKey: string
  icon: LucideIcon
  items: AdminNavItem[]
  /** Starts open on a first visit (the group of the current page is always open). */
  defaultOpen?: boolean
}

/**
 * The brand guide's pages, a section of their own. Kept as one list so the
 * brand guide (`feat/brand-guide`) can replace it with its own export.
 */
export const BRAND_NAV_ITEMS: AdminNavItem[] = [
  { id: "brand-overview", labelKey: "admin.nav.brandOverview", href: "/admin/brand", icon: LayoutGrid },
  { id: "brand-logos", labelKey: "admin.nav.brandLogos", href: "/admin/brand/logos", icon: Shapes },
  { id: "brand-colors", labelKey: "admin.nav.brandColors", href: "/admin/brand/colors", icon: SwatchBook },
  { id: "brand-typography", labelKey: "admin.nav.brandTypography", href: "/admin/brand/typography", icon: Type },
  { id: "brand-shape", labelKey: "admin.nav.brandShape", href: "/admin/brand/shape", icon: SquareRoundCorner },
  { id: "brand-voice", labelKey: "admin.nav.brandVoice", href: "/admin/brand/voice", icon: MessageSquareQuote },
  { id: "brand-social", labelKey: "admin.nav.brandSocial", href: "/admin/brand/social", icon: Share2 },
  { id: "brand-patterns", labelKey: "admin.nav.brandPatterns", href: "/admin/brand/patterns", icon: Grid3x3 },
]

/** One page: a row that links straight to it. */
function page(id: string, href: string, icon: LucideIcon): AdminNavGroup {
  const labelKey = `admin.nav.${id}`
  return { id, labelKey, icon, items: [{ id, labelKey, href, icon }] }
}

/**
 * Content first (what is edited every week), then the design assets. The
 * brand guide is the one section with sub-pages: expanded, it folds open in
 * place; on the icon rail, it opens a flyout.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  page("dashboard", "/admin", LayoutDashboard),
  page("blog", "/admin/blog", FileText),
  page("tags", "/admin/tags", Tag),
  page("books", "/admin/books", BookOpen),
  page("team", "/admin/team", Users),
  page("thumbnail", "/admin/thumbnail", ImageIcon),
  { id: "brand", labelKey: "admin.nav.brand", icon: Palette, items: BRAND_NAV_ITEMS },
]

export const ALL_ADMIN_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items)

/**
 * Pages under a sidebar entry with a title of their own (the editors). They
 * are not in the sidebar; their entry stays lit while they are open.
 */
export const ADMIN_SECONDARY_TITLES: { pattern: string; labelKey: string }[] = [
  { pattern: "/admin/blog/new", labelKey: "admin.titles.newPost" },
  { pattern: "/admin/blog/[id]/edit", labelKey: "admin.titles.editPost" },
  { pattern: "/admin/tags/new", labelKey: "admin.titles.newTag" },
  { pattern: "/admin/tags/[id]/edit", labelKey: "admin.titles.editTag" },
  { pattern: "/admin/books/new", labelKey: "admin.titles.newBook" },
  { pattern: "/admin/books/[id]/edit", labelKey: "admin.titles.editBook" },
  { pattern: "/admin/team/new", labelKey: "admin.titles.newMember" },
  { pattern: "/admin/team/[id]/edit", labelKey: "admin.titles.editMember" },
  { pattern: "/admin/thumbnail/new", labelKey: "admin.titles.newThumbnail" },
  { pattern: "/admin/thumbnail/[id]", labelKey: "admin.titles.editThumbnail" },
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
