"use client"

import { useState, useMemo } from "react"
import {
  Copy,
  Check,
  Scissors,
  FileImage,
  Code2,
  ChevronDown,
  Info,
  Image,
  Sparkles,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
  ItemDescription,
} from "@/components/ui/item"
import { ClaudeIcon, OpenAIIcon, GoogleIcon } from "@/components/shared/icons"
import { Separator } from "@/components/ui/separator"

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CopyToPromptProps {
  initialSubject?: SubjectMode
}

type SubjectMode = "asset" | "decoration"
type FormatMode = "png" | "svg"

// ── Prompt builders ───────────────────────────────────────────────────────────

function buildPrompt(
  subject: SubjectMode,
  format: FormatMode,
  description: string
): string {
  if (subject === "asset") {
    const desc = description.trim() || "Random Object"
    if (format === "png") {
      return [
        `Create ${desc} as a square (1:1) PNG image.`,
        `White (#FFFFFF), stroke-width 3px, rounded caps and joins, no fill — outline style only.`,
        `Fill 85–90% of the canvas, minimal padding (max 5–8% per side).`,
        `Background: transparent (preferred). Fallback: pure black (#000000).`,
        `No backgrounds, gradients, or drop shadows. Single isolated asset, centered.`,
      ].join(" ")
    }
    return [
      `Generate a clean SVG of ${desc}.`,
      `- viewBox="0 0 100 100", square canvas`,
      `- Transparent background (no <rect> fill)`,
      `- stroke="#FFFFFF", stroke-width="3", stroke-linecap="round", stroke-linejoin="round"`,
      `- fill="none" (outline only)`,
      `- Fill 80–90% of the viewBox, minimal padding`,
      `Output only raw SVG code. No explanation, no markdown code block.`,
    ].join("\n")
  }

  const desc = description.trim() || "an abstract geometric pattern"
  if (format === "png") {
    return [
      `Create ${desc} as a subtle background decoration pattern, 16:9 landscape PNG image (1920×1080).`,
      `Thin white (#FFFFFF) outlines, stroke-width 2–3px, rounded caps and joins, no fill — outline style only.`,
      `Low opacity / faint look: lines at roughly 10–18% opacity so it reads as a soft background texture, not a foreground subject.`,
      `Full-bleed: extend the pattern edge-to-edge with NO padding (it can bleed off all four edges).`,
      `Background: transparent (preferred). Fallback: pure black (#000000).`,
      `Abstract, geometric, repeating or symmetrical, evenly distributed across the whole canvas. No text, no icons, no central focal object — decoration only.`,
    ].join(" ")
  }
  return [
    `Generate a subtle background decoration SVG pattern of ${desc}.`,
    `- viewBox="0 0 160 90", 16:9 landscape canvas (matches a 1920×1080 thumbnail)`,
    `- Transparent background (no <rect> fill)`,
    `- stroke="#FFFFFF", stroke-width="2.5", stroke-linecap="round", stroke-linejoin="round"`,
    `- fill="none" (outline only)`,
    `- Faint look: set stroke-opacity between 0.10 and 0.18 so it reads as a soft background texture`,
    `- Abstract geometric, repeating or symmetrical, evenly distributed. No text, no icons, no central focal object.`,
    `- Full-bleed: extend edge-to-edge with no padding (shapes may bleed off the viewBox)`,
    `Output only raw SVG code. No explanation, no markdown code block.`,
  ].join("\n")
}

// ── AI providers ──────────────────────────────────────────────────────────────

const AI_PROVIDERS = [
  {
    key: "chatgpt",
    labelKey: "providers.chatgpt.label",
    descriptionKey: "providers.chatgpt.description",
    url: "https://chatgpt.com/",
    promptParam: "prompt",
    icon: <OpenAIIcon size={18} />,
  },
  {
    key: "claude",
    labelKey: "providers.claude.label",
    descriptionKey: "providers.claude.description",
    url: "https://claude.ai/new",
    promptParam: "q",
    icon: <ClaudeIcon size={18} />,
  },
  {
    key: "gemini",
    labelKey: "providers.gemini.label",
    descriptionKey: "providers.gemini.description",
    url: "https://gemini.google.com/app",
    promptParam: null,
    icon: <GoogleIcon size={18} />,
  },
] as const

// ── PromptActions: ButtonGroup + Item dropdown ────────────────────────────────

function PromptActions({ getPrompt }: { getPrompt: () => string }) {
  const t = useTranslations("admin.thumbnail.prompt")
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(getPrompt())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleOpenAI(provider: (typeof AI_PROVIDERS)[number]) {
    const text = getPrompt()
    // Copy to clipboard as a fallback (needed for providers without prefill).
    await navigator.clipboard.writeText(text)
    const url = provider.promptParam
      ? `${provider.url}?${provider.promptParam}=${encodeURIComponent(text)}`
      : provider.url
    window.open(url, "_blank", "noopener,noreferrer")
  }

  return (
    <ButtonGroup className="w-full">
      <Button size="lg" className="flex-1" onClick={handleCopy}>
        {copied ? <Check /> : <Copy />}
        {copied ? t("copied") : t("copy")}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="lg" aria-label={t("openIn")}>
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            {AI_PROVIDERS.map((ai) => (
              <DropdownMenuItem
                key={ai.key}
                onClick={() => handleOpenAI(ai)}
              >
                <Item size="xs" className="w-full">
                  <ItemMedia>{ai.icon}</ItemMedia>
                  <ItemContent className="gap-0">
                    <ItemTitle>{t(ai.labelKey)}</ItemTitle>
                    <ItemDescription className="leading-none">
                      {t(ai.descriptionKey)}
                    </ItemDescription>
                  </ItemContent>
                </Item>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function CopyToPrompt({ initialSubject = "asset" }: CopyToPromptProps) {
  const t = useTranslations("admin.thumbnail.prompt")
  const [subject, setSubject] = useState<SubjectMode>(initialSubject)
  const [description, setDescription] = useState("")
  const [format, setFormat] = useState<FormatMode>("png")

  const prompt = useMemo(
    () => buildPrompt(subject, format, description),
    [subject, format, description]
  )

  const placeholder =
    subject === "asset"
      ? t("assetPlaceholder")
      : t("decorationPlaceholder")

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">{t("title")}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {/* Subject: Asset / Decoration */}
      <div className="space-y-1.5">
        <Label>{t("subject")}</Label>
        <Tabs
          value={subject}
          onValueChange={(v) => setSubject(v as SubjectMode)}
        >
          <TabsList className="w-full">
            <TabsTrigger value="asset" className="flex-1 gap-1.5">
              <Image className="h-3.5 w-3.5" />
              {t("asset")}
            </TabsTrigger>
            <TabsTrigger value="decoration" className="flex-1 gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t("decoration")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="desc">{t("description")}</Label>
        <Textarea
          id="desc"
          placeholder={placeholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="resize-none"
        />
      </div>

      {/* Format: PNG / SVG */}
      <div className="space-y-1.5">
        <Label>{t("format")}</Label>
        <Tabs value={format} onValueChange={(v) => setFormat(v as FormatMode)}>
          <TabsList className="w-full">
            <TabsTrigger value="png" className="flex-1 gap-1.5">
              <FileImage className="h-3.5 w-3.5" />
              PNG
            </TabsTrigger>
            <TabsTrigger value="svg" className="flex-1 gap-1.5">
              <Code2 className="h-3.5 w-3.5" />
              SVG
            </TabsTrigger>
          </TabsList>

          <TabsContent value="png">
            <Alert>
              <Scissors />
              <AlertDescription>
                {t.rich("pngHint", {
                  link: (chunks) => (
                    <a
                      href="https://remove.bg"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline underline-offset-2"
                    >
                      {chunks}
                    </a>
                  ),
                })}
              </AlertDescription>
            </Alert>
          </TabsContent>

          <TabsContent value="svg">
            <Alert>
              <Info />
              <AlertDescription>
                {t("svgHint")}
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>
      </div>

      <Separator />

      {/* Actions */}
      <div className="space-y-1.5">
        <PromptActions getPrompt={() => prompt} />
      </div>
    </div>
  )
}

// ── Dialog wrapper ────────────────────────────────────────────────────────────

export interface CopyToPromptDialogProps {
  initialSubject: SubjectMode
  /** Controlled open state. Omit for the uncontrolled built-in trigger. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Hide the built-in trigger button when opening from an external control. */
  showTrigger?: boolean
}

export function CopyToPromptDialog({
  initialSubject,
  open,
  onOpenChange,
  showTrigger = true,
}: CopyToPromptDialogProps) {
  const t = useTranslations("admin.thumbnail.prompt")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {showTrigger && (
        <DialogTrigger asChild>
          <Button className="w-full" variant={"outline"}>
            <Sparkles />
            {t("title")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="sr-only">{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("subtitle")}</DialogDescription>
        </DialogHeader>
        <CopyToPrompt initialSubject={initialSubject} />
      </DialogContent>
    </Dialog>
  )
}

// ── Popover wrapper ───────────────────────────────────────────────────────────

export function CopyToPromptPopover({
  initialSubject,
}: CopyToPromptDialogProps) {
  const t = useTranslations("admin.thumbnail.prompt")

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full">
          <Sparkles />
          {t("title")}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[500px]"
        align="start"
        side="right"
        sideOffset={24}
      >
        <CopyToPrompt initialSubject={initialSubject} />
      </PopoverContent>
    </Popover>
  )
}
