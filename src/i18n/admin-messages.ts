import type { ReactNode } from "react"
import { createFormatter, createTranslator } from "next-intl"

import { getAdminLocale, type AdminLocale } from "./admin-locale"

// The CMS's messages: src/messages/<locale>/<namespace>.json, one top-level
// namespace per file, as on the public site. The public site's loader
// (`request.ts`) does not load these, so its pages never ship admin text.
// To add a namespace (e.g. a new admin area), add its file in every locale
// and its name here.
export const ADMIN_NAMESPACES = ["admin", "brand", "studio", "analytics"] as const
export type AdminNamespace = (typeof ADMIN_NAMESPACES)[number]

/** The admin's time zone: dates are written in Jakarta time in both languages. */
export const ADMIN_TIME_ZONE = "Asia/Jakarta"

export type AdminMessages = Record<AdminNamespace, Record<string, unknown>>

/**
 * A translator that takes any key: the CMS's messages are not declared as
 * types (`next-intl`'s `AppConfig`), so the keys are plain strings.
 */
export type AdminTranslator = ((
  key: string,
  values?: Record<string, string | number | Date>
) => string) & {
  rich: (key: string, values?: Record<string, unknown>) => ReactNode
  has: (key: string) => boolean
}

export async function loadAdminMessages(
  locale: AdminLocale
): Promise<AdminMessages> {
  const entries = await Promise.all(
    ADMIN_NAMESPACES.map(async (ns) => [
      ns,
      (await import(`../messages/${locale}/${ns}.json`)).default,
    ])
  )
  return Object.fromEntries(entries) as AdminMessages
}

/**
 * Server components' translator for the CMS: `const t = await
 * getAdminTranslations("admin.blog")`. Client components use
 * `useTranslations` under the provider the admin layout mounts.
 */
export async function getAdminTranslations(
  namespace?: string
): Promise<AdminTranslator> {
  const locale = await getAdminLocale()
  const messages = await loadAdminMessages(locale)
  return createTranslator({
    locale,
    messages,
    timeZone: ADMIN_TIME_ZONE,
    namespace: namespace as never,
  }) as unknown as AdminTranslator
}

/** Server components' date and number formatter for the admin's language. */
export async function getAdminFormatter() {
  const locale = await getAdminLocale()
  return createFormatter({ locale, timeZone: ADMIN_TIME_ZONE })
}
