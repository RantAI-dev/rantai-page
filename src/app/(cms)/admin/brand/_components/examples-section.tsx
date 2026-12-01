"use client"

import { useId, useState, type ReactNode } from "react"
import { Check, Copy, Download } from "lucide-react"

import { examplePostFiles, type ExamplePost } from "@/lib/brand/examples"
import { examplesFor } from "@/lib/brand/selection"
import { getBrand, getFormat, type SocialFormat } from "@/lib/brand/tokens"
import { Button, buttonVariants } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

import { H3, Preview, useBrandT, useGuideBrand } from "./doc"
import {
  AgentsApproval,
  ClawAlwaysOn,
  ClawInstall,
  LakehouseDepth,
  LlmopsAdapters,
  LlmopsRun,
  RantaiFamily,
  RantaiFde,
} from "./example-posts"
import { geistMono } from "./fonts"
import { SafeOverlay } from "./social-section"
import { useCopy } from "./use-copy"

/** Draws slide `i` of a post. */
export function renderPost(post: ExamplePost, f: SocialFormat, i: number): ReactNode {
  const mono = geistMono.className
  switch (post.id) {
    case "agents-approval":
      return <AgentsApproval f={f} />
    case "claw-install":
      return <ClawInstall f={f} mono={mono} />
    case "llmops-adapters":
      return <LlmopsAdapters f={f} />
    case "rantai-family":
      return <RantaiFamily f={f} />
    case "llmops-run":
      return <LlmopsRun f={f} />
    case "lakehouse-depths":
      return <LakehouseDepth f={f} slide={i as 0 | 1 | 2} />
    case "claw-always-on":
      return <ClawAlwaysOn f={f} mono={mono} />
    case "rantai-fde":
      return <RantaiFde f={f} />
    default:
      return null
  }
}

/** Posts whose background is light, so the safe-area guide is drawn dark. */
const ON_LIGHT = new Set(["agents-approval", "claw-install", "llmops-adapters", "rantai-fde"])

/** One slide drawn to scale. `data-export` lets the asset script find it
 * and capture it at full size. */
export function Slide({ post, i, showSafe }: { post: ExamplePost; i: number; showSafe: boolean }) {
  const t = useBrandT()
  const f = getFormat(post.format)
  const brand = getBrand(post.brand)
  const title = t(`examples.${post.id}.title`)
  return (
    <div
      data-export={`${post.id}-${i + 1}`}
      className="relative w-full min-w-0 overflow-hidden rounded-[10px] shadow-[0_10px_30px_-18px_rgb(0_0_0/0.45)]"
      style={{ aspectRatio: `${f.width} / ${f.height}`, containerType: "inline-size" }}
      role="img"
      aria-label={
        post.slides > 1
          ? t("social.examples.labelSlide", { brand: brand.name, n: i + 1, count: post.slides, title })
          : t("social.examples.label", { brand: brand.name, title })
      }
    >
      {renderPost(post, f, i)}
      <SafeOverlay format={f} show={showSafe} onLight={ON_LIGHT.has(post.id)} />
    </div>
  )
}

function CaptionPanel({ post, api }: { post: ExamplePost; api: ReturnType<typeof useCopy> }) {
  const t = useBrandT()
  const f = getFormat(post.format)
  const brand = getBrand(post.brand)
  const caption = t(`examples.${post.id}.caption`)
  const copied = api.copied === post.id
  const files = examplePostFiles(post)
  const name = (i: number) =>
    `${brand.name} ${post.id}${files.length > 1 ? ` ${i + 1}` : ""} ${f.width}x${f.height}.png`
  return (
    <div className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <p className="text-sm whitespace-pre-line">{caption}</p>
      <div className="flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-3">
        <Button
          variant="outline"
          onClick={() => api.copy(post.id, caption)}
          aria-label={copied ? t("social.examples.captionCopied") : t("social.examples.copyCaptionFor", { title: t(`examples.${post.id}.title`) })}
          className="w-[8.5rem] justify-start transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
        >
          {copied ? <Check className="text-[#0C7D4D]" /> : <Copy />}
          {copied ? t("common.copied") : t("social.examples.copyCaption")}
        </Button>
        {files.map((href, i) => (
          <a
            key={href}
            href={href}
            download={name(i)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
            )}
          >
            <Download data-icon="inline-start" />
            {files.length > 1 ? t("social.examples.slide", { n: i + 1 }) : t("social.examples.png", { width: f.width, height: f.height })}
          </a>
        ))}
      </div>
    </div>
  )
}

function ExamplePreview({ post, showSafe, api }: { post: ExamplePost; showSafe: boolean; api: ReturnType<typeof useCopy> }) {
  const t = useBrandT()
  const f = getFormat(post.format)
  const brand = getBrand(post.brand)
  const aspect = f.width / f.height
  return (
    <>
      <H3 id={`example-${post.id}`}>
        {brand.name} · {t(`examples.${post.id}.title`)}
      </H3>
      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
        {f.platform} {f.name} · {f.width} × {f.height}
        {post.slides > 1 ? ` · ${t("social.examples.slides", { count: post.slides })}` : ""}
      </p>
      <Preview
        stageClassName="bg-muted/40 p-4 sm:p-8"
        tabs={[
          {
            id: "preview",
            label: t("common.tabs.preview"),
            content: (
              <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center">
                {Array.from({ length: post.slides }, (_, i) => (
                  <div
                    key={i}
                    className="w-full"
                    // Tall posts stop at about 28rem high; carousels share the row.
                    style={{ maxWidth: post.slides > 1 ? `min(100%, calc(28rem * ${aspect}))` : `min(100%, calc(28rem * ${aspect}))` }}
                  >
                    <Slide post={post} i={i} showSafe={showSafe} />
                  </div>
                ))}
              </div>
            ),
          },
          { id: "caption", label: t("common.tabs.caption"), content: <CaptionPanel post={post} api={api} /> },
        ]}
      />
    </>
  )
}

export function ExamplesBlock() {
  const t = useBrandT()
  const brand = useGuideBrand()
  const [showSafe, setShowSafe] = useState(false)
  const switchId = useId()
  const api = useCopy()
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{t("social.examples.artNote")}</p>
        <div className="flex items-center gap-2">
          <Switch id={switchId} checked={showSafe} onCheckedChange={setShowSafe} />
          <Label htmlFor={switchId} className="text-xs whitespace-nowrap">
            {t("common.safeArea")}
          </Label>
        </div>
      </div>
      {examplesFor(brand.id).map((post) => (
        <ExamplePreview key={post.id} post={post} showSafe={showSafe} api={api} />
      ))}
    </>
  )
}
