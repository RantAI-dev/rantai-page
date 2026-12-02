"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ImageIcon, PenTool, UploadIcon, XIcon } from "lucide-react";
import {
  getUploadErrorCode,
  MAX_UPLOAD_LABEL,
  type UploadFolder,
} from "@/lib/upload";

// Brand Studio, loaded only when a cover is designed.
const CoverStudio = dynamic(() => import("@/components/admin/studio/cover-studio"), { ssr: false });

interface Props {
  value: string;
  onChange: (url: string) => void;
  /** What the image is: sets the label and the empty-state wording. */
  kind?: "image" | "thumbnail" | "cover" | "photo";
  /** Blob storage folder for uploads. Defaults to "thumbnails". */
  folder?: UploadFolder;
  /** A blog post's cover: "Design a cover" / "Edit cover" open Brand Studio,
   * prefilled with the post's title and tag. */
  cover?: { title: string; tag: string };
}

export function ImageUpload({
  value,
  onChange,
  kind = "image",
  folder = "thumbnails",
  cover,
}: Readonly<Props>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [designing, setDesigning] = useState(false);
  const ts = useTranslations("studio.cover");

  const t = useTranslations("admin.upload");
  const label = t(`kinds.${kind}.label`);
  const noun = t(`kinds.${kind}.noun`);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = getUploadErrorCode(file);
    if (validationError) {
      toast.error(
        validationError === "type"
          ? t("typeNotAllowed")
          : t("tooLarge", { max: MAX_UPLOAD_LABEL }),
      );
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    setUploading(false);

    if (res.ok) {
      const { url } = await res.json();
      onChange(url);
    } else {
      toast.error(t("failed"));
    }

    // reset input so same file can be re-uploaded if needed
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-3">
      <Label>{label}</Label>

      {value ? (
        /* Preview */
        <div className="relative w-full">
          <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-muted">
            <Image
              src={value}
              alt={t("preview", { noun })}
              fill
              className="object-cover"
              loading="eager"
              unoptimized
            />
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label={t("remove")}
            className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-white shadow"
          >
            <XIcon className="size-3" />
          </button>
          {cover ? (
            <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setDesigning(true)}>
              <PenTool />
              {ts("edit")}
            </Button>
          ) : null}
        </div>
      ) : (
        /* Empty state */
        <Empty className="w-full border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ImageIcon />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle", { noun })}</EmptyTitle>
            <EmptyDescription>
              {cover
                ? t("emptyWithGenerator", { noun })
                : t("empty", { noun })}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <UploadIcon className="mr-2 size-4" />
                {uploading ? t("uploading") : t("upload")}
              </Button>
              {cover ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setDesigning(true)}>
                  <PenTool />
                  {ts("design")}
                </Button>
              ) : null}
            </div>
          </EmptyContent>
        </Empty>
      )}

      {cover && designing ? (
        <CoverStudio
          title={cover.title}
          tag={cover.tag}
          current={value}
          onUse={(url) => onChange(url)}
          onClose={() => setDesigning(false)}
        />
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
