import type { Metadata } from "next"

import {
  baseMetadata,
  baseViewport,
  RootDocument,
} from "@/components/layout/root-document"
import { getAdminLocale } from "@/i18n/admin-locale"

// Root layout for the CMS (admin, sign-in, previews): English or Indonesian
// (the admin's choice), and kept out of search results.
export const viewport = baseViewport

export const metadata: Metadata = {
  ...baseMetadata,
  robots: { index: false, follow: false },
}

export default async function CmsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The admin's language (the `admin-locale` cookie), so screen readers and
  // the browser's spell check and hyphenation follow what the CMS shows.
  return (
    <RootDocument lang={await getAdminLocale()} className="cms">
      {children}
    </RootDocument>
  )
}
