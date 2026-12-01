import { cookies } from "next/headers"

import { AdminIntlProvider } from "@/components/admin/admin-intl-provider"
import { AdminShell } from "@/components/admin/shell/admin-shell"
import { getSession } from "@/lib/auth"
import { GUIDE_BRAND_COOKIE } from "@/lib/brand/selection"

// Admin pages must always reflect the current DB state — never serve cached HTML.
export const dynamic = "force-dynamic"

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [session, cookieStore] = await Promise.all([getSession(), cookies()])
  return (
    <AdminIntlProvider>
      <AdminShell
        email={session?.email ?? null}
        guideBrand={cookieStore.get(GUIDE_BRAND_COOKIE)?.value ?? null}
        defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}
      >
        {children}
      </AdminShell>
    </AdminIntlProvider>
  )
}
