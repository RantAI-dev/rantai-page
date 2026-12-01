import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import {
  ADMIN_NAV_GROUPS,
  ADMIN_SECONDARY_TITLES,
  ALL_ADMIN_NAV_ITEMS,
  BRAND_NAV_ITEMS,
  activeAdminGroup,
  activeAdminHref,
  pageTitleKey,
  routeMatches,
} from "@/components/admin/shell/nav-config"

const messages = (locale: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "src/messages", locale, "admin.json"), "utf8"))

function lookup(tree: unknown, key: string): unknown {
  // Keys start at the root of the CMS's messages: "admin.nav.blog".
  const [ns, ...path] = key.split(".")
  if (ns !== "admin") return undefined
  return path.reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], tree)
}

describe("admin nav config", () => {
  it("lists the CMS's pages in order, with Brand last", () => {
    expect(ADMIN_NAV_GROUPS.map((g) => g.id)).toEqual([
      "dashboard",
      "blog",
      "tags",
      "books",
      "team",
      "thumbnail",
      "brand",
    ])
  })

  it("gives Brand its eight sub-pages under /admin/brand", () => {
    const brand = ADMIN_NAV_GROUPS.find((g) => g.id === "brand")
    expect(brand?.items).toBe(BRAND_NAV_ITEMS)
    expect(BRAND_NAV_ITEMS.map((i) => i.href)).toEqual([
      "/admin/brand",
      "/admin/brand/logos",
      "/admin/brand/colors",
      "/admin/brand/typography",
      "/admin/brand/shape",
      "/admin/brand/voice",
      "/admin/brand/social",
      "/admin/brand/patterns",
    ])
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
    expect(activeAdminHref("/admin/thumbnail/abc")).toBe("/admin/thumbnail")
  })

  it("lights the closest brand page, not the overview", () => {
    expect(activeAdminHref("/admin/brand")).toBe("/admin/brand")
    expect(activeAdminHref("/admin/brand/logos")).toBe("/admin/brand/logos")
    expect(activeAdminHref("/admin/brand/social?x=1")).toBe("/admin/brand/social")
    // A brand page the menu does not list yet still keeps the section lit.
    expect(activeAdminHref("/admin/brand/videos")).toBe("/admin/brand")
  })

  it("does not let a prefix swallow a sibling", () => {
    expect(activeAdminHref("/admin/blogroll")).toBeUndefined()
    expect(activeAdminHref("/admin/tagsx")).toBeUndefined()
  })

  it("finds the section of a nested page", () => {
    expect(activeAdminGroup("/admin/brand/colors")?.id).toBe("brand")
    expect(activeAdminGroup("/admin/team/3/edit")?.id).toBe("team")
    expect(activeAdminGroup("/admin/nowhere")).toBeUndefined()
  })
})

describe("pageTitleKey", () => {
  it("names editors by their own title", () => {
    expect(pageTitleKey("/admin/blog/new")).toBe("admin.titles.newPost")
    expect(pageTitleKey("/admin/blog/7/edit")).toBe("admin.titles.editPost")
    expect(pageTitleKey("/admin/thumbnail/new")).toBe("admin.titles.newThumbnail")
    expect(pageTitleKey("/admin/thumbnail/9")).toBe("admin.titles.editThumbnail")
  })

  it("names other pages after their entry", () => {
    expect(pageTitleKey("/admin")).toBe("admin.nav.dashboard")
    expect(pageTitleKey("/admin/tags")).toBe("admin.nav.tags")
    expect(pageTitleKey("/admin/brand/typography")).toBe("admin.nav.brandTypography")
    expect(pageTitleKey("/admin/elsewhere")).toBeUndefined()
  })
})

describe("routeMatches", () => {
  it("matches a dynamic segment with one non-empty segment", () => {
    expect(routeMatches("/admin/blog/[id]/edit", "/admin/blog/12/edit")).toBe(true)
    expect(routeMatches("/admin/blog/[id]/edit", "/admin/blog/edit")).toBe(false)
    expect(routeMatches("/admin/blog/new", "/admin/blog/new/")).toBe(true)
  })
})
