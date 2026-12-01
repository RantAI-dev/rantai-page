"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"

import { setAdminLocale } from "@/i18n/admin-locale-actions"
import { cn } from "@/lib/utils"

const LOCALES = ["en", "id"] as const

/**
 * The CMS's EN · ID switch: the family's toggle, sized to the console's
 * 32 px controls and drawn ghost (no fill until a side is chosen). The new
 * side lights at once; the page then re-renders in that language where it is
 * (the server action sets the `admin-locale` cookie).
 */
export function LanguageToggle({ className }: { className?: string }) {
  const t = useTranslations("admin.shell.language")
  const locale = useLocale()
  const [pending, startTransition] = React.useTransition()
  const [shown, setShown] = React.useOptimistic(locale)

  return (
    <div
      role="group"
      aria-label={t("label")}
      aria-busy={pending || undefined}
      className={cn("flex h-8 shrink-0 items-center gap-0.5 rounded-lg p-0.5", className)}
    >
      {LOCALES.map((l) => {
        const current = l === shown
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={current}
            aria-label={current ? t(l) : t("switchTo", { language: t(l) })}
            onClick={() => {
              if (current) return
              startTransition(async () => {
                setShown(l)
                await setAdminLocale(l)
              })
            }}
            className={cn(
              "h-7 min-w-8 rounded-md px-2 text-xs font-medium outline-hidden ring-ring/50 transition-[background-color,color,scale] duration-150 ease-ui focus-visible:ring-2 active:scale-[0.96] motion-reduce:transition-none",
              current
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            {t(`short.${l}`)}
          </button>
        )
      })}
    </div>
  )
}
