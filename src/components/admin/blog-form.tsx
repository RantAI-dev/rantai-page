"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { startOfToday } from "date-fns";
import { toast } from "sonner";
import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { RichTextEditor } from "@/components/tiptap/rich-text-editor";
import { ImageUpload } from "@/components/admin/image-upload";
import { DateTimePicker } from "@/components/admin/datetime-picker";
import { AuthorSelect, type TeamAuthor } from "@/components/admin/author-select";
import { TagSelect, type TagOption } from "@/components/admin/tag-select";
import { BLOG_TITLE_MAX_LENGTH, normalizeBlogInput } from "@/lib/blog/input";
import type { BlogPost } from "@/lib/db/schema";

// Soft target for SEO meta descriptions; we warn past this, never block.
const EXCERPT_RECOMMENDED = 160;

// Formats a Date (or serialized date string) for a <input type="datetime-local">,
// which expects local-time "YYYY-MM-DDTHH:mm" with no timezone suffix.
function toDatetimeLocal(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

type Props = {
  post?: BlogPost;
  authors: TeamAuthor[];
  tags: TagOption[];
  heading: string;
  className?: string;
  /** Prefilled thumbnail URL for new posts (e.g. from the generator). */
  initialThumbnail?: string;
};

export function BlogForm({
  post,
  authors,
  tags,
  heading,
  className,
  initialThumbnail,
}: Props) {
  const t = useTranslations("admin.blog.form");
  const tc = useTranslations("admin.common");
  const router = useRouter();
  const isEdit = !!post;

  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [tag, setTag] = useState(post?.tag ?? tags[0]?.name ?? "");
  const [author, setAuthor] = useState(post?.author ?? "");
  const [thumbnail, setThumbnail] = useState(post?.thumbnail ?? initialThumbnail ?? "");
  const [published, setPublished] = useState(post?.published ?? false);
  const [scheduledFor, setScheduledFor] = useState(toDatetimeLocal(post?.scheduledFor));
  const [loading, setLoading] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const excerptOver = excerpt.length > EXCERPT_RECOMMENDED;

  // Keep a legacy author selectable so editing an old post never silently
  // drops its byline just because that person is no longer on the team.
  const authorOptions: TeamAuthor[] =
    author && !authors.some((member) => member.name === author)
      ? [{ name: author, role: null, imageUrl: null }, ...authors]
      : authors;

  // Keep a legacy tag selectable if a post still references a tag that was
  // since removed from the master list, so editing doesn't silently change it.
  const tagOptions: TagOption[] =
    tag && !tags.some((option) => option.name === tag)
      ? [{ name: tag, color: "slate" }, ...tags]
      : tags;

  useEffect(() => {
    if (!fullscreen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFullscreen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // A schedule only applies to unpublished posts; publishing now clears it.
    const schedule = published ? "" : scheduledFor;

    if (schedule && new Date(schedule).getTime() <= Date.now()) {
      toast.error(t("scheduleInPast"));
      return;
    }

    setLoading(true);

    const url = isEdit ? `/api/admin/blog/${post.id}` : "/api/admin/blog";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        normalizeBlogInput({ title, content, excerpt, tag, author, thumbnail, published, scheduledFor: schedule }),
      ),
    });

    setLoading(false);

    if (res.ok) {
      toast.success(isEdit ? t("updated") : t("created"));
      router.push("/admin/blog");
      router.refresh();
    } else {
      toast.error(tc("saveFailed"));
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        // The screen under the navbar, less the page's padding (`--page-pad`, admin-shell.tsx).
        "flex h-[calc(100svh-var(--app-navbar-h)-2*var(--page-pad))] flex-col gap-4",
        className
      )}
    >
      {/* Sticky header — title + actions stay visible without scrolling */}
      <div className="-mx-(--page-pad) -mt-(--page-pad) flex items-center justify-between gap-3 border-b bg-background px-(--page-pad) py-3">
        <h1 className="truncate text-xl font-semibold">{heading}</h1>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/blog")}
          >
            {tc("cancel")}
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? tc("saving") : isEdit ? t("update") : t("create")}
          </Button>
        </div>
      </div>

      <ResizablePanelGroup
        orientation="horizontal"
        className="min-h-96 flex-1 rounded-lg border"
      >
        {/* Left panel — metadata */}
        <ResizablePanel defaultSize={38} minSize={28}>
          <div className="h-full space-y-6 overflow-y-auto p-5">
            <ImageUpload kind="thumbnail" value={thumbnail} onChange={setThumbnail} folder="thumbnails" cover={{ title, tag }} />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="title">{t("title")} *</Label>
                <span className="text-xs text-muted-foreground">
                  {title.length}/{BLOG_TITLE_MAX_LENGTH}
                </span>
              </div>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={BLOG_TITLE_MAX_LENGTH}
                required
              />
              <p className="text-xs text-muted-foreground">
                {t("titleHint")}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="excerpt">{t("excerpt")} *</Label>
                <span
                  className={cn(
                    "text-xs",
                    excerptOver ? "text-destructive" : "text-muted-foreground"
                  )}
                >
                  {excerpt.length}/{EXCERPT_RECOMMENDED}
                </span>
              </div>
              <Textarea
                id="excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={4}
                required
              />
              <p className="text-xs text-muted-foreground">
                {t("excerptHint", { max: EXCERPT_RECOMMENDED })}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tag">{t("tag")} *</Label>
              <TagSelect value={tag} options={tagOptions} onChange={setTag} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="author">{t("author")}</Label>
              <AuthorSelect
                value={author}
                options={authorOptions}
                onChange={setAuthor}
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                id="published"
                checked={published}
                onCheckedChange={setPublished}
              />
              <Label htmlFor="published">{t("published")}</Label>
            </div>

            {/* A schedule only makes sense for posts that aren't already live. */}
            {!published && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="scheduledFor">{t("schedule")}</Label>
                  {scheduledFor && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-muted-foreground"
                      onClick={() => setScheduledFor("")}
                    >
                      {tc("clear")}
                    </Button>
                  )}
                </div>
                <DateTimePicker
                  id="scheduledFor"
                  value={scheduledFor}
                  onChange={setScheduledFor}
                  disabled={(date) => date < startOfToday()}
                />
                <p className="text-xs text-muted-foreground">
                  {scheduledFor
                    ? t("scheduleHint")
                    : t("scheduleEmptyHint")}
                </p>
              </div>
            )}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Right panel — content editor */}
        <ResizablePanel defaultSize={62} minSize={30}>
          <div
            className={cn(
              "flex min-h-0 flex-col gap-2",
              fullscreen ? "fixed inset-0 z-50 bg-background p-4" : "h-full p-5"
            )}
          >
            <div className="flex shrink-0 items-center justify-between">
              <Label>{t("content")} *</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFullscreen((v) => !v)}
              >
                {fullscreen ? (
                  <>
                    <Minimize2 className="mr-2 size-4" /> {t("exitFullscreen")}
                  </>
                ) : (
                  <>
                    <Maximize2 className="mr-2 size-4" /> {t("fullscreen")}
                  </>
                )}
              </Button>
            </div>
            <RichTextEditor
              value={content}
              onChange={setContent}
              className="max-h-none min-h-0 flex-1"
            />
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </form>
  )
}
