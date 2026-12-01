"use server"

import { cookies } from "next/headers"

import {
  ADMIN_LOCALE_COOKIE,
  ADMIN_LOCALE_COOKIE_MAX_AGE,
  isAdminLocale,
} from "./admin-locale"

/**
 * Remembers the admin's language. A server action that sets a cookie makes
 * Next re-render the current route, so the page comes back in the new
 * language where it was (scroll, open panels and form input kept).
 */
export async function setAdminLocale(locale: string): Promise<void> {
  if (!isAdminLocale(locale)) return
  const cookieStore = await cookies()
  cookieStore.set(ADMIN_LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ADMIN_LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  })
}
