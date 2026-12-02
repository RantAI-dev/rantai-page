"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useTranslations } from "next-intl"
import { Loader2 } from "lucide-react"

import { newCover, type Design } from "@/lib/brand/studio/templates"

import { STUDIO_CSS } from "./export"
import { StudioToaster } from "./toast"
import { Focus, type SavedRef } from "./focus"

/**
 * Studio over the blog form: a cover for this post, prefilled with its title
 * and tag (or the design that made its current cover). "Use as cover" puts
 * the uploaded image in the form; the form's own edits are never lost.
 * Loaded only when opened (next/dynamic in ImageUpload).
 */
export default function CoverStudio({
  title,
  tag,
  current,
  onUse,
  onClose,
}: {
  title: string
  tag: string
  /** The post's cover now, to reopen the design that made it. */
  current: string
  onUse: (url: string) => void
  onClose: () => void
}) {
  const t = useTranslations("studio.cover")
  const [opened, setOpened] = useState<{ design: Design; saved?: SavedRef } | null>(null)
  const [uploads, setUploads] = useState<string[]>([])

  useEffect(() => {
    let live = true
    async function load() {
      if (current) {
        try {
          const res = await fetch(`/api/admin/studio/designs?exportUrl=${encodeURIComponent(current)}`)
          if (res.ok) {
            const data = (await res.json()) as { design: Design; updatedAt: string }
            if (live) setOpened({ design: data.design, saved: { id: data.design.id, updatedAt: data.updatedAt } })
            return
          }
        } catch {
          // a new cover, then
        }
      }
      if (live) setOpened({ design: newCover(title, tag, {}) })
    }
    void load()
    return () => {
      live = false
    }
    // Opened once per click; later title edits don't reopen it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // On <body>, outside the blog form: no button in Studio may submit the post.
  return createPortal(
    <div className="fixed inset-0 z-50">
      <style>{STUDIO_CSS}</style>
      <StudioToaster />
      {opened ? (
        <Focus
          initial={opened.design}
          saved={opened.saved}
          captions={{}}
          uploads={uploads}
          onUpload={(src) => setUploads((u) => [src, ...u.filter((x) => x !== src)].slice(0, 6))}
          onClose={onClose}
          cover={{ onUse }}
        />
      ) : (
        <div className="grid h-full place-items-center bg-[color-mix(in_oklch,var(--background)_88%,transparent)] backdrop-blur-[10px]" role="status">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t("opening")}
          </span>
        </div>
      )}
    </div>,
    document.body
  )
}
