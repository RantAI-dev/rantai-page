"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { Copy, Download, FolderOpen, LayoutGrid, MoreHorizontal, Plus, Search, Table2, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import type { ColumnDef } from "@tanstack/react-table"

import { AdminDateTime } from "@/components/admin/admin-date-time"
import { DataTable } from "@/components/data-table/data-table"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { DataTablePagination } from "@/components/data-table/data-table-pagination"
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import type { DesignRow } from "@/lib/brand/studio/designs-query"
import type { CaptionBook, Design } from "@/lib/brand/studio/templates"
import { cn } from "@/lib/utils"

import { downloadBlob, renderFiles, zipFiles, fileBase } from "./export"
import type { SavedRef } from "./focus"
import { Post } from "./post"
import { StudioFrame, useStudio } from "./studio"
import { FormatIcon, LogoTile, useBrandName } from "./ui"

export type { DesignRow }

const VIEW_KEY = "studio-designs-view"

/**
 * Your designs: every saved design, as the CMS's data table (to sort and
 * tidy) or a gallery of live previews (to recognise). The table is the
 * default; the choice is remembered in this browser.
 */
export function YourDesigns({
  captions,
  rows,
  pageCount,
  open,
}: {
  captions: CaptionBook
  rows: DesignRow[]
  pageCount: number
  open?: { design: Design; saved: SavedRef }
}) {
  return (
    <StudioFrame captions={captions} initial={open}>
      <DesignsList rows={rows} pageCount={pageCount} />
    </StudioFrame>
  )
}

function DesignsList({ rows, pageCount }: { rows: DesignRow[]; pageCount: number }) {
  const t = useTranslations("studio.designs")
  const ts = useTranslations("studio")
  const { open } = useStudio()
  const [isPending, startTransition] = useTransition()
  const [view, setView] = useState<"table" | "gallery">("table")
  useEffect(() => {
    try {
      // The saved choice only exists in the browser, so it is read after the first paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(VIEW_KEY) === "gallery") setView("gallery")
    } catch {
      // private window: the table it is
    }
  }, [])
  function chooseView(v: "table" | "gallery") {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // not remembered, still switched
    }
  }

  const brandName = useBrandName()
  const openRow = (row: DesignRow) => open(row.design, { saved: { id: row.design.id, updatedAt: row.updatedAt } })

  const columns = useMemo<ColumnDef<DesignRow>[]>(
    () => [
      {
        id: "name",
        accessorFn: (r) => r.design.name,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t("name")} />,
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-3">
            <Thumb design={row.original.design} size={36} />
            <span className="truncate font-medium" title={row.original.design.name || ts("focus.untitled")}>
              {row.original.design.name || ts("focus.untitled")}
            </span>
          </div>
        ),
        meta: { label: t("name") },
        size: 260,
        enableHiding: false,
      },
      {
        id: "brand",
        accessorFn: (r) => r.design.brand,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t("brand")} />,
        cell: ({ row }) => (
          <span className="flex items-center gap-2 whitespace-nowrap">
            <LogoTile brand={row.original.design.brand} />
            {brandName(row.original.design.brand)}
          </span>
        ),
        meta: { label: t("brand"), className: "max-md:hidden" },
        size: 170,
      },
      {
        id: "format",
        accessorFn: (r) => r.design.format,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t("format")} />,
        cell: ({ row }) => {
          const f = getStudioFormat(row.original.design.format)
          return (
            <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
              <FormatIcon format={f.id} />
              {ts(`formats.${f.id}`)}
              <span className="tabular-nums">
                · {f.width} × {f.height}
              </span>
            </span>
          )
        },
        meta: { label: t("format"), className: "max-lg:hidden" },
        size: 230,
      },
      {
        id: "templateId",
        accessorFn: (r) => r.design.template,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t("template")} />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{ts(`templates.${row.original.design.template}`)}</span>,
        meta: { label: t("template"), className: "max-xl:hidden" },
        size: 160,
      },
      {
        id: "updatedAt",
        accessorFn: (r) => r.updatedAt,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t("updated")} />,
        cell: ({ row }) => <AdminDateTime value={row.original.updatedAt} />,
        meta: { label: t("updated"), className: "max-sm:hidden" },
        size: 150,
      },
      {
        id: "owner",
        accessorFn: (r) => r.owner,
        header: t("owner"),
        cell: ({ row }) => <span className="truncate text-muted-foreground">{row.original.owner.split("@")[0]}</span>,
        meta: { label: t("owner"), className: "max-xl:hidden" },
        size: 110,
        enableSorting: false,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <RowActions row={row.original} onOpen={() => openRow(row.original)} />
          </div>
        ),
        size: 56,
        enableSorting: false,
        enableHiding: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, ts, brandName]
  )

  const { table } = useDataTable({
    data: rows,
    columns,
    pageCount,
    shallow: false,
    startTransition,
    initialState: {
      sorting: [{ id: "updatedAt", desc: true }],
      columnPinning: { right: ["actions"] },
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    getRowId: (row) => row.design.id,
  })

  const [q, setQ] = useQueryState("q", parseAsString.withDefault("").withOptions({ shallow: false, startTransition }))
  const [, setPage] = useQueryState("page", parseAsInteger.withDefault(1).withOptions({ shallow: false, startTransition }))

  const empty = rows.length === 0
  const emptyState = q ? (
    <div className="py-14 text-center text-sm text-muted-foreground">{t("noMatch", { q })}</div>
  ) : (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <FolderOpen className="size-6 text-muted-foreground" />
      <div className="text-sm font-medium">{t("empty")}</div>
      <p className="text-sm text-muted-foreground">{t("emptyBody")}</p>
      <Button asChild variant="outline">
        <Link href="/admin/studio">{t("start")}</Link>
      </Button>
    </div>
  )

  return (
    <TooltipProvider delayDuration={400}>
      <div className={cn("flex flex-col gap-4 transition-opacity", isPending && "opacity-60")}>
        {/* One row: title, then search, view and New on the right. */}
        <div className="flex min-h-8 items-center gap-2">
          <h1 className="mr-auto truncate text-xl font-semibold tracking-tight">{t("title")}</h1>
          <SearchBox
            value={q}
            label={t("search")}
            clearLabel={t("clear")}
            onChange={(v) => {
              void setPage(1)
              void setQ(v === "" ? null : v)
            }}
          />
          <div role="radiogroup" aria-label={t("view")} className="inline-flex rounded-lg bg-muted p-0.5">
            {(
              [
                ["table", <Table2 key="i" />, t("viewTable")],
                ["gallery", <LayoutGrid key="i" />, t("viewGallery")],
              ] as const
            ).map(([v, icon, label]) => (
              <Tooltip key={v}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={view === v}
                    aria-label={label}
                    onClick={() => chooseView(v)}
                    className={cn(
                      "grid size-7 place-items-center rounded-md transition-colors duration-150 [&_svg]:size-4",
                      view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {icon}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <Button asChild>
            <Link href="/admin/studio">
              <Plus />
              <span className="max-sm:hidden">{t("new")}</span>
            </Link>
          </Button>
        </div>

        {view === "table" ? (
          <DataTable table={table} onRowClick={openRow} emptyState={emptyState} />
        ) : empty ? (
          emptyState
        ) : (
          <>
            <div className="gap-3 [columns:2] md:gap-5 md:[columns:4_220px]">
              {rows.map((row) => (
                <GalleryCard key={row.design.id} row={row} onOpen={() => openRow(row)} />
              ))}
            </div>
            <DataTablePagination table={table} />
          </>
        )}
      </div>
    </TooltipProvider>
  )
}

/** Icon-only until clicked or "/" pressed; then a 280 px field. */
function SearchBox({ value, label, clearLabel, onChange }: { value: string; label: string; clearLabel: string; onChange: (v: string) => void }) {
  const [openBox, setOpenBox] = useState(value !== "")
  const [text, setText] = useState(value)
  const input = useRef<HTMLInputElement>(null)
  const debounced = useDebouncedCallback(onChange, 300)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key !== "/" || el.isContentEditable || ["INPUT", "TEXTAREA"].includes(el.tagName)) return
      e.preventDefault()
      setOpenBox(true)
      requestAnimationFrame(() => input.current?.focus())
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])
  if (!openBox) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={() => {
              setOpenBox(true)
              requestAnimationFrame(() => input.current?.focus())
            }}
          >
            <Search />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {label} <kbd className="ml-1 opacity-70">/</kbd>
        </TooltipContent>
      </Tooltip>
    )
  }
  return (
    <div className="relative w-[min(280px,45vw)] animate-in fade-in-0 duration-150">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          debounced(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setText("")
            onChange("")
            setOpenBox(false)
          }
        }}
        onBlur={() => {
          if (!text) setOpenBox(false)
        }}
        className="h-8 w-full rounded-lg border bg-background pr-8 pl-8 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {text ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            setText("")
            onChange("")
            input.current?.focus()
          }}
          className="absolute top-1/2 right-1.5 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}

/** A design's live preview, fitted in a square box. */
function Thumb({ design, size }: { design: Design; size: number }) {
  const f = getStudioFormat(design.format)
  const r = f.width / f.height
  const w = r >= 1 ? size : size * r
  return (
    <span className="pointer-events-none grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden="true">
      <span className="block overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15" style={{ width: w }}>
        <Post design={design} />
      </span>
    </span>
  )
}

function GalleryCard({ row, onOpen }: { row: DesignRow; onOpen: () => void }) {
  const ts = useTranslations("studio")
  const d = row.design
  return (
    <div className="group relative mb-3 break-inside-avoid md:mb-5">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={d.name || ts("focus.untitled")}
      >
        <div className="pointer-events-none overflow-hidden rounded-md shadow-[0_1px_2px_rgba(0,0,0,.06),0_10px_28px_-16px_rgba(0,0,0,.25)] transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-[3px] group-hover:shadow-[0_1px_2px_rgba(0,0,0,.06),0_22px_44px_-18px_rgba(0,0,0,.32)] motion-reduce:transition-none dark:group-hover:shadow-[0_0_0_1px_var(--border)]">
          <Post design={d} />
        </div>
      </button>
      <div className="mt-2 flex items-center gap-1.5 text-[12.5px] whitespace-nowrap">
        <LogoTile brand={d.brand} />
        <b className="min-w-0 truncate font-medium">{d.name || ts("focus.untitled")}</b>
        <span className="ml-auto shrink-0 text-muted-foreground">
          <AdminDateTime value={row.updatedAt} variant="compact" />
        </span>
        <RowActions row={row} onOpen={onOpen} small />
      </div>
    </div>
  )
}

function RowActions({ row, onOpen, small }: { row: DesignRow; onOpen: () => void; small?: boolean }) {
  const t = useTranslations("studio.designs")
  const ts = useTranslations("studio")
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const d = row.design
  const name = d.name || ts("focus.untitled")

  async function duplicate() {
    const res = await fetch(`/api/admin/studio/designs/${d.id}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: t("copyName", { name }).slice(0, 120) }),
    })
    if (res.ok) {
      toast.success(t("duplicated"))
      router.refresh()
    } else toast.error(t("failed"))
  }

  async function download() {
    try {
      const files = await renderFiles(d, [d.format])
      if (files.length === 1) downloadBlob(files[0].blob, files[0].name)
      else downloadBlob(await zipFiles(files), `${fileBase(d)}.zip`)
    } catch {
      toast.error(ts("export.failed"))
    }
  }

  async function remove() {
    setBusy(true)
    const res = await fetch(`/api/admin/studio/designs/${d.id}`, { method: "DELETE" })
    setBusy(false)
    if (res.ok) {
      setConfirm(false)
      toast.success(t("deleted"))
      router.refresh()
    } else toast.error(t("failed"))
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size={small ? "icon-sm" : "icon"} aria-label={t("actions")}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={onOpen}>
            <FolderOpen />
            {t("open")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void duplicate()}>
            <Copy />
            {t("duplicate")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void download()}>
            <Download />
            {t("download")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            <Trash2 />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteBody", { name })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()} disabled={busy} className="bg-destructive text-white hover:bg-destructive/90">
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
