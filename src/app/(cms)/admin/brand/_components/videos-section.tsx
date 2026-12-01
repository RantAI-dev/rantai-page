"use client"

import { Check, Copy } from "lucide-react"

import { downloadUrl, megabytes, videoRatio, type BrandVideo } from "@/lib/brand/videos"
import { videosFor } from "@/lib/brand/selection"
import { getBrand } from "@/lib/brand/tokens"
import { Button } from "@/components/ui/button"

import { DownloadChip, H2, H3, Lead, Preview, RuleCard, RuleGrid, useBrandT, useGuideBrand } from "./doc"
import { useCopy } from "./use-copy"

function Player({ video }: { video: BrandVideo }) {
  const t = useBrandT()
  const tall = video.height > video.width
  return (
    <video
      controls
      playsInline
      preload="none"
      poster={video.posterSmall}
      aria-label={t(`videos.items.${video.id}.title`)}
      className="block rounded-[10px] bg-black shadow-[0_10px_30px_-18px_rgb(0_0_0/0.5)]"
      style={{
        aspectRatio: `${video.width} / ${video.height}`,
        width: tall ? "min(100%, calc(28rem * 9 / 16))" : "100%",
      }}
    >
      <source src={video.src} type="video/mp4" />
    </video>
  )
}

function Files({ video, api }: { video: BrandVideo; api: ReturnType<typeof useCopy> }) {
  const t = useBrandT()
  const brand = getBrand(video.brand)
  const caption = t(`videos.items.${video.id}.caption`)
  const copied = api.copied === video.id
  return (
    <div className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <p className="text-sm whitespace-pre-line">{caption}</p>
      <div className="flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-3">
        <Button
          variant="outline"
          onClick={() => api.copy(video.id, caption)}
          className="w-[8.5rem] justify-start transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
        >
          {copied ? <Check className="text-[#0C7D4D]" /> : <Copy />}
          {copied ? t("common.copied") : t("social.examples.copyCaption")}
        </Button>
        <DownloadChip href={downloadUrl(video.src)} file={`${brand.name} ${video.file}.mp4`} label={`${t("videos.files.sound")} · ${megabytes(video.bytes.src)}`} />
        <DownloadChip href={downloadUrl(video.srcMuted)} file={`${brand.name} ${video.file} muted.mp4`} label={`${t("videos.files.muted")} · ${megabytes(video.bytes.muted)}`} />
        <DownloadChip href={video.poster} file={`${brand.name} ${video.file} poster.jpg`} label={t("videos.files.poster")} />
      </div>
    </div>
  )
}

export function VideosDoc() {
  const t = useBrandT()
  const brand = useGuideBrand()
  const videos = videosFor(brand.id)
  const api = useCopy()
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("videos.how.description")}</Lead>
      <RuleGrid>
        <RuleCard title={t("videos.how.mutedTitle")} line={t("videos.how.muted")} stageClassName="bg-muted/40">
          <div className="flex items-end gap-1" aria-hidden>
            {[18, 30, 12, 26, 20, 34, 16].map((h, i) => (
              <span key={i} className="w-2 rounded-full bg-foreground/25" style={{ height: h }} />
            ))}
          </div>
        </RuleCard>
        <RuleCard title={t("videos.how.fitTitle")} line={t("videos.how.fit")} stageClassName="bg-muted/40">
          <div className="flex items-end gap-3" aria-hidden>
            <span className="grid h-24 w-[3.4rem] place-items-center rounded-md bg-background text-[11px] text-muted-foreground ring-1 ring-foreground/15">9:16</span>
            <span className="grid h-[3.4rem] w-24 place-items-center rounded-md bg-background text-[11px] text-muted-foreground ring-1 ring-foreground/15">16:9</span>
          </div>
        </RuleCard>
        <RuleCard title={t("videos.how.audioTitle")} line={t("videos.how.audio")} stageClassName="bg-muted/40">
          <svg viewBox="0 0 120 40" className="w-32 text-foreground/40" aria-hidden>
            <path d="M0 20 Q10 4 20 20 T40 20 T60 20 T80 20 T100 20 T120 20" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        </RuleCard>
      </RuleGrid>

      <H2 id="videos">{t("videos.h.list")}</H2>
      <Lead>{t("pages.videos.description")}</Lead>
      {videos.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
          {t("videos.none", { name: brand.name })}
        </p>
      ) : null}
      {videos.map((video) => (
        <div key={video.id}>
          <H3 id={`video-${video.id}`}>{t(`videos.items.${video.id}.title`)}</H3>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{t(`videos.items.${video.id}.description`)}</p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {videoRatio(video)} · {video.width} × {video.height} · {video.seconds} s · {megabytes(video.bytes.src)}
          </p>
          <Preview
            stageClassName="bg-muted/40 p-4 sm:p-8"
            tabs={[
              { id: "preview", label: t("common.tabs.preview"), content: <Player video={video} /> },
              { id: "files", label: t("common.tabs.caption"), content: <Files video={video} api={api} /> },
            ]}
          />
        </div>
      ))}

      <H2 id="make">{t("videos.h.make")}</H2>
      <Lead>{t("videos.make.line")}</Lead>
    </>
  )
}
