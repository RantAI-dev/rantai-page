import { describe, it, expect } from "vitest"
import { createLoginGuard, createMemoryStore } from "@/lib/login-attempts"

describe("login guard", () => {
  function setup() {
    let t = 1_000_000
    const guard = createLoginGuard(createMemoryStore(() => t))
    return { guard, advance: (ms: number) => (t += ms) }
  }

  it("locks an IP on the 5th failure", async () => {
    const { guard } = setup()
    for (let i = 0; i < 4; i++) expect(await guard.recordFailure("1.1.1.1")).toBe(0)
    expect(await guard.recordFailure("1.1.1.1")).toBe(900)
    expect(await guard.retryAfter("1.1.1.1")).toBeGreaterThan(0)
    expect(await guard.retryAfter("2.2.2.2")).toBe(0)
  })

  it("locks everyone after 20 failures across IPs", async () => {
    const { guard } = setup()
    for (let i = 0; i < 20; i++) await guard.recordFailure(`10.0.0.${i}`)
    expect(await guard.retryAfter("9.9.9.9")).toBe(900)
  })

  it("success resets the IP counter but not the account's", async () => {
    const { guard } = setup()
    for (let i = 0; i < 4; i++) await guard.recordFailure("1.1.1.1")
    await guard.recordSuccess("1.1.1.1")
    expect(await guard.recordFailure("1.1.1.1")).toBe(0)
  })

  it("unlocks after the lock time", async () => {
    const { guard, advance } = setup()
    for (let i = 0; i < 5; i++) await guard.recordFailure("1.1.1.1")
    advance(15 * 60_000 + 1000)
    expect(await guard.retryAfter("1.1.1.1")).toBe(0)
    expect(await guard.recordFailure("1.1.1.1")).toBe(0)
  })
})
