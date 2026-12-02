"use client"

import { useTranslations } from "next-intl"
import { TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Warning } from "@/lib/brand/studio/checks"
import { cn } from "@/lib/utils"

/** A warning as one short line, in the CMS's language. */
export function useWarningText() {
  const t = useTranslations("studio")
  return (w: Warning) => {
    const values: Record<string, string | number> = { ...w.values }
    if (typeof values.part === "string") values.part = t(`parts.${values.part}`)
    if (typeof values.zone === "string") values.zone = t.has(`zones.${values.zone}`) ? t(`zones.${values.zone}`) : values.zone
    return t(`checks.${w.kind}`, values)
  }
}

export function WarningList({ warnings, onFix, className }: { warnings: Warning[]; onFix: (w: Warning) => void; className?: string }) {
  const t = useTranslations("studio")
  const text = useWarningText()
  if (!warnings.length) return null
  return (
    <ul className={cn("flex flex-col gap-1.5", className)} aria-live="polite">
      {warnings.map((w) => (
        <li
          key={w.id}
          className="flex min-h-8 items-center gap-2 rounded-lg bg-[#FDF1E2] py-1 pr-1 pl-2.5 text-[13px] text-[#9A5200] animate-in fade-in-0 duration-200 motion-reduce:animate-none"
        >
          <TriangleAlert className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate" title={text(w)}>
            {text(w)}
          </span>
          {w.fix ? (
            <Button size="sm" variant="outline" className="h-6 border-[#9A5200]/25 bg-white/70 text-[#9A5200] hover:bg-white" onClick={() => onFix(w)}>
              {t("checks.fixSubStrong")}
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
