"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const noop = () => () => {}

/** True once on the client: the theme is only known there. */
function useMounted() {
  return React.useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
}

/**
 * The navbar's theme switch: one click flips light and dark, starting from
 * what is on screen (a "System" choice resolves to its current look first).
 * The icons follow the `.dark` class in CSS, so the server render and the
 * first paint already show the right one; "System" stays in ⌘K. The theme
 * has this one place in the UI (owner 2026-12-01).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("admin.shell.theme")
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const dark = mounted && resolvedTheme === "dark"
  const label = mounted ? t(dark ? "toLight" : "toDark") : t("label")

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className={cn(
            "relative grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-hidden ring-ring/50 transition-[background-color,color,scale] duration-150 ease-ui hover:bg-muted hover:text-foreground focus-visible:ring-2 active:scale-[0.94] motion-reduce:transition-none",
            className
          )}
        >
          <Sun
            aria-hidden
            className="absolute size-4 transition-[opacity,rotate,scale] duration-200 ease-ui motion-reduce:transition-none dark:scale-50 dark:-rotate-90 dark:opacity-0"
          />
          <Moon
            aria-hidden
            className="absolute size-4 scale-50 rotate-90 opacity-0 transition-[opacity,rotate,scale] duration-200 ease-ui motion-reduce:transition-none dark:scale-100 dark:rotate-0 dark:opacity-100"
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
