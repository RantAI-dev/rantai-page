import { describe, expect, it } from "vitest"

import { RECENT_MAX, parseRecents, withRecent } from "@/components/admin/shell/recent-pages"

const page = (n: number) => ({ href: `/admin/p${n}`, labelKey: `admin.nav.p${n}` })

describe("recent pages", () => {
  it("puts the visit first and lists a page once", () => {
    expect(withRecent([page(1), page(2)], page(2))).toEqual([page(2), page(1)])
  })

  it("keeps at most RECENT_MAX pages", () => {
    const list = Array.from({ length: RECENT_MAX }, (_, i) => page(i))
    const next = withRecent(list, page(99))
    expect(next).toHaveLength(RECENT_MAX)
    expect(next[0]).toEqual(page(99))
  })

  it("drops malformed stored values", () => {
    expect(parseRecents(null)).toEqual([])
    expect(parseRecents("not json")).toEqual([])
    expect(parseRecents('{"href":"/admin"}')).toEqual([])
    // An old entry with a title instead of a message key is dropped.
    expect(parseRecents(JSON.stringify([page(1), { href: "/admin", title: "Dashboard" }]))).toEqual([page(1)])
  })
})
