"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Copy,
  Edit,
  FileText,
  ImageIcon,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import {
  EmptyState,
  EmptyStateAction,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"

export interface ThumbnailDesignListItem {
  id: string
  name: string
  previewUrl: string | null
  createdAt: string
  updatedAt: string
}

interface ThumbnailLibraryProps {
  designs: ThumbnailDesignListItem[]
}

export function ThumbnailLibrary({ designs }: ThumbnailLibraryProps) {
  const t = useTranslations("admin.thumbnail")
  const tc = useTranslations("admin.common")
  const format = useFormatter()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<ThumbnailDesignListItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filteredDesigns = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return designs

    return designs.filter((design) =>
      design.name.toLowerCase().includes(normalizedQuery)
    )
  }, [designs, query])

  async function handleDuplicate(design: ThumbnailDesignListItem) {
    const res = await fetch(`/api/admin/thumbnail-designs/${design.id}/duplicate`, {
      method: "POST",
    })

    if (!res.ok) {
      toast.error(t("duplicateFailed"))
      return
    }

    const copy = (await res.json()) as ThumbnailDesignListItem
    toast.success(t("duplicated"))
    router.push(`/admin/thumbnail/${copy.id}`)
    router.refresh()
  }

  async function handleDelete() {
    if (!deleteTarget) return

    setDeleting(true)
    const res = await fetch(`/api/admin/thumbnail-designs/${deleteTarget.id}`, {
      method: "DELETE",
    })
    setDeleting(false)

    if (res.ok) {
      toast.success(t("designDeleted"))
      setDeleteTarget(null)
      router.refresh()
    } else {
      toast.error(t("deleteDesignFailed"))
    }
  }

  function openEditor(design: ThumbnailDesignListItem) {
    router.push(`/admin/thumbnail/${design.id}`)
  }

  function handleCardKeyDown(
    event: React.KeyboardEvent<HTMLDivElement>,
    design: ThumbnailDesignListItem,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      openEditor(design)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("libraryTitle")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("librarySubtitle")}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/thumbnail/new">
            <Plus />
            {t("newDesign")}
          </Link>
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("searchDesigns")}
          placeholder={t("searchDesigns")}
          className="pl-9"
        />
      </div>

      {filteredDesigns.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredDesigns.map((design) => (
            <Card
              key={design.id}
              role="link"
              tabIndex={0}
              aria-label={t("editDesign", { name: design.name })}
              onClick={() => openEditor(design)}
              onKeyDown={(event) => handleCardKeyDown(event, design)}
              className="group/card cursor-pointer gap-0 rounded-lg py-0 transition-colors hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <CardContent className="px-0">
                <div className="relative aspect-video overflow-hidden border-b bg-muted">
                  {design.previewUrl ? (
                    <Image
                      src={design.previewUrl}
                      alt={design.name}
                      fill
                      className="object-cover transition-transform group-hover/card:scale-[1.02]"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <ImageIcon />
                    </div>
                  )}
                </div>
              </CardContent>
              <CardHeader className="py-4">
                <CardTitle className="truncate">{design.name}</CardTitle>
                <CardDescription>
                  {t("updatedAt", {
                    date: format.dateTime(new Date(design.updatedAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })}
                </CardDescription>
                <CardAction>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={tc("openMenu")}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-40"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/thumbnail/${design.id}`}>
                          <Edit />
                          {tc("edit")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void handleDuplicate(design)}>
                        <Copy />
                        {t("duplicate")}
                      </DropdownMenuItem>
                      {design.previewUrl ? (
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/admin/blog/new?thumbnail=${encodeURIComponent(design.previewUrl)}`}
                          >
                            <FileText />
                            {t("useForBlog")}
                          </Link>
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem disabled>
                          <FileText />
                          {t("useForBlog")}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteTarget(design)}
                      >
                        <Trash2 />
                        {tc("delete")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardAction>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState className="rounded-lg border">
          <EmptyStateIcon>
            <ImageIcon />
          </EmptyStateIcon>
          <EmptyStateTitle>
            {designs.length === 0 ? t("emptyTitle") : t("noneFound")}
          </EmptyStateTitle>
          <EmptyStateDescription>
            {designs.length === 0
              ? t("emptyDescription")
              : t("tryAnother")}
          </EmptyStateDescription>
          {designs.length === 0 ? (
            <EmptyStateAction>
              <Button asChild>
                <Link href="/admin/thumbnail/new">
                  <Plus />
                  {t("newDesign")}
                </Link>
              </Button>
            </EmptyStateAction>
          ) : null}
        </EmptyState>
      )}

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteBody")}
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
    </div>
  )
}
