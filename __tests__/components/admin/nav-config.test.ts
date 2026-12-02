import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { BRAND_PAGES } from "@/components/admin/brand-nav"
import {
  ADMIN_NAV_GROUPS,
  ADMIN_NAV_SECTIONS,
  CONTENT_NAV_ITEMS,
  activeAdminSection,
  isSection,
  ADMIN_SECONDARY_TITLES,
  ALL_ADMIN_NAV_ITEMS,
  BRAND_NAV_ITEMS,
  activeAdminGroup,
  activeAdminHref,
  pageTitleKey,
  routeMatches,
} from "@/components/admin/shell/nav-config"

const messages = (locale: string) =>
  Object.fromEntries(
    ["admin", "brand", "analytics"].map((ns) => [
      ns,
      JSON.parse(readFileSync(join(process.cwd(), "src/messages", locale, `${ns}.json`), "utf8")),
    ])
  )

function lookup(tree: unknown, key: string): unknown {
  // Keys start at the root of the CMS's messages: "admin.nav.blog", "brand.nav.logos".
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], tree)
}

describe("admin nav config", () => {
  it("lists the main menu: Dashboard, Content, Studio, Analytics, Team, Brand", () => {
    expect(ADMIN_NAV_GROUPS.map((g) => g.id)).toEqual(["dashboard", "content", "studio", "analytics", "team", "brand"])
    expect(ADMIN_NAV_SECTIONS.map((g) => g.id)).toEqual(["content", "studio", "analytics", "brand"])
    expect(ADMIN_NAV_GROUPS.filter((g) => !isSection(g)).map((g) => g.items[0].href)).toEqual(["/admin", "/admin/team"])
  })

  it("puts the weekly content in one section, Blog first", () => {
    const content = ADMIN_NAV_GROUPS.find((g) => g.id === "content")
    expect(content?.items).toBe(CONTENT_NAV_ITEMS)
    expect(CONTENT_NAV_ITEMS.map((i) => i.href)).toEqual([
      "/admin/blog",
      "/admin/tags",
      "/admin/books",
    ])
  })

  it("gives Brand the brand guide's own pages, in its order", () => {
    const brand = ADMIN_NAV_GROUPS.find((g) => g.id === "brand")
    expect(brand?.items).toBe(BRAND_NAV_ITEMS)
    expect(BRAND_NAV_ITEMS.map((i) => i.href)).toEqual(BRAND_PAGES.map((p) => p.path))
    expect(BRAND_NAV_ITEMS.map((i) => i.href)).toEqual([
      "/admin/brand",
      "/admin/brand/logos",
      "/admin/brand/colors",
      "/admin/brand/typography",
      "/admin/brand/patterns",
      "/admin/brand/social",
      "/admin/brand/videos",
      "/admin/brand/voice",
      "/admin/brand/shape",
    ])
    expect(BRAND_NAV_ITEMS.every((i) => i.labelKey.startsWith("brand.nav."))).toBe(true)
  })

  it("has unique ids and hrefs", () => {
    const ids = ALL_ADMIN_NAV_ITEMS.map((i) => i.id)
    const hrefs = ALL_ADMIN_NAV_ITEMS.map((i) => i.href)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })

  it("has a label in every language for every entry and title", () => {
    const keys = [
      ...ADMIN_NAV_GROUPS.map((g) => g.labelKey),
      ...ALL_ADMIN_NAV_ITEMS.map((i) => i.labelKey),
      ...ADMIN_SECONDARY_TITLES.map((s) => s.labelKey),
    ]
    for (const locale of ["en", "id"]) {
      const tree = messages(locale)
      for (const key of keys) {
        expect(typeof lookup(tree, key), `${locale}: ${key}`).toBe("string")
      }
    }
  })
})

describe("activeAdminHref", () => {
  it("lights the dashboard only on /admin itself", () => {
    expect(activeAdminHref("/admin")).toBe("/admin")
    expect(activeAdminHref("/admin/")).toBe("/admin")
    expect(activeAdminHref("/admin/unknown")).toBeUndefined()
  })

  it("lights a list for its editors", () => {
    expect(activeAdminHref("/admin/blog")).toBe("/admin/blog")
    expect(activeAdminHref("/admin/blog/new")).toBe("/admin/blog")
    expect(activeAdminHref("/admin/blog/42/edit")).toBe("/admin/blog")
    expect(activeAdminHref("/admin/studio/old-covers")).toBe("/admin/studio/old-covers")
  })

  it("lights the closest brand page, not the overview", () => {
    expect(activeAdminHref("/admin/brand")).toBe("/admin/brand")
    expect(activeAdminHref("/admin/brand/logos")).toBe("/admin/brand/logos")
    expect(activeAdminHref("/admin/brand/social?x=1")).toBe("/admin/brand/social")
    expect(activeAdminHref("/admin/brand/videos")).toBe("/admin/brand/videos")
    // A brand page the menu does not list still keeps the section lit.
    expect(activeAdminHref("/admin/brand/later")).toBe("/admin/brand")
  })

  it("does not let a prefix swallow a sibling", () => {
    expect(activeAdminHref("/admin/blogroll")).toBeUndefined()
    expect(activeAdminHref("/admin/tagsx")).toBeUndefined()
  })

  it("finds the section of a nested page", () => {
    expect(activeAdminGroup("/admin/brand/colors")?.id).toBe("brand")
    expect(activeAdminGroup("/admin/team/3/edit")?.id).toBe("team")
    expect(activeAdminGroup("/admin/blog/7/edit")?.id).toBe("content")
    expect(activeAdminGroup("/admin/nowhere")).toBeUndefined()
  })
})

describe("activeAdminSection", () => {
  it("shows a section's view on every page inside it", () => {
    expect(activeAdminSection("/admin/blog")?.id).toBe("content")
    expect(activeAdminSection("/admin/blog/new")?.id).toBe("content")
    expect(activeAdminSection("/admin/studio/old-covers")?.id).toBe("studio")
    expect(activeAdminSection("/admin/brand")?.id).toBe("brand")
    expect(activeAdminSection("/admin/brand/logos")?.id).toBe("brand")
    expect(activeAdminSection("/admin/brand/later")?.id).toBe("brand")
  })

  it("shows the main menu on a one-page entry or an unknown page", () => {
    expect(activeAdminSection("/admin")).toBeUndefined()
    expect(activeAdminSection("/admin/team")).toBeUndefined()
    expect(activeAdminSection("/admin/team/3/edit")).toBeUndefined()
    expect(activeAdminSection("/admin/nowhere")).toBeUndefined()
  })

  it("opens a section on its first page", () => {
    for (const section of ADMIN_NAV_SECTIONS) expect(activeAdminSection(section.items[0].href)).toBe(section)
  })
})

describe("pageTitleKey", () => {
  it("names editors by their own title", () => {
    expect(pageTitleKey("/admin/blog/new")).toBe("admin.titles.newPost")
    expect(pageTitleKey("/admin/blog/7/edit")).toBe("admin.titles.editPost")
  })

  it("names other pages after their entry", () => {
    expect(pageTitleKey("/admin")).toBe("admin.nav.dashboard")
    expect(pageTitleKey("/admin/tags")).toBe("admin.nav.tags")
    expect(pageTitleKey("/admin/brand/typography")).toBe("brand.nav.typography")
    expect(pageTitleKey("/admin/brand")).toBe("admin.nav.brand")
    expect(pageTitleKey("/admin/elsewhere")).toBeUndefined()
  })
})

describe("routeMatches", () => {
  it("matches a dynamic segment with one non-empty segment", () => {
    expect(routeMatches("/admin/blog/[id]/edit", "/admin/blog/12/edit")).toBe(true)
    expect(routeMatches("/admin/blog/[id]/edit", "/admin/blog/edit")).toBe(false)
    expect(routeMatches("/admin/blog/new", "/admin/blog/new/")).toBe(true)
  })

  it("lights Your designs for an open design, and titles the wall after Studio", () => {
    expect(activeAdminHref("/admin/studio/designs/0f7c6f0e-0000-4000-8000-000000000000")).toBe("/admin/studio/designs")
    expect(activeAdminHref("/admin/studio")).toBe("/admin/studio")
    expect(pageTitleKey("/admin/studio")).toBe("admin.nav.studio")
    expect(activeAdminSection("/admin/studio/designs")?.id).toBe("studio")
  })

  it("gives Analytics its three pages, titling the overview after the section", () => {
    expect(activeAdminSection("/admin/analytics/posts")?.id).toBe("analytics")
    expect(activeAdminHref("/admin/analytics")).toBe("/admin/analytics")
    expect(activeAdminHref("/admin/analytics/sites")).toBe("/admin/analytics/sites")
    expect(pageTitleKey("/admin/analytics")).toBe("analytics.nav.title")
    expect(pageTitleKey("/admin/analytics/posts")).toBe("analytics.nav.posts")
  })
})
