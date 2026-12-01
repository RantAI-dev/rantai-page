"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import {
  CalendarClock,
  EyeIcon,
  ImageIcon,
  Link2,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";

import { siteConfig } from "@/lib/config";
import { getBlogPostingDate, type BlogPublicationStatus } from "@/lib/blog/date";
import type { BlogPost } from "@/lib/db/schema";
import type { Option } from "@/lib/data-table/types";
import { XIcon, LinkedInIcon, ThreadsIcon, FacebookIcon } from "@/components/shared/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BlogStatusBadge } from "@/components/admin/blog-status-badge";
import { AdminDateTime } from "@/components/admin/admin-date-time";
import type { AdminT } from "@/components/admin/admin-t";

// A posting date stacked as day over time, for the narrow Publishing column.
function StackedDateTime({ value }: { value: Date }) {
  const format = useFormatter();

  return (
    <span>
      <span className="block">
        {format.dateTime(value, { day: "2-digit", month: "short", year: "numeric" })}
      </span>
      <span className="block">
        {format.dateTime(value, { hour: "2-digit", minute: "2-digit", hour12: false })}
      </span>
    </span>
  );
}

export type AdminBlogPost = BlogPost & {
  publicationStatus: BlogPublicationStatus;
};

function BlogActionsCell({ post }: { post: AdminBlogPost }) {
  const t = useTranslations("admin.blog");
  const tc = useTranslations("admin.common");
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const url = `${siteConfig.url}/blog/${post.slug}`;

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    setDeleting(false);
    if (res.ok) {
      toast.success(tc("deleted"));
      router.push("/admin/blog");
      router.refresh();
    } else {
      toast.error(tc("deleteFailed"));
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(url);
    toast.success(t("linkCopied"));
  }

  function shareX() {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function shareLinkedIn() {
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function shareThreads() {
    window.open(
      `https://www.threads.net/intent/post?text=${encodeURIComponent(post.title + " " + url)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function shareFacebook() {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("actionsFor", { title: post.title })}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/admin/blog/${post.id}/edit`}>
              <Pencil />
              {tc("edit")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/admin/blog/preview/${post.slug}`} target="_blank" rel="noreferrer">
              <EyeIcon />
              {t("preview")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Share2 />
              {t("share")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={copyLink}>
                <Link2 />
                {t("copyLink")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={shareX}>
                <XIcon />
                {t("shareOn", { network: "X" })}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={shareLinkedIn}>
                <LinkedInIcon />
                {t("shareOn", { network: "LinkedIn" })}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={shareThreads}>
                <ThreadsIcon />
                {t("shareOn", { network: "Threads" })}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={shareFacebook}>
                <FacebookIcon />
                {t("shareOn", { network: "Facebook" })}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 />
            {tc("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{tc("cannotUndo")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {tc("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const STATUS_VARIANT = {
  published: "default",
  scheduled: "outline",
  draft: "secondary",
} satisfies Record<BlogPublicationStatus, "default" | "outline" | "secondary">;

export function getBlogColumns(
  tagOptions: Option[],
  statusOptions: Option[],
  t: AdminT,
): ColumnDef<AdminBlogPost>[] {
  return [
    {
      id: "thumbnail",
      accessorKey: "thumbnail",
      header: "",
      cell: ({ getValue }) => {
        const src = getValue<string | null>();
        return src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-10 w-16 rounded bg-muted object-cover" />
        ) : (
          <div className="flex h-10 w-16 items-center justify-center rounded bg-muted text-muted-foreground">
            <ImageIcon className="h-4 w-4" />
          </div>
        );
      },
      meta: { label: t("blog.thumbnail"), className: "w-[88px] max-lg:hidden" },
      size: 88,
      enableSorting: false,
      enableHiding: true,
    },
    {
      id: "title",
      accessorKey: "title",
      header: ({ column }) => <DataTableColumnHeader column={column} label={t("common.title")} />,
      cell: ({ getValue, row }) => (
        <Link
          href={`/admin/blog/${row.original.id}/edit`}
          className="block truncate font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {getValue<string>()}
        </Link>
      ),
      meta: { label: t("common.title"), className: "w-[280px] max-md:!w-[160px]" },
      size: 280,
      enableSorting: true,
      enableHiding: false,
    },
    {
      id: "tag",
      accessorKey: "tag",
      header: ({ column }) => <DataTableColumnHeader column={column} label={t("blog.tag")} />,
      cell: ({ getValue }) => <Badge variant="outline">{getValue<string>()}</Badge>,
      meta: {
        label: t("blog.tag"),
        variant: "multiSelect",
        options: tagOptions,
        className: "w-[100px] max-lg:hidden",
      },
      size: 120,
      enableSorting: true,
      enableColumnFilter: true,
    },
    {
      id: "createdAt",
      accessorKey: "createdAt",
      header: ({ column }) => <DataTableColumnHeader column={column} label={t("blog.createdDate")} />,
      cell: ({ getValue }) => <AdminDateTime variant="compact" value={getValue<Date>()} />,
      meta: { label: t("blog.createdDate"), className: "w-[130px] max-xl:hidden" },
      size: 130,
      enableSorting: true,
    },
    {
      id: "updatedAt",
      accessorKey: "updatedAt",
      header: ({ column }) => <DataTableColumnHeader column={column} label={t("blog.lastModified")} />,
      cell: ({ getValue }) => <AdminDateTime variant="compact" value={getValue<Date>()} />,
      meta: { label: t("blog.lastModified"), className: "w-[130px] max-xl:hidden" },
      size: 130,
      enableSorting: true,
    },
    {
      id: "scheduledFor",
      accessorFn: (post) => getBlogPostingDate(post),
      header: ({ column }) => <DataTableColumnHeader column={column} label={t("blog.postingDate")} />,
      cell: ({ getValue, row }) => (
        <span>
          {getValue<Date | null>() ? (
            <AdminDateTime variant="compact" value={getValue<Date>()} />
          ) : (
            <span className="text-muted-foreground">{t("blog.notPublished")}</span>
          )}
          {row.original.publicationStatus === "scheduled" ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">{t("blog.status.scheduled")}</span>
          ) : null}
        </span>
      ),
      meta: { label: t("blog.postingDate"), className: "w-[130px] max-md:hidden" },
      size: 130,
      enableSorting: true,
    },
    {
      id: "publicationStatus",
      accessorKey: "publicationStatus",
      header: t("blog.statusLabel"),
      cell: ({ getValue, row }) => (
        <BlogStatusBadge
          id={row.original.id}
          status={getValue<BlogPublicationStatus>()}
          scheduledFor={row.original.scheduledFor}
        />
      ),
      meta: {
        label: t("blog.statusLabel"),
        variant: "multiSelect",
        options: statusOptions,
        className: "w-[100px] max-md:hidden",
      },
      size: 100,
      enableSorting: false,
      enableColumnFilter: true,
    },
    {
      id: "publishingSummary",
      accessorFn: (post) => post.publicationStatus,
      header: t("blog.publishing"),
      cell: ({ row }) => {
        const postingDate = getBlogPostingDate(row.original);
        const status = row.original.publicationStatus;

        return (
          <div className="flex flex-col items-start gap-1">
            <Badge variant={STATUS_VARIANT[status]}>{t(`blog.status.${status}`)}</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarClock className="size-3 shrink-0" />
              {postingDate ? (
                <StackedDateTime value={postingDate} />
              ) : (
                t("blog.notPublished")
              )}
            </span>
          </div>
        );
      },
      meta: { label: t("blog.publishing"), className: "md:hidden max-md:!w-[145px]" },
      size: 145,
      enableSorting: false,
      enableHiding: false,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <BlogActionsCell post={row.original} />
        </div>
      ),
      meta: { className: "max-md:!w-10" },
      size: 48,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },
  ];
}
