"use client"

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AdminNavbar } from "./admin-navbar"
import { AdminSidebar } from "./admin-sidebar"
import { CommandPalette } from "./command-palette"

/**
 * The CMS's frame, ported from the RantAI Lakehouse console's `AppFrame`:
 * the sidebar, the 48 px navbar, the page and the ⌘K palette.
 *
 * `--app-navbar-h` is the navbar's height, set once here: the navbar and the
 * sidebar's logo row both read it, so their bottom borders meet in one line.
 * The sign-in check happens before this renders (`proxy.ts`), so the frame is
 * drawn once, already complete; only the page inside it may show a loading
 * placeholder (`admin/loading.tsx`).
 */
export function AdminShell({
  email,
  defaultOpen,
  children,
}: Readonly<{
  email: string | null
  /** The sidebar's last state (the `sidebar_state` cookie), so a collapsed rail does not flash open. */
  defaultOpen: boolean
  children: React.ReactNode
}>) {
  return (
    <SidebarProvider defaultOpen={defaultOpen} className="[--app-navbar-h:3rem]">
      <AdminSidebar email={email} />
      <SidebarInset className="min-w-0 bg-muted/25">
        <AdminNavbar />
        <div className="flex min-h-0 min-w-0 flex-1">
          <main className="min-w-0 flex-1 p-4 sm:p-5 lg:p-6">{children}</main>
        </div>
      </SidebarInset>
      <CommandPalette />
    </SidebarProvider>
  )
}
