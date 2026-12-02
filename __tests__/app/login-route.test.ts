import { describe, it, expect, vi, beforeEach } from "vitest"
import bcrypt from "bcryptjs"
import { createLoginGuard, createMemoryStore, type LoginGuard } from "@/lib/login-attempts"

const h = vi.hoisted(() => ({ guard: null as unknown as LoginGuard }))
vi.mock("@/lib/login-guard", () => ({
  loginGuard: {
    retryAfter: (ip: string) => h.guard.retryAfter(ip),
    recordFailure: (ip: string) => h.guard.recordFailure(ip),
    recordSuccess: (ip: string) => h.guard.recordSuccess(ip),
  },
}))
vi.mock("@/lib/sleep", () => ({ sleep: vi.fn().mockResolvedValue(undefined) }))
vi.mock("next/headers", () => ({ cookies: vi.fn() }))

import { POST } from "@/app/api/auth/login/route"
import { COOKIE_NAME } from "@/lib/auth"

const PASSWORD = "correct horse battery staple"
const attempt = (password: unknown, ip = "1.1.1.1") =>
  POST(
    new Request("http://x/api/auth/login", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: JSON.stringify({ password }),
    }) as never
  )

beforeEach(() => {
  h.guard = createLoginGuard(createMemoryStore())
  process.env.JWT_SECRET = "test-secret-test-secret-test-secret"
  process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4)
  delete process.env.ADMIN_EMAIL
})

async function fail(ip?: string) {
  return attempt("wrong", ip)
}

describe("POST /api/auth/login", () => {
  it("sets the session cookie for the right password", async () => {
    const res = await attempt(PASSWORD)
    expect(res.status).toBe(200)
    expect(res.cookies.get(COOKIE_NAME)?.value).toBeTruthy()
  })

  it("waits before answering a failure", async () => {
    const { sleep } = await import("@/lib/sleep")
    await fail()
    expect(sleep).toHaveBeenCalledWith(400)
  })

  it("answers 401 with a generic error for a wrong password", async () => {
    const res = await fail()
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: "invalid" })
    expect(res.cookies.get(COOKIE_NAME)).toBeUndefined()
  })

  it("locks an IP after 5 failures, even for the right password", async () => {
    for (let i = 0; i < 4; i++) expect((await fail()).status).toBe(401)
    const fifth = await fail()
    expect(fifth.status).toBe(429)
    expect(Number(fifth.headers.get("Retry-After"))).toBeGreaterThan(0)
    expect((await attempt(PASSWORD)).status).toBe(429)
    expect((await attempt(PASSWORD, "2.2.2.2")).status).toBe(200)
  })

  it("locks every IP after 20 failures in total", async () => {
    for (let i = 0; i < 20; i++) await fail(`10.0.0.${i}`)
    expect((await attempt(PASSWORD, "9.9.9.9")).status).toBe(429)
  })

  it("success clears the IP counter", async () => {
    for (let i = 0; i < 4; i++) await fail()
    expect((await attempt(PASSWORD)).status).toBe(200)
    expect((await fail()).status).toBe(401)
  })

  it("fails closed when the hash is missing", async () => {
    delete process.env.ADMIN_PASSWORD_HASH
    const err = vi.spyOn(console, "error").mockImplementation(() => {})
    const res = await attempt(PASSWORD)
    expect(res.status).toBe(503)
    expect(res.cookies.get(COOKIE_NAME)).toBeUndefined()
    expect(err).toHaveBeenCalled()
  })

  it("fails closed when the attempt store is unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    h.guard = { ...h.guard, retryAfter: () => Promise.reject(new Error("db down")) }
    const res = await attempt(PASSWORD)
    expect(res.status).toBe(503)
    expect(res.cookies.get(COOKIE_NAME)).toBeUndefined()
  })

  it("rejects a body without a password", async () => {
    expect((await attempt(undefined)).status).toBe(400)
  })
})
