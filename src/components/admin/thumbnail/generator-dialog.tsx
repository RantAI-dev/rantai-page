"use client"

import { useState } from "react"
import { Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

import type { UploadFolder } from "@/lib/upload"

import { ThumbnailGenerator } from "./generator"

interface ThumbnailGeneratorDialogProps {
  onUse: (url: string) => void
  /** Blob storage folder for the generated thumbnail. */
  folder?: UploadFolder
}

export function ThumbnailGeneratorDialog({
  onUse,
  folder,
}: ThumbnailGeneratorDialogProps) {
  const t = useTranslations("admin.thumbnail")
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Sparkles className="mr-2 size-4" />
          {t("createWithGenerator")}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[85vh] max-w-[90vw] flex-col gap-4 sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{t("generatorTitle")}</DialogTitle>
          <DialogDescription>
            {t("generatorDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1">
          <ThumbnailGenerator
            resizable={false}
            folder={folder}
            onUse={(url) => {
              onUse(url)
              setOpen(false)
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
