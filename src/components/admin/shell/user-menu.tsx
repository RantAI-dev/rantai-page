"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { LogOut } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * The account menu (ported from the Lakehouse console's `UserMenu`): who is
 * signed in, and sign out. The theme lives in the navbar (and ⌘K). Its one trigger is the sidebar's footer
 * card (`children`); it opens upward from the card, or to the right of the
 * collapsed rail.
 */
export function UserMenu({
  email,
  side,
  align = "start",
  tooltip,
  children,
}: Readonly<{
  email: string | null
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  /** Shown beside the collapsed rail's avatar, where the name is hidden. */
  tooltip?: string
  children: React.ReactElement
}>) {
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

  const trigger = <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>

  return (
    <DropdownMenu>
      {tooltip ? (
        <Tooltip>
          <TooltipTrigger asChild>{trigger}</TooltipTrigger>
          <TooltipContent side="right" align="center">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}
      <DropdownMenuContent
        side={side}
        align={align}
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
      >
        {/* The role, then the email: muted and not clickable; the name is on the trigger. */}
        <DropdownMenuLabel className="grid gap-0.5 text-xs font-normal text-muted-foreground">
          <span className="truncate">{t("role")}</span>
          {email ? <span className="truncate">{email}</span> : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onSelect={(e) => {
            // Stays open on "Signing out…" until the sign-in page takes over.
            e.preventDefault()
            void signOut()
          }}
        >
          <LogOut />
          {signingOut ? t("signingOut") : t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
