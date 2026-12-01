"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { setAdminLocale } from "@/i18n/admin-locale-actions"
import { cn } from "@/lib/utils"

const LOCALES = ["en", "id"] as const
type Locale = (typeof LOCALES)[number]

/**
 * The CMS's language switch: one 32 px ghost button beside the theme's, with
 * the current language's code. One click switches to the other; the new
 * code slides in at once and the page re-renders in that language where it
 * is (the server action sets the `admin-locale` cookie), keeping what was
 * typed. The tooltip speaks the other language, so its reader can find it.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const t = useTranslations("admin.shell.language")
  const locale = useLocale() as Locale
  const [pending, startTransition] = React.useTransition()
  const [shown, setShown] = React.useOptimistic<Locale>(locale)
  const next: Locale = shown === "en" ? "id" : "en"

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          lang={next}
          aria-label={t("offer")}
          aria-busy={pending || undefined}
          onClick={() =>
            startTransition(async () => {
              setShown(next)
              await setAdminLocale(next)
            })
          }
          className={cn(
            "relative grid h-8 w-9 shrink-0 place-items-center overflow-hidden rounded-lg text-xs font-medium text-muted-foreground tabular-nums outline-hidden ring-ring/50 transition-[background-color,color,scale] duration-150 ease-ui hover:bg-muted hover:text-foreground focus-visible:ring-2 active:scale-[0.94] motion-reduce:transition-none",
            className
          )}
        >
          {/* Both codes in one place: the current one in view, the other just below; they swap
              with a short slide and fade. */}
          {LOCALES.map((l) => (
            <span
              key={l}
              aria-hidden
              className={cn(
                "absolute transition-[opacity,translate] duration-200 ease-ui motion-reduce:transition-none",
                l === shown ? "translate-y-0 opacity-100" : l === "en" ? "-translate-y-2.5 opacity-0" : "translate-y-2.5 opacity-0"
              )}
            >
              {t(`short.${l}`)}
            </span>
          ))}
        </button>
      </TooltipTrigger>
      <TooltipContent lang={next}>{t("offer")}</TooltipContent>
    </Tooltip>
  )
}
