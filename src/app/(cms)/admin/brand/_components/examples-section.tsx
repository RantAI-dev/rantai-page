"use client"

import { useId, useState, type CSSProperties, type ReactNode } from "react"
import { Check, Copy, Download } from "lucide-react"

import { EXAMPLE_POSTS, examplePostFiles, type ExamplePost } from "@/lib/brand/examples"
import { getBrand, getFormat, type SocialFormat } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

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
import { CARD, GuideSection } from "./guide-section"
import { SafeOverlay } from "./social-section"
import { useCopy } from "./use-copy"

/** Draws slide `i` of a post. */
function render(post: ExamplePost, f: SocialFormat, i: number, mono: string): ReactNode {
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

/** Rows on a wide screen. Within a row, cards share one height. */
const ROWS = [
  ["agents-approval", "claw-install", "llmops-adapters"],
  ["rantai-family", "llmops-run"],
  ["lakehouse-depths"],
  ["claw-always-on", "rantai-fde"],
].map((ids) => ids.map((id) => EXAMPLE_POSTS.find((p) => p.id === id)!))

/** Gap between carousel slides, roughly, as a share of a slide's width. */
const SLIDE_GAP = 0.02

function Slide({
  post,
  f,
  i,
  mono,
  showSafe,
}: {
  post: ExamplePost
  f: SocialFormat
  i: number
  mono: string
  showSafe: boolean
}) {
  const brand = getBrand(post.brand)
  return (
    <div
      data-export={`${post.id}-${i + 1}`}
      className="relative w-full min-w-0 overflow-hidden rounded-[10px]"
      style={{ aspectRatio: `${f.width} / ${f.height}`, containerType: "inline-size" }}
      role="img"
      aria-label={`${brand.name} example post${post.slides > 1 ? `, slide ${i + 1} of ${post.slides}` : ""}: ${post.title}`}
    >
      {render(post, f, i, mono)}
      <SafeOverlay format={f} show={showSafe} onLight={ON_LIGHT.has(post.id)} />
    </div>
  )
}

function CopyCaption({ post, api }: { post: ExamplePost; api: ReturnType<typeof useCopy> }) {
  const copied = api.copied === post.id
  const failed = api.failed === post.id
  return (
    <button
      type="button"
      onClick={() => api.copy(post.id, post.caption)}
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "w-[7.25rem] justify-start transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
      aria-label={copied ? "Caption copied" : `Copy caption for ${post.title}`}
    >
      <span className="relative size-3.5 shrink-0">
        <Copy
          aria-hidden
          className={cn(
            "absolute inset-0 size-3.5 transition-[opacity,transform] duration-200 ease-out",
            copied ? "scale-50 opacity-0" : "scale-100 opacity-100"
          )}
        />
        <Check
          aria-hidden
          className={cn(
            "absolute inset-0 size-3.5 text-[#0C7D4D] transition-[opacity,transform] duration-200 ease-out",
            copied ? "scale-100 opacity-100" : "scale-50 opacity-0"
          )}
        />
      </span>
      {copied ? "Copied" : failed ? "Copy failed" : "Copy caption"}
    </button>
  )
}

function DownloadPng({ post, f }: { post: ExamplePost; f: SocialFormat }) {
  const brand = getBrand(post.brand)
  const files = examplePostFiles(post)
  const name = (i: number) =>
    `${brand.name} ${post.title}${files.length > 1 ? ` ${i + 1}` : ""} ${f.width}x${f.height}.png`
  const className = cn(
    buttonVariants({ variant: "ghost", size: "icon-sm" }),
    "transition-[background-color,transform] duration-150 ease-out active:scale-[0.94]"
  )
  if (files.length === 1)
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <a href={files[0]} download={name(0)} aria-label={`Download PNG, ${f.width} by ${f.height}`} className={className}>
            <Download />
          </a>
        </TooltipTrigger>
        <TooltipContent>
          PNG · {f.width} × {f.height}
        </TooltipContent>
      </Tooltip>
    )
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger aria-label="Download slides as PNG" className={className}>
            <Download />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          PNG · {f.width} × {f.height}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-auto">
        {files.map((href, i) => (
          <DropdownMenuItem key={href} asChild>
            <a href={href} download={name(i)}>
              Slide {i + 1}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function PostCard({
  post,
  mono,
  showSafe,
  api,
}: {
  post: ExamplePost
  mono: string
  showSafe: boolean
  api: ReturnType<typeof useCopy>
}) {
  const f = getFormat(post.format)
  const brand = getBrand(post.brand)
  const slideAspect = f.width / f.height
  // Width over height of everything the card draws, gaps included.
  const aspect = post.slides * slideAspect + (post.slides - 1) * SLIDE_GAP * slideAspect
  return (
    <li
      className={cn(
        CARD,
        "flex min-w-0 flex-col gap-3 p-2.5 md:basis-0",
        // On a phone, tall posts stop at about 26rem high.
        "max-md:mx-auto max-md:w-full max-md:max-w-[min(100%,calc(26rem*var(--ar)))]"
      )}
      style={{ flexGrow: aspect, "--ar": post.slides > 1 ? slideAspect : aspect } as CSSProperties}
    >
      <div className="flex flex-col gap-2 md:flex-row">
        {Array.from({ length: post.slides }, (_, i) => (
          <Slide key={i} post={post} f={f} i={i} mono={mono} showSafe={showSafe} />
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2 px-1 pb-1">
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={`${brand.name} · ${post.title}`}>
              {brand.name} · {post.title}
            </p>
            <p className="truncate text-xs text-muted-foreground tabular-nums">
              {f.platform} {f.name} · {f.width} × {f.height}
              {post.slides > 1 ? ` · ${post.slides} slides` : ""}
            </p>
          </div>
          <DownloadPng post={post} f={f} />
        </div>
        <div className="rounded-lg bg-muted/60 px-3 py-2" title={post.caption}>
          <p className="line-clamp-3 text-xs whitespace-pre-line text-muted-foreground">{post.caption}</p>
        </div>
        <CopyCaption post={post} api={api} />
      </div>
    </li>
  )
}

export function ExamplesSection({ monoClassName }: { monoClassName: string }) {
  const [showSafe, setShowSafe] = useState(false)
  const switchId = useId()
  const api = useCopy()
  return (
    <GuideSection
      id="examples"
      title="Example posts"
      description="Finished posts for each brand: the product up front, a headline, one line. Copy the caption, or start from the PNG."
      actions={
        <div className="flex items-center gap-2">
          <Switch id={switchId} checked={showSafe} onCheckedChange={setShowSafe} />
          <Label htmlFor={switchId} className="text-xs whitespace-nowrap">
            Safe area
          </Label>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {ROWS.map((row, i) => (
          <ul key={i} className="flex flex-col gap-3 md:flex-row">
            {row.map((post) => (
              <PostCard key={post.id} post={post} mono={monoClassName} showSafe={showSafe} api={api} />
            ))}
          </ul>
        ))}
      </div>
    </GuideSection>
  )
}
