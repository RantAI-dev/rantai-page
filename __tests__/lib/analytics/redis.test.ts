import { describe, expect, it } from "vitest"

import { asHash } from "@/lib/analytics/redis"

describe("asHash", () => {
  it("passes an object through", () => {
    expect(asHash({ a: "1" })).toEqual({ a: "1" })
  })

  it("reads the flat list the Upstash REST API answers for HGETALL", () => {
    expect(asHash(["agents|/", "2", "claw|/", "1"])).toEqual({ "agents|/": "2", "claw|/": "1" })
  })

  it("answers an empty object for null, an empty list or junk", () => {
    expect(asHash(null)).toEqual({})
    expect(asHash([])).toEqual({})
    expect(asHash("x")).toEqual({})
  })
})
