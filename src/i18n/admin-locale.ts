import { cookies, headers } from "next/headers"

// The CMS has no locale in its URLs: the admin's language is a cookie, set by
// the EN · ID switch in the admin navbar. Server code only (it reads the
// request); client code switches with `setAdminLocale` in
// `admin-locale-actions.ts`.

export const ADMIN_LOCALE_COOKIE = "admin-locale"
export const ADMIN_LOCALES = ["en", "id"] as const
export type AdminLocale = (typeof ADMIN_LOCALES)[number]
export const DEFAULT_ADMIN_LOCALE: AdminLocale = "en"
/** A year: the choice is a preference, not a session. */
export const ADMIN_LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function isAdminLocale(value: unknown): value is AdminLocale {
  return (
    typeof value === "string" &&
    (ADMIN_LOCALES as readonly string[]).includes(value)
  )
}

/**
 * The admin's language: the cookie when it holds a known locale; on a first
 * visit (no cookie, or a value we do not know) the browser's preferred
 * language when it is one of ours; English otherwise.
 */
export function resolveAdminLocale(
  cookieValue: string | null | undefined,
  acceptLanguage?: string | null
): AdminLocale {
  if (isAdminLocale(cookieValue)) return cookieValue
  for (const tag of preferredLanguages(acceptLanguage)) {
    const base = tag.split("-")[0]
    if (isAdminLocale(base)) return base
  }
  return DEFAULT_ADMIN_LOCALE
}

/** Accept-Language tags, most preferred first (q=0 dropped). */
function preferredLanguages(header: string | null | undefined): string[] {
  if (!header) return []
  return header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";")
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="))
      const weight = q ? Number(q.slice(2)) : 1
      return { tag, weight: Number.isFinite(weight) ? weight : 0, index }
    })
    .filter((l) => l.tag && l.tag !== "*" && l.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index)
    .map((l) => l.tag)
}

/** The current request's admin language. */
export async function getAdminLocale(): Promise<AdminLocale> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()])
  return resolveAdminLocale(
    cookieStore.get(ADMIN_LOCALE_COOKIE)?.value,
    headerList.get("accept-language")
  )
}
