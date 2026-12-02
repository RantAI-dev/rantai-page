import { describe, expect, it } from "vitest"

import { changePct, filterQuery, parseFilter, parsePostCode } from "@/components/admin/analytics/filter"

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
