import { NextIntlClientProvider } from "next-intl"
import { cookies } from "next/headers"
import type { ReactNode } from "react"

// TEMP until feat/admin-shell provides the admin-level provider: reads the
// admin-locale cookie and gives the brand pages their `brand` messages.
export default async function BrandLayout({ children }: { children: ReactNode }) {
  const locale = (await cookies()).get("admin-locale")?.value === "id" ? "id" : "en"
  const messages = (await import(`../../../../messages/${locale}/brand.json`)).default
  return (
    <NextIntlClientProvider locale={locale} messages={{ brand: messages }} timeZone="Asia/Jakarta">
      {children}
    </NextIntlClientProvider>
  )
}
