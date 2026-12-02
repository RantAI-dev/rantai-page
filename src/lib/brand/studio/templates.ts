/**
 * Brand Studio's templates: which brands and sizes each one suits, how many
 * headline lines it allows, and the honest default copy it starts from.
 *
 * Every default line is copied from the product's own site, named in
 * `source` (the same rule as `examples.ts`): no customers, numbers, prices
 * or dates. Captions are the brand guide's example captions
 * (`brand` messages, examples.<id>.caption), in English and Indonesian.
 *
 * Plain data and pure functions; the posts themselves are drawn by
 * `components/admin/studio/post.tsx`.
 */

import { z } from "zod"

import { BRANDS, getBrand, type BrandId } from "../tokens"
import { NO_BRAND, PRODUCT_BRANDS, STUDIO_BRANDS, isProductBrand, patternInfo, patternsOf, type StudioBrand } from "./brands"
import { BLOG_COVER_ID, SOCIAL_FORMAT_IDS, getStudioFormat, isStudioFormat } from "./formats"
import { FRAMES, aspectsFor, cropSchema, type ImageCrop, type ImageFrame } from "./image"

/** The company and its products, in the guide's order (No brand not included). */
export const BRAND_ORDER: readonly BrandId[] = PRODUCT_BRANDS

/** Templates that make sense without a product: words on a calm background. */
const ANY_BRAND: readonly StudioBrand[] = STUDIO_BRANDS

export const TEMPLATE_IDS = ["product", "terminal", "carousel", "announce", "statement", "cover", "coverProduct", "coverMark"] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]

export const BACKGROUNDS = ["light", "pale", "grey", "accent", "dark"] as const
export type Background = (typeof BACKGROUNDS)[number]

export type VisualKind = "mock" | "upload" | "none"
export type LogoPosition = "auto" | "top" | "bottom"

export interface Slide {
  kicker: string
  headline: string
  sub: string
}

export interface DesignSlots {
  eyebrow: string
  headline: string
  sub: string
  url: string
  commands: string
  note: string
}

/** What the database keeps in `slots`: the words, and a carousel's slides. */
export interface StoredSlots extends DesignSlots {
  slides: Slide[] | null
}

export interface DesignStyle {
  bg: Background
  /**
   * No brand only: the brand whose five backgrounds it borrows (its text
   * greys come along). Null: the neutral greys. A product brand always
   * draws in its own colours, so it is always null there.
   */
  palette: BrandId | null
  /** A pattern of the design's brand (No brand: any pattern), or none. */
  pattern: string | null
  logo: LogoPosition
  /** The darker sub line: the one-click fix for low contrast. */
  subStrong: boolean
  visual: VisualKind
  /** The uploaded image (a data URL while unsaved, a Blob URL once saved). */
  image: string | null
  /** What the uploaded image is shown in: a browser window (the default), an app window, a phone, a card, or nothing. */
  frame: ImageFrame
  /** The image's crop, turns and flips; null shows it whole in the frame's shape, from the top left. */
  crop: ImageCrop | null
}

export interface Caption {
  en: string
  id: string
}

export interface Design {
  id: string
  name: string
  brand: StudioBrand
  format: string
  template: TemplateId
  slots: DesignSlots
  /** Three slides for a carousel, else null. */
  slides: Slide[] | null
  style: DesignStyle
  caption: Caption
}

export interface Template {
  id: TemplateId
  brands: readonly StudioBrand[]
  /** Formats it may take; all when absent. */
  formats?: readonly string[]
  /** The sizes it is shown in on the wall. */
  wallFormats: readonly string[]
  /** Headline lines allowed in a tall or square post. */
  maxLines: number
  /** Headline lines allowed when the text sits beside the visual. */
  splitMaxLines: number
}

export const TEMPLATES: Readonly<Record<TemplateId, Template>> = {
  product: {
    id: "product",
    brands: BRAND_ORDER,
    wallFormats: ["instagram-portrait", "linkedin-post", "instagram-story"],
    maxLines: 2,
    splitMaxLines: 3,
  },
  terminal: {
    id: "terminal",
    brands: ["claw"],
    formats: ["instagram-story", "instagram-square", "instagram-portrait", "threads-post"],
    wallFormats: ["instagram-story", "instagram-square"],
    maxLines: 2,
    splitMaxLines: 3,
  },
  carousel: {
    id: "carousel",
    brands: ["lakehouse", "rantai"],
    formats: ["linkedin-carousel", "instagram-portrait", "instagram-square"],
    wallFormats: ["linkedin-carousel"],
    maxLines: 2,
    splitMaxLines: 2,
  },
  announce: {
    id: "announce",
    brands: ANY_BRAND,
    wallFormats: ["instagram-square", "x-post"],
    maxLines: 2,
    splitMaxLines: 3,
  },
  statement: {
    id: "statement",
    brands: ANY_BRAND,
    wallFormats: ["instagram-portrait", "youtube-thumbnail"],
    maxLines: 3,
    splitMaxLines: 3,
  },
  // Blog covers: the post's title on the brand (the default), beside the
  // product, or the logo alone. A post about no product takes the title alone.
  cover: { id: "cover", brands: ANY_BRAND, formats: [BLOG_COVER_ID], wallFormats: [BLOG_COVER_ID], maxLines: 3, splitMaxLines: 3 },
  coverProduct: { id: "coverProduct", brands: BRAND_ORDER, formats: [BLOG_COVER_ID], wallFormats: [BLOG_COVER_ID], maxLines: 3, splitMaxLines: 3 },
  coverMark: { id: "coverMark", brands: BRAND_ORDER, formats: [BLOG_COVER_ID], wallFormats: [BLOG_COVER_ID], maxLines: 3, splitMaxLines: 3 },
}

/** The blog cover templates, in the order the cover menu lists them. */
export const COVER_TEMPLATES = ["cover", "coverProduct", "coverMark"] as const satisfies readonly TemplateId[]
export const isCoverTemplate = (t: TemplateId) => (COVER_TEMPLATES as readonly TemplateId[]).includes(t)

/** Templates with a product visual to choose. */
export const hasVisual = (t: TemplateId) => t === "product" || t === "coverProduct"

export const templatesFor = (brand: StudioBrand): TemplateId[] =>
  TEMPLATE_IDS.filter((t) => TEMPLATES[t].brands.includes(brand))

/** The templates a new design of this size and brand can start from (New design's second step). */
export const templatesForSize = (format: string, brand: StudioBrand): TemplateId[] =>
  TEMPLATE_IDS.filter((t) => TEMPLATES[t].brands.includes(brand) && formatsFor(t).includes(format))

/** Formats a template may take, in the guide's order: the social sizes,
 * unless it lists its own (a cover takes only the cover size). */
export function formatsFor(template: TemplateId): string[] {
  const allowed = TEMPLATES[template].formats
  return [...SOCIAL_FORMAT_IDS, BLOG_COVER_ID].filter((id) => (allowed ? allowed.includes(id) : id !== BLOG_COVER_ID))
}

/** The sizes "All sizes" exports: every allowed one except the carousel
 * size for single posts (it is the same pixels as Instagram 4:5). A cover
 * has one size. */
export function exportFormats(design: Pick<Design, "template">): string[] {
  const all = formatsFor(design.template)
  return TEMPLATES[design.template].formats ? all : all.filter((id) => id !== "linkedin-carousel")
}

const CLAW_COMMANDS =
  "curl -fsSL https://raw.githubusercontent.com/RantAI-dev/RantAIClaw/main/scripts/bootstrap.sh | bash\nrantaiclaw chat\nrantaiclaw daemon"

interface TemplateDefault {
  bg: Background
  pattern: string | null
  slots: Partial<DesignSlots>
  slides?: Slide[]
  /** Where the words come from. */
  source: string
  /** The guide example whose caption it starts with. */
  caption: string
}

/** The caption a No-brand design starts with (Studio's own, in `studio` messages). */
export const NO_BRAND_CAPTION = "studio-none"

/** No brand's sample words: neutral, no product, no claim. The post's own
 * title replaces them on a blog cover. */
const NO_BRAND_SOURCE = "Studio neutral sample (no product)"

const BASE_DEFAULTS: Readonly<Record<Exclude<TemplateId, "cover" | "coverProduct" | "coverMark">, Partial<Record<StudioBrand, TemplateDefault>>>> = {
  product: {
    rantai: {
      bg: "dark",
      pattern: "rantai-chain",
      slots: { headline: "AI systems for real-world operations.", sub: "Agents, data platforms, and engineers for enterprise and government." },
      source: "rantai.dev hero",
      caption: "rantai-family",
    },
    agents: {
      bg: "light",
      pattern: "agents-hours",
      slots: { headline: "Nothing risky happens until you say yes.", sub: "Open-source AI employees for support, ops and engineering teams." },
      source: "agents.rantai.dev hero",
      caption: "agents-approval",
    },
    claw: {
      bg: "accent",
      pattern: "claw-paper",
      slots: { headline: "Your agent doesn’t clock out.", sub: "One small Rust binary on your laptop or server." },
      source: "claw.rantai.dev footer and hero",
      caption: "claw-always-on",
    },
    lakehouse: {
      bg: "accent",
      pattern: "lakehouse-depth",
      slots: { eyebrow: "Bronze · raw", headline: "As it came.", sub: "Kept as sent, in open Apache Iceberg tables." },
      source: "lakehouse.rantai.dev three depths section",
      caption: "lakehouse-depths",
    },
    llmops: {
      bg: "accent",
      pattern: "llmops-plot",
      slots: { headline: "Your data in. Your model out.", sub: "Fine-tune, evaluate and serve open models on your own GPU server." },
      source: "llmops.rantai.dev hero",
      caption: "llmops-run",
    },
  },
  terminal: {
    claw: {
      bg: "light",
      pattern: "claw-paper",
      slots: {
        headline: "Running in three commands.",
        sub: "One small Rust binary on your laptop or server.",
        commands: CLAW_COMMANDS,
        note: "Linux · macOS · Windows",
      },
      source: "claw.rantai.dev install section and hero",
      caption: "claw-install",
    },
  },
  carousel: {
    lakehouse: {
      bg: "accent",
      pattern: "lakehouse-depth",
      slots: { eyebrow: "Three depths" },
      slides: [
        { kicker: "Bronze · raw", headline: "As it came.", sub: "Kept as sent, in open Apache Iceberg tables." },
        { kicker: "Silver · clean", headline: "Cleaned and checked.", sub: "Pipelines fix it. Quality checks flag the rest." },
        { kicker: "Gold · ready", headline: "Ready for answers.", sub: "Refreshes itself within the lag you set." },
      ],
      source: "lakehouse.rantai.dev three depths section",
      caption: "lakehouse-depths",
    },
    rantai: {
      bg: "light",
      pattern: "rantai-chain",
      slots: { eyebrow: "How we work" },
      slides: [
        { kicker: "01", headline: "Define the use case.", sub: "Pick one workflow worth changing." },
        { kicker: "02", headline: "Build in your environment.", sub: "Our engineers work inside your infrastructure." },
        { kicker: "03", headline: "Run and improve.", sub: "Monitor, evaluate and retrain in production." },
      ],
      source: "rantai.dev process section",
      caption: "rantai-fde",
    },
  },
  announce: {
    rantai: {
      bg: "light",
      pattern: "rantai-chain-edge",
      slots: { eyebrow: "Forward Deployed Engineering", headline: "We build it with you.", sub: "Our engineers work inside your infrastructure." },
      source: "rantai.dev process section",
      caption: "rantai-fde",
    },
    agents: {
      bg: "light",
      pattern: "agents-hours-edge",
      slots: { eyebrow: "Open source · GPL-3.0", headline: "AI employees that ask before anything risky.", sub: "Runs on your own servers, even air-gapped." },
      source: "agents.rantai.dev hero and the trust section",
      caption: "agents-approval",
    },
    claw: {
      bg: "light",
      pattern: "claw-clay-edge",
      slots: { eyebrow: "Linux · macOS · Windows", headline: "Speaks to Telegram, Slack and WhatsApp.", sub: "One small Rust binary on your laptop or server." },
      source: "claw.rantai.dev hero and install section",
      caption: "claw-always-on",
    },
    lakehouse: {
      bg: "light",
      pattern: "lakehouse-depth-edge",
      slots: { eyebrow: "Open source · AGPL-3.0", headline: "Your data has a home now.", sub: "A sovereign, AI-native lakehouse from raw data to BI-ready insight." },
      source: "lakehouse.rantai.dev hero and open source section",
      caption: "lakehouse-depths",
    },
    llmops: {
      bg: "light",
      pattern: "llmops-eval-edge",
      slots: { eyebrow: "LoRA adapters", headline: "One base model. Many fine-tunes.", sub: "Adapters attach to a running vLLM or SGLang, with no redeploy." },
      source: "llmops.rantai.dev serve section and FAQ",
      caption: "llmops-adapters",
    },
    none: {
      bg: "light",
      pattern: "none-grid-edge",
      slots: { eyebrow: "New on the blog", headline: "Notes on building AI people can trust.", sub: "A short read on testing, approvals and running it day to day." },
      source: NO_BRAND_SOURCE,
      caption: NO_BRAND_CAPTION,
    },
  },
  statement: {
    rantai: { bg: "dark", pattern: "rantai-long-chain", slots: { headline: "AI systems for real-world operations." }, source: "rantai.dev hero", caption: "rantai-family" },
    agents: { bg: "accent", pattern: "agents-checks", slots: { headline: "Nothing risky happens until you say yes." }, source: "agents.rantai.dev hero", caption: "agents-approval" },
    claw: { bg: "accent", pattern: "claw-topo", slots: { headline: "Speaks to Telegram, Slack and WhatsApp." }, source: "claw.rantai.dev hero", caption: "claw-always-on" },
    lakehouse: { bg: "dark", pattern: "lakehouse-bubbles", slots: { headline: "Three depths, one lakehouse." }, source: "lakehouse.rantai.dev three depths section", caption: "lakehouse-depths" },
    llmops: { bg: "accent", pattern: "llmops-lattice", slots: { headline: "Your data in. Your model out." }, source: "llmops.rantai.dev hero", caption: "llmops-run" },
    none: { bg: "dark", pattern: "none-dots", slots: { headline: "Small, careful steps beat big launches." }, source: NO_BRAND_SOURCE, caption: NO_BRAND_CAPTION },
  },
}

/** Cover defaults: the brand's look from "Product + headline", and its sample
 * headline (tokens.ts, taken from its site) until the post's title replaces it. */
function coverDefaults(kind: "cover" | "coverProduct" | "coverMark"): Partial<Record<StudioBrand, TemplateDefault>> {
  const brands: [StudioBrand, TemplateDefault][] = BRAND_ORDER.map((b) => {
      const p = BASE_DEFAULTS.product[b]!
      const slots: Partial<DesignSlots> =
        kind === "coverMark" ? {} : { eyebrow: kind === "cover" ? "Insights" : "", headline: getBrand(b).sampleHeadline, sub: "" }
      return [b, { bg: kind === "coverMark" ? "accent" : p.bg, pattern: p.pattern, slots, source: `${b} sample headline (tokens.ts)`, caption: p.caption }]
    })
  if (kind === "cover") {
    brands.push([
      NO_BRAND,
      { bg: "pale", pattern: "none-grid-edge", slots: { eyebrow: "Insights", headline: "What makes an AI system ready for real work?", sub: "" }, source: NO_BRAND_SOURCE, caption: NO_BRAND_CAPTION },
    ])
  }
  return Object.fromEntries(brands)
}

export const TEMPLATE_DEFAULTS: Readonly<Record<TemplateId, Partial<Record<StudioBrand, TemplateDefault>>>> = {
  ...BASE_DEFAULTS,
  cover: coverDefaults("cover"),
  coverProduct: coverDefaults("coverProduct"),
  coverMark: coverDefaults("coverMark"),
}

/** The brand a blog post is about, from its tag and title: a product it
 * names, else RantAI. */
export function brandForTopic(...texts: string[]): BrandId {
  const s = texts.join(" ").toLowerCase()
  if (/\bllm ?ops\b/.test(s)) return "llmops"
  if (/\blakehouse\b/.test(s)) return "lakehouse"
  if (/\bclaw\b/.test(s)) return "claw"
  if (/\bagents?\b/.test(s)) return "agents"
  return "rantai"
}

/** A new blog cover for a post: its title as the headline, its tag above. */
export function newCover(title: string, tag: string, captions: CaptionBook): Design {
  const d = newDesign("cover", brandForTopic(tag, title), BLOG_COVER_ID, captions)
  if (title.trim()) d.slots.headline = title.trim().slice(0, 160)
  if (tag.trim()) d.slots.eyebrow = tag.trim().slice(0, 80)
  d.name = title.trim().slice(0, 120)
  return d
}

/** The guide's example captions, by example id, in both languages. */
export type CaptionBook = Readonly<Record<string, Caption>>

/** The brand's site without the scheme, as written on a post. No brand has none. */
export function siteOf(brand: StudioBrand): string {
  if (!isProductBrand(brand)) return ""
  const b = BRANDS.find((x) => x.id === brand)
  return (b?.site ?? "rantai.dev").replace(/^https?:\/\//, "").replace(/\/$/, "")
}

/** How a template reads in a file name. */
const TEMPLATE_FILE: Readonly<Record<TemplateId, string>> = {
  product: "product-headline",
  terminal: "terminal",
  carousel: "carousel",
  announce: "announcement",
  statement: "pattern-headline",
  cover: "cover-headline",
  coverProduct: "cover-product",
  coverMark: "cover-logo",
}

/** A design's export name without size: brand + template ("agents-announcement"; No brand: "post-…"). */
export const fileBase = (d: Pick<Design, "brand" | "template">) => `${isProductBrand(d.brand) ? d.brand : "post"}-${TEMPLATE_FILE[d.template]}`

/** One exported file: "rantai-product-headline-1080x1350.png", a carousel slide "-2" after the size. */
export const fileName = (d: Pick<Design, "brand" | "template">, width: number, height: number, slide?: number, ext = "png") =>
  `${fileBase(d)}-${width}x${height}${slide === undefined ? "" : `-${slide + 1}`}.${ext}`

let seq = 0
export const newDesignId = () => `new-${Date.now().toString(36)}${(seq++).toString(36)}`

/** A fresh design from a template's defaults. A brand or format the
 * template does not take falls back to its first. */
export function newDesign(
  template: TemplateId,
  brand: StudioBrand,
  format: string,
  captions: CaptionBook
): Design {
  const tpl = TEMPLATES[template]
  const b = tpl.brands.includes(brand) ? brand : tpl.brands[0]
  const allowed = formatsFor(template)
  const f = allowed.includes(format) ? format : allowed[0]
  const def = TEMPLATE_DEFAULTS[template][b]!
  return {
    id: newDesignId(),
    name: "",
    brand: b,
    format: f,
    template,
    slots: { eyebrow: "", headline: "", sub: "", url: siteOf(b), commands: "", note: "", ...def.slots },
    slides: def.slides ? def.slides.map((s) => ({ ...s })) : null,
    style: {
      bg: def.bg,
      pattern: def.pattern,
      palette: null,
      logo: "auto",
      subStrong: false,
      visual: hasVisual(template) ? "mock" : "none",
      image: null,
      frame: "browser",
      crop: null,
    },
    caption: { ...(captions[def.caption] ?? { en: "", id: "" }) },
  }
}

/** The same design in another brand: the brand's defaults, keeping the id,
 * name, size, logo place and an uploaded image. A template the brand lacks
 * becomes "Product + headline" (a product) or "Announcement" (No brand); a
 * cover becomes "Cover: headline". */
export function rebrand(design: Design, brand: StudioBrand, captions: CaptionBook): Design {
  const fallback: TemplateId = isCoverTemplate(design.template) ? "cover" : isProductBrand(brand) ? "product" : "announce"
  const template = TEMPLATES[design.template].brands.includes(brand) ? design.template : fallback
  const fresh = newDesign(template, brand, design.format, captions)
  fresh.id = design.id
  fresh.name = design.name
  fresh.style.logo = design.style.logo
  if (hasVisual(template) && design.style.visual === "upload") {
    fresh.style.visual = "upload"
    fresh.style.image = design.style.image
    fresh.style.frame = design.style.frame
    fresh.style.crop = design.style.crop
  }
  return fresh
}

/** The same design in another template of the same size (the cover
 * templates): words and look stay, the visual follows the template. */
export function withTemplate(design: Design, template: TemplateId): Design {
  const visual = hasVisual(template) ? (design.style.visual === "none" ? "mock" : design.style.visual) : "none"
  return { ...design, template, style: { ...design.style, visual } }
}

export { patternsOf, patternInfo }

/* ------------------------------------------------------------------ */
/* Validation: what the API will accept once designs are saved (P2).   */
/* ------------------------------------------------------------------ */

const text = (max: number) => z.string().max(max)

/** An uploaded image: on a https host (Vercel Blob) or this site. Never a
 * data URL: images are uploaded before a design is saved. */
export function isImageUrl(value: string): boolean {
  if (value.length > 2048) return false
  if (value.startsWith("/") && !value.startsWith("//")) return true
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

/** The version of every template's slots; bump one when its slots change and
 * teach `fromStored` to read the old shape. */
export const TEMPLATE_VERSION = 1

export const designSchema = z
  .object({
    name: text(120),
    brand: z.enum(STUDIO_BRANDS as [StudioBrand, ...StudioBrand[]]),
    format: z.string().refine(isStudioFormat, "Unknown format"),
    template: z.enum(TEMPLATE_IDS),
    slots: z.object({
      eyebrow: text(80),
      headline: text(160),
      sub: text(240),
      url: text(120),
      commands: text(600),
      note: text(80),
    }),
    slides: z
      .array(z.object({ kicker: text(40), headline: text(120), sub: text(200) }))
      .length(3)
      .nullable(),
    style: z.object({
      bg: z.enum(BACKGROUNDS),
      // Rows saved before No brand could borrow colours have no palette.
      palette: z.enum(PRODUCT_BRANDS as [BrandId, ...BrandId[]]).nullable().default(null),
      pattern: z.string().nullable(),
      logo: z.enum(["auto", "top", "bottom"]),
      subStrong: z.boolean(),
      visual: z.enum(["mock", "upload", "none"]),
      image: z.string().refine(isImageUrl, "Image must be an uploaded file").nullable(),
      // Designs saved before frames and crops: a browser window, the whole image.
      frame: z.enum(FRAMES).default("browser"),
      crop: cropSchema.nullable().default(null),
    }),
    caption: z.object({ en: text(2200), id: text(2200) }),
  })
  .superRefine((d, ctx) => {
    const tpl = TEMPLATES[d.template]
    if (!tpl.brands.includes(d.brand)) ctx.addIssue({ code: "custom", message: "Template not available for this brand", path: ["brand"] })
    if (!formatsFor(d.template).includes(d.format)) ctx.addIssue({ code: "custom", message: "Format not available for this template", path: ["format"] })
    // A product keeps to its own colours and patterns; No brand may use any.
    if (d.style.palette && isProductBrand(d.brand)) {
      ctx.addIssue({ code: "custom", message: "Only No brand borrows another brand's colours", path: ["style", "palette"] })
    }
    if (d.style.pattern && !patternsOf(d.brand).some((p) => p.id === d.style.pattern)) {
      ctx.addIssue({ code: "custom", message: "Pattern belongs to another brand", path: ["style", "pattern"] })
    }
    if (d.style.crop && !aspectsFor(d.style.frame).includes(d.style.crop.aspect)) {
      ctx.addIssue({ code: "custom", message: "This frame keeps its own shape", path: ["style", "crop", "aspect"] })
    }
    if ((d.template === "carousel") !== (d.slides !== null)) {
      ctx.addIssue({ code: "custom", message: "Only a carousel has slides", path: ["slides"] })
    }
  })

export type DesignInput = z.infer<typeof designSchema>

/** A design as the database row stores it. */
export function toStored(d: DesignInput) {
  return {
    name: d.name,
    brand: d.brand,
    format: d.format,
    templateId: d.template,
    templateVersion: TEMPLATE_VERSION,
    slots: { ...d.slots, slides: d.slides } satisfies StoredSlots,
    style: d.style,
    caption: d.caption,
  }
}

const EMPTY_SLOTS: DesignSlots = { eyebrow: "", headline: "", sub: "", url: "", commands: "", note: "" }

/** A stored row back as a design the editor opens. */
export function fromStored(row: {
  id: string
  name: string
  brand: string
  format: string
  templateId: string
  slots: StoredSlots
  style: DesignStyle
  caption: Caption
}): Design {
  const { slides, ...slots } = row.slots
  return {
    id: row.id,
    name: row.name,
    brand: row.brand as StudioBrand,
    format: row.format,
    template: row.templateId as TemplateId,
    // Slots a template added later are empty in older rows.
    slots: { ...EMPTY_SLOTS, ...(slots as Partial<DesignSlots>) },
    slides: slides ?? null,
    style: {
      ...row.style,
      // Fields added later read as their defaults in older rows.
      palette: (row.style as Partial<DesignStyle>).palette ?? null,
      frame: (row.style as Partial<DesignStyle>).frame ?? "browser",
      crop: (row.style as Partial<DesignStyle>).crop ?? null,
    },
    caption: row.caption,
  }
}

export { getStudioFormat }
