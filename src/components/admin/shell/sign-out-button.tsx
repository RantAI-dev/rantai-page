"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { LogOut } from "lucide-react"
import { toast } from "sonner"

import { SidebarMenuButton } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

/**
 * The sidebar footer's one row: sign out. The CMS has one password and no
 * accounts (owner 2026-12-02), so there is no name, avatar or menu to show;
 * the row signs out straight away and reads "Signing out…" until the sign-in
 * page takes over. Collapsed to the rail, its tooltip names it.
 */
export function SignOutButton({ className, labelClassName }: Readonly<{ className?: string; labelClassName?: string }>) {
  const t = useTranslations("admin.shell.account")
  const router = useRouter()
  const [signingOut, setSigningOut] = React.useState(false)

  async function signOut() {
    setSigningOut(true)
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" })
      if (!res.ok) throw new Error(String(res.status))
      router.push("/login")
      router.refresh()
    } catch {
      setSigningOut(false)
      toast.error(t("signOutFailed"))
    }
  }

  return (
    <SidebarMenuButton
      tooltip={t("signOut")}
      disabled={signingOut}
      aria-busy={signingOut}
      onClick={() => void signOut()}
      className={className}
    >
      <LogOut className="size-4 shrink-0" />
      <span className={cn("truncate leading-5", labelClassName)}>{signingOut ? t("signingOut") : t("signOut")}</span>
    </SidebarMenuButton>
  )
}
