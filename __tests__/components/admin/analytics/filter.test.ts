import { describe, expect, it } from "vitest"

import { changePct, drawerView, filterQuery, parseFilter, parsePostCode, rawPostParam } from "@/components/admin/analytics/filter"

describe("analytics filter", () => {
  it("reads known values and falls back on anything else", () => {
    expect(parseFilter({})).toEqual({ site: "all", source: "all", range: "30d" })
    expect(parseFilter({ site: "claw", source: "linkedin", range: "7d" })).toEqual({ site: "claw", source: "linkedin", range: "7d" })
    expect(parseFilter({ site: "evil.com", source: "<x>", range: "365d" })).toEqual({ site: "all", source: "all", range: "30d" })
    expect(parseFilter({ site: ["agents", "claw"] })).toMatchObject({ site: "agents" })
  })

  it("writes only what differs from the defaults", () => {
    expect(filterQuery({ site: "all", source: "all", range: "30d" })).toBe("")
    expect(filterQuery({ site: "agents", source: "all", range: "90d" })).toBe("?site=agents&range=90d")
    expect(filterQuery({ site: "all", source: "x", range: "30d" }, { post: "k3vq", empty: null })).toBe("?source=x&post=k3vq")
  })

  it("accepts only short lowercase codes for the drawer", () => {
    expect(parsePostCode({ post: "k3vq" })).toBe("k3vq")
    expect(parsePostCode({ post: "K3VQ" })).toBeNull()
    expect(parsePostCode({ post: "../x" })).toBeNull()
    expect(parsePostCode({})).toBeNull()
  })

  it("computes a change only against a base", () => {
    expect(changePct(134, 100)).toBeCloseTo(34)
    expect(changePct(5, 0)).toBeNull()
    expect(changePct(5, null)).toBeNull()
  })
})

describe("the post drawer", () => {
  it("shows a post it knows, waits for the server, then says when the code is unknown", () => {
    expect(drawerView({ code: null, hasRow: false, answeredFor: null })).toBe("closed")
    expect(drawerView({ code: "k3vq", hasRow: true, answeredFor: null })).toBe("post")
    // Opened from the list before the server answered.
    expect(drawerView({ code: "zz9q", hasRow: false, answeredFor: null })).toBe("loading")
    // A deep link to an unknown or malformed code: the server answered without a post.
    expect(drawerView({ code: "zz9q", hasRow: false, answeredFor: "zz9q" })).toBe("missing")
    expect(drawerView({ code: "x", hasRow: false, answeredFor: "x" })).toBe("missing")
  })

  it("keeps the raw ?post= value", () => {
    expect(rawPostParam({ post: "x" })).toBe("x")
    expect(rawPostParam({})).toBeNull()
  })
})
