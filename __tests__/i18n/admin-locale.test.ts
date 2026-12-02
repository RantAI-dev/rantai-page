import { describe, expect, it, vi } from "vitest"

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }))
const acceptLanguage = vi.hoisted(() => ({ current: null as string | null }))

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "admin-locale" && cookieValue.current !== undefined
        ? { name, value: cookieValue.current }
        : undefined,
  }),
  headers: async () => ({
    get: (name: string) => (name === "accept-language" ? acceptLanguage.current : null),
  }),
}))

import {
  ADMIN_LOCALE_COOKIE,
  ADMIN_LOCALES,
  DEFAULT_ADMIN_LOCALE,
  getAdminLocale,
  isAdminLocale,
  resolveAdminLocale,
} from "@/i18n/admin-locale"
import { ADMIN_NAMESPACES } from "@/i18n/admin-messages"
import { routing } from "@/i18n/routing"

describe("admin locale", () => {
  it("uses the agreed cookie and locales", () => {
    expect(ADMIN_LOCALE_COOKIE).toBe("admin-locale")
    expect([...ADMIN_LOCALES]).toEqual(["en", "id"])
    expect(DEFAULT_ADMIN_LOCALE).toBe("en")
    // The same languages as the public site.
    expect([...ADMIN_LOCALES]).toEqual([...routing.locales])
  })

  it("knows its locales only", () => {
    expect(isAdminLocale("id")).toBe(true)
    expect(isAdminLocale("ID")).toBe(false)
    expect(isAdminLocale("fr")).toBe(false)
    expect(isAdminLocale(undefined)).toBe(false)
  })

  it("prefers the cookie", () => {
    expect(resolveAdminLocale("id", "en-US,en;q=0.9")).toBe("id")
    expect(resolveAdminLocale("en", "id-ID,id;q=0.9")).toBe("en")
  })

  it("falls back to the browser's language on a first visit", () => {
    expect(resolveAdminLocale(undefined, "id-ID,id;q=0.9,en;q=0.8")).toBe("id")
    expect(resolveAdminLocale(undefined, "fr-FR,fr;q=0.9,id;q=0.5")).toBe("id")
    expect(resolveAdminLocale(undefined, "en;q=0.4,id;q=0.8")).toBe("id")
    expect(resolveAdminLocale(undefined, "id;q=0,en")).toBe("en")
    expect(resolveAdminLocale("xx", "fr-FR")).toBe("en")
    expect(resolveAdminLocale(null, null)).toBe("en")
    expect(resolveAdminLocale(undefined, "*")).toBe("en")
  })

  it("reads the request", async () => {
    cookieValue.current = "id"
    acceptLanguage.current = "en"
    await expect(getAdminLocale()).resolves.toBe("id")
    cookieValue.current = undefined
    acceptLanguage.current = "id-ID"
    await expect(getAdminLocale()).resolves.toBe("id")
    acceptLanguage.current = null
    await expect(getAdminLocale()).resolves.toBe("en")
  })

  it("loads the admin, brand, studio and analytics namespaces", () => {
    expect([...ADMIN_NAMESPACES]).toEqual(["admin", "brand", "studio", "analytics"])
  })
})
