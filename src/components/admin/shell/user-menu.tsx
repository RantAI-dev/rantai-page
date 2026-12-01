"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import { LogOut, Monitor, Moon, Sun } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Sun until mounted, so the server render and the first client render agree. */
function ThemeIcon({ mounted, theme, resolvedTheme }: { mounted: boolean; theme?: string; resolvedTheme?: string }) {
  if (mounted && theme === "system") return <Monitor className="size-4" />
  if (mounted && resolvedTheme === "dark") return <Moon className="size-4" />
  return <Sun className="size-4" />
}

/**
 * The account menu (ported from the Lakehouse console's `UserMenu`): who is
 * signed in, the theme, and sign out. Its one trigger is the sidebar's footer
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
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [signingOut, setSigningOut] = React.useState(false)

  React.useEffect(() => {
    // Theme names are only known on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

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
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <ThemeIcon mounted={mounted} theme={theme} resolvedTheme={resolvedTheme} />
            <span>{t("theme")}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={mounted ? theme : undefined} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light">
                <Sun className="size-4" />
                <span>{t("light")}</span>
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon className="size-4" />
                <span>{t("dark")}</span>
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <Monitor className="size-4" />
                <span>{t("system")}</span>
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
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
