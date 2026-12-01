"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { toast } from "sonner"

import type { ThumbnailDesignConfig } from "@/lib/thumbnail-design"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { ThumbnailGenerator } from "./generator"

interface ThumbnailEditorProps {
  design?: {
    id: string
    name: string
    updatedAt: string
    design: ThumbnailDesignConfig
  }
}

export function ThumbnailEditor({ design }: ThumbnailEditorProps) {
  const t = useTranslations("admin.thumbnail")
  const tc = useTranslations("admin.common")
  const format = useFormatter()
  const router = useRouter()
  const [name, setName] = useState(design?.name ?? t("untitled"))
  const [actionsContainer, setActionsContainer] = useState<HTMLDivElement | null>(null)
  const [lastEdited, setLastEdited] = useState<string | null>(design?.updatedAt ?? null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleSave(payload: {
    design: ThumbnailDesignConfig
    previewUrl: string
  }) {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error(t("nameRequired"))
      return
    }

    const res = await fetch(
      design
        ? `/api/admin/thumbnail-designs/${design.id}`
        : "/api/admin/thumbnail-designs",
      {
        method: design ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          previewUrl: payload.previewUrl,
          design: payload.design,
        }),
      }
    )

    if (!res.ok) {
      throw new Error(t("saveDesignFailed"))
    }

    const saved = (await res.json()) as {
      id: string
      name: string
      updatedAt?: string
    }
    setName(saved.name)
    setLastEdited(saved.updatedAt ?? new Date().toISOString())

    if (!design) {
      router.replace(`/admin/thumbnail/${saved.id}`)
    }
    router.refresh()
  }

  async function handleDelete() {
    if (!design) return

    setDeleting(true)
    const res = await fetch(`/api/admin/thumbnail-designs/${design.id}`, {
      method: "DELETE",
    })
    setDeleting(false)

    if (res.ok) {
      toast.success(t("deleted"))
      router.push("/admin/thumbnail")
      router.refresh()
    } else {
      toast.error(t("deleteFailed"))
    }
  }

  return (
    <>
      <div className="flex h-[calc(100svh-var(--app-navbar-h)-2*var(--page-pad))] min-h-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <Button variant="outline" size="icon" asChild>
              <Link href="/admin/thumbnail" aria-label={t("backToLibrary")}>
                <ArrowLeft />
              </Link>
            </Button>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="max-w-md"
              aria-label={t("nameLabel")}
            />
            <span className="text-xs text-muted-foreground">
              {lastEdited
                ? t("lastEdited", {
                    date: format.dateTime(new Date(lastEdited), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })
                : t("notSaved")}
            </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <div
              ref={setActionsContainer}
              className="flex flex-wrap items-center justify-end gap-2"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <ThumbnailGenerator
            initialDesign={design?.design}
            onSaveDesign={handleSave}
            saveLabel={design ? tc("saveChanges") : t("saveDesign")}
            useLabel={t("useForBlog")}
            folder="assets"
            actionsContainer={actionsContainer}
            onDelete={design ? () => setDeleteOpen(true) : undefined}
            onUse={(url) =>
              router.push(`/admin/blog/new?thumbnail=${encodeURIComponent(url)}`)
            }
          />
        </div>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteThumbTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteThumbBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {tc("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
