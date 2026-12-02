"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ExternalLink, FilePlus2, History, ImageOff, MoreHorizontal, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { AdminDateTime } from "@/components/admin/admin-date-time"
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
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface OldCover {
  id: string
  name: string
  previewUrl: string | null
  updatedAt: string
}

/**
 * Covers made with the Thumbnail generator Studio replaced. They can't be
 * edited any more (their colours and shapes aren't the brand's); each can
 * still start a post, be opened, or be deleted.
 */
export function OldCovers({ covers }: { covers: OldCover[] }) {
  const t = useTranslations("studio.oldCovers")
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-8 items-center gap-2">
        <h1 className="truncate text-xl font-semibold tracking-tight">{t("title")}</h1>
        <span className="truncate text-xs text-muted-foreground max-sm:hidden">{t("note")}</span>
      </div>
      {covers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted-foreground">
          <History className="size-6" />
          {t("empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {covers.map((c) => (
            <CoverCard key={c.id} cover={c} />
          ))}
        </div>
      )}
    </div>
  )
}

function CoverCard({ cover }: { cover: OldCover }) {
  const t = useTranslations("studio.oldCovers")
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    const res = await fetch(`/api/admin/thumbnail-designs/${cover.id}`, { method: "DELETE" })
    setBusy(false)
    if (res.ok) {
      setConfirm(false)
      toast.success(t("deleted"))
      router.refresh()
    } else toast.error(t("failed"))
  }

  const useHref = cover.previewUrl ? `/admin/blog/new?thumbnail=${encodeURIComponent(cover.previewUrl)}` : null
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="relative aspect-video overflow-hidden rounded-md bg-muted shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] dark:shadow-[0_0_0_1px_var(--border)]">
        {cover.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.previewUrl} alt={cover.name} loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center content-center gap-1 text-xs text-muted-foreground">
            <ImageOff className="size-5" />
            {t("noPreview")}
          </span>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <b className="min-w-0 truncate font-medium" title={cover.name}>
          {cover.name}
        </b>
        <span className="ml-auto shrink-0">
          <AdminDateTime value={cover.updatedAt} variant="compact" />
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("actions")}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {useHref ? (
              <DropdownMenuItem asChild>
                <Link href={useHref}>
                  <FilePlus2 />
                  {t("use")}
                </Link>
              </DropdownMenuItem>
            ) : null}
            {cover.previewUrl ? (
              <DropdownMenuItem asChild>
                <a href={cover.previewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  {t("open")}
                </a>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
              <Trash2 />
              {t("delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteBody", { name: cover.name })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()} disabled={busy} className="bg-destructive text-white hover:bg-destructive/90">
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
