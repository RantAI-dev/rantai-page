import { NextIntlClientProvider } from "next-intl"

import { getAdminLocale } from "@/i18n/admin-locale"
import { ADMIN_TIME_ZONE, loadAdminMessages } from "@/i18n/admin-messages"

/**
 * The CMS's messages for client components (`useTranslations("admin")`), in
 * the language the admin chose (`admin-locale` cookie). Server components
 * use `getAdminTranslations` instead.
 */
export async function AdminIntlProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getAdminLocale()
  const messages = await loadAdminMessages(locale)
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      timeZone={ADMIN_TIME_ZONE}
    >
      {children}
    </NextIntlClientProvider>
  )
}
