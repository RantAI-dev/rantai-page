"use client"

import { useFormatter } from "next-intl"

import { cn } from "@/lib/utils"

/**
 * A date and time in the admin's language and Jakarta time: "12/1/26, 14.05"
 * in `list` form, "01 Dec 2026, 14:05" in `compact` form.
 */
export function AdminDateTime({
  value,
  variant = "list",
  className,
}: {
  value: Date | string
  variant?: "list" | "compact"
  className?: string
}) {
  const format = useFormatter()
  const date = new Date(value)

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "whitespace-nowrap text-xs text-muted-foreground",
          className
        )}
      >
        {format.dateTime(date, {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}
        ,{" "}
        {format.dateTime(date, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}
      </span>
    )
  }

  return (
    <span className={cn("text-muted-foreground", className)}>
      {format.dateTime(date, { dateStyle: "short", timeStyle: "short" })}
    </span>
  )
}
