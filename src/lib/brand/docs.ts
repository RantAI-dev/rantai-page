/**
 * The brand guide as Markdown, for AI tools and for "Copy page": one
 * document per page, an llms.txt index, the full bundle and a SKILL.md.
 * Built on the fly from tokens.ts, patterns.ts, examples.ts and the `brand`
 * messages, so it always says what the pages say.
 */

import { BANNED_COPY, EXAMPLE_POSTS, examplePostFiles } from "./examples"
import { PATTERNS, PATTERN_SIZE, patternFiles } from "./patterns"
import { examplesFor, patternsFor, videosFor, withGuideBrand } from "./selection"
import { BRAND_VIDEOS, megabytes, videoRatio } from "./videos"
import {
  BRAND_AI_FILES,
  BRAND_PAGE_IDS,
  brandPageMarkdownPath,
  brandPagePath,
  type BrandPageId,
  type BrandT,
} from "./pages"
import {
  BRANDS,
  BUTTON,
  CORE_COLORS,
  LOGO_RULES,
  MONO_COLORS,
  POST_TYPE,
  RADIUS,
  SOCIAL_FORMATS,
  STATUS,
  TYPOGRAPHY,
  brandColorVars,
  contrastRatio,
  getBrand,
  getFormat,
  hexToRgb,
  type BrandId,
  socialSizes,
  type Hex,
} from "./tokens"

const rgb = (hex: Hex) => `rgb(${hexToRgb(hex).join(", ")})`
const cell = (s: string | number) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ")

function table(head: string[], rows: (string | number)[][]) {
  return [
    `| ${head.map(cell).join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ].join("\n")
}

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n")
/** An absolute link: site paths get the origin, full URLs stay as they are. */
const link = (base: string, path: string) => (/^https?:\/\//.test(path) ? path : `${base}${encodeURI(path)}`)

/** One brand, or every brand when `brand` is undefined. */
type Scope = { brand?: BrandId }
type Section = (t: BrandT, base: string, scope: Scope) => string

const brandsIn = ({ brand }: Scope) => (brand ? BRANDS.filter((b) => b.id === brand) : [...BRANDS])
const patternsIn = ({ brand }: Scope) => (brand ? patternsFor(brand) : [...PATTERNS])
const examplesIn = ({ brand }: Scope) => (brand ? examplesFor(brand) : [...EXAMPLE_POSTS])
const videosIn = ({ brand }: Scope) => (brand ? videosFor(brand) : [...BRAND_VIDEOS])
const mdPath = (p: BrandPageId, { brand }: Scope) => withGuideBrand(brandPageMarkdownPath(p), brand)

function header(id: BrandPageId, t: BrandT, base: string, scope: Scope) {
  const brand = scope.brand ? getBrand(scope.brand) : null
  return [
    `# ${t(`pages.${id}.title`)}${brand ? ` · ${brand.name}` : ""}`,
    `> ${t(`pages.${id}.description`)}`,
    `Page: ${link(base, withGuideBrand(brandPagePath(id), scope.brand))}`,
  ].join("\n\n")
}

const overview: Section = (t, base, scope) =>
  [
    t("overview.intro"),
    `## ${t("overview.h.pages")}`,
    list(
      BRAND_PAGE_IDS.filter((p) => p !== "overview").map(
        (p) => `[${t(`pages.${p}.title`)}](${link(base, mdPath(p, scope))}): ${t(`overview.cards.${p}`)}`
      )
    ),
    `## ${t("overview.h.ai")}`,
    list([
      `[llms.txt](${link(base, BRAND_AI_FILES.llms)}): ${t("ai.llms")}`,
      `[llms-full.txt](${link(base, BRAND_AI_FILES.llmsFull)}): ${t("ai.llmsFull")}`,
      `[tokens.json](${link(base, BRAND_AI_FILES.tokens)}): ${t("ai.tokens")}`,
      `[SKILL.md](${link(base, BRAND_AI_FILES.skill)}): ${t("ai.skill")}`,
    ]),
    `## ${t("overview.h.brands")}`,
    table(
      ["Brand", "Accent", "Site"],
      brandsIn(scope).map((b) => [b.name, b.accent, b.site])
    ),
  ].join("\n\n")

const logos: Section = (t, base, scope) =>
  [
    `## ${t("common.h.usage")}`,
    list([
      `${t("logos.where.light.title")}: ${t("logos.where.light.line")}`,
      `${t("logos.where.colour.title")}: ${t("logos.where.colour.line")}`,
      `${t("logos.where.mono.title")}: ${t("logos.where.mono.line")}`,
    ]),
    `## ${t("logos.h.files")}`,
    table(
      ["Brand", "Logo", "Tile", "Mono white", "Mono black"],
      brandsIn(scope).map((b) => {
        const files = (paths: string[]) => paths.map((p) => `[${p.split("/").pop()}](${link(base, p)})`).join(", ")
        const mono = (c: "white" | "black") =>
          files([...(b.downloads.mono[c].svg ? [b.downloads.mono[c].svg!] : []), ...Object.values(b.downloads.mono[c].png)])
        return [
          b.name,
          files([...(b.logo.format === "svg" ? [b.logo.src] : []), ...Object.values(b.downloads.png)]),
          files([...(b.downloads.tileSvg ? [b.downloads.tileSvg] : []), ...Object.values(b.downloads.tilePng)]),
          mono("white"),
          mono("black"),
        ]
      })
    ),
    `## ${t("logos.h.spec")}`,
    table(
      [t("common.table.rule"), t("common.table.value")],
      [
        [t("logos.spec.clearSpace"), t("logos.spec.clearSpaceValue", { share: "¼" })],
        [t("logos.spec.minLogo"), `${LOGO_RULES.minHeightPx} px`],
        [t("logos.spec.minTile"), `${LOGO_RULES.minTilePx} px`],
        [t("logos.spec.tileRadius"), `${LOGO_RULES.tile.radius * 100}%`],
        [t("logos.spec.tileContent"), `${LOGO_RULES.tile.content * 100}%`],
        [t("logos.spec.mono"), `${MONO_COLORS.white}, ${MONO_COLORS.black}`],
      ]
    ),
    `## ${t("common.h.dosDonts")}`,
    list([
      `${t("common.do")}: ${t("logos.where.colour.line")}`,
      `${t("common.do")}: ${t("logos.mono.rule")}`,
      `${t("common.do")}: ${t("logos.mono.uiTitle")}. ${t("logos.mono.uiLine")}`,
      ...["tinted", "stretched", "recoloured", "effects", "noTile", "notSquare"].map(
        (k) => `${t("common.dont")}: ${t(`logos.donts.${k}`)}. ${t(`logos.donts.why.${k}`)}`
      ),
    ]),
  ].join("\n\n")

const colors: Section = (t, _base, scope) =>
  [
    `## ${t("common.h.usage")}`,
    list(
      (["accent", "navy", "greys", "status"] as const).map(
        (k) => `${t(`colors.roles.${k}.title`)}: ${t(`colors.roles.${k}.line`)}`
      )
    ),
    `## ${t("colors.h.core")}`,
    table(
      ["Name", "HEX", "RGB", "CSS variable", t("colors.values.use")],
      [
        ["Navy", CORE_COLORS.navy, rgb(CORE_COLORS.navy), "--core-navy", t("colors.core.navy")],
        ["Sky", CORE_COLORS.sky, rgb(CORE_COLORS.sky), "--core-sky", t("colors.core.sky")],
        ["White", CORE_COLORS.white, rgb(CORE_COLORS.white), "--core-white", t("colors.core.white")],
      ]
    ),
    `${t("colors.core.buttons")}: ${BUTTON.primaryBackground} / ${BUTTON.primaryText}, ${BUTTON.shape}.`,
    `## ${t("colors.h.palettes")}`,
    ...brandsIn(scope).map((b) =>
      [
        `### ${b.name}`,
        t(`brands.${b.id}.character`),
        table(
          ["Role", "HEX", "RGB", "CSS variable", t("colors.values.contrast")],
          brandColorVars(b).map(([name, hex]) => {
            const role = name.replace(`--${b.id}-`, "")
            const on = role === "accent" ? "#FFFFFF" : role === "pale" ? b.ink : null
            return [
              role,
              hex,
              rgb(hex),
              name,
              on ? `${on === "#FFFFFF" ? "white" : "ink"} ${contrastRatio(on as Hex, hex).toFixed(1)}:1` : "",
            ]
          })
        ),
      ].join("\n\n")
    ),
    `## ${t("colors.h.status")}`,
    table(
      ["Status", "Text", "Background", t("colors.values.contrast")],
      Object.entries(STATUS).map(([id, s]) => [
        t(`shape.status.${id}`),
        s.text,
        s.background,
        `${contrastRatio(s.text, s.background).toFixed(1)}:1`,
      ])
    ),
    `## ${t("common.h.dosDonts")}`,
    list([
      `${t("common.do")}: ${t("colors.contrast.good1")}, ${t("colors.contrast.good2")}. ${t("colors.contrast.description")}`,
      `${t("common.dont")}: ${t("colors.contrast.bad1")}.`,
      `${t("common.dont")}: ${t("colors.contrast.bad2")}.`,
    ]),
  ].join("\n\n")

const typography: Section = (t) =>
  [
    `## ${t("common.h.usage")}`,
    list([
      `${TYPOGRAPHY.family.sans}: ${t("pages.typography.description")}`,
      t("type.font.step1"),
      t("type.font.step2"),
      t("type.font.step3"),
      t("type.font.fallback", {
        sans: TYPOGRAPHY.family.sansFallback,
        mono: TYPOGRAPHY.family.monoFallback,
        lakehouse: getBrand("lakehouse").name,
      }),
      `${TYPOGRAPHY.licence.name}: ${TYPOGRAPHY.licence.googleFonts}`,
    ]),
    `## ${t("type.h.scale")}`,
    table(
      [t("type.table.style"), t("type.table.size"), t("type.table.weight"), t("type.table.line"), t("type.table.tracking"), t("type.table.use")],
      TYPOGRAPHY.scale.map((s) => [
        s.name,
        `${s.size} px`,
        s.weight,
        s.lineHeight,
        `${s.letterSpacing} em`,
        t(`type.scale.uses.${s.name}`),
      ])
    ),
    `## ${t("type.h.posts")}`,
    t("type.posts.description"),
    table(
      [t("type.table.format"), t("type.posts.headline"), t("type.posts.body"), t("type.posts.small")],
      socialSizes().map((size) => {
        const ty = POST_TYPE[`${size.width}x${size.height}`]
        return [
          `${size.width} × ${size.height} (${size.formats.map((f) => `${f.platform} ${f.name}`).join(", ")})`,
          `${ty.headline} px`,
          `${ty.body} px`,
          `${ty.small} px`,
        ]
      })
    ),
    `## ${t("common.h.dosDonts")}`,
    list(
      (["weights", "lines", "mono"] as const).flatMap((k) => [
        `${t("common.do")}: ${t(`type.rules.${k}.good`)}`,
        `${t("common.dont")}: ${t(`type.rules.${k}.bad`)}`,
      ])
    ),
  ].join("\n\n")

const patterns: Section = (t, base, scope) =>
  [
    `## ${t("common.h.usage")}`,
    list((["step1", "step2", "step3"] as const).map((k) => `${t(`patterns.how.${k}.title`)}: ${t(`patterns.how.${k}.line`)}`)),
    `## ${t("patterns.h.list")}`,
    table(
      [t("patterns.table.pattern"), "Brand", t("patterns.table.kind"), t("patterns.table.variant"), t("patterns.table.background"), t("patterns.table.ink"), t("patterns.table.opacity"), t("patterns.table.files")],
      patternsIn(scope).flatMap((p) =>
        p.variants.map((v) => {
          const files = patternFiles(p, v.id)
          return [
            `${t(`patterns.rows.names.${p.id}`)}: ${t(`patterns.rows.stories.${p.id}`)}`,
            getBrand(p.brand).name,
            t(`patterns.kinds.${p.kind}`),
            t(`patterns.rows.variants.${v.label}`),
            v.background,
            v.ink,
            `${Math.round(v.inkOpacity * 100)}%`,
            `[PNG ${PATTERN_SIZE}](${link(base, files.png)}), [SVG tile](${link(base, files.svg)})`,
          ]
        })
      )
    ),
    `## ${t("common.h.dosDonts")}`,
    list([
      `${t("common.do")}: ${t("patterns.donts.good")}. ${t("patterns.donts.goodLine")}`,
      ...(["louder", "otherBrand"] as const).map((k) => `${t("common.dont")}: ${t(`patterns.donts.${k}`)}. ${t(`patterns.donts.why.${k}`)}`),
    ]),
  ].join("\n\n")

const social: Section = (t, base, scope) =>
  [
    `## ${t("common.h.usage")}`,
    list(
      (["safe", "headline", "visual", "logo", "link"] as const).map(
        (k, i) => `${i + 1}. ${t(`social.compose.steps.${k}.title`)}: ${t(`social.compose.steps.${k}.line`)}`
      )
    ),
    `## ${t("social.h.sizes")}`,
    table(
      [t("social.table.format"), t("social.table.size"), t("social.table.safe"), t("social.table.avoid"), t("social.table.logo")],
      SOCIAL_FORMATS.map((f) => [
        `${f.platform} ${f.name}`,
        `${f.width} × ${f.height}`,
        `${f.safe.top}/${f.safe.right}/${f.safe.bottom}/${f.safe.left} px`,
        f.avoid.map((z) => `${z.label} (x ${z.x}, y ${z.y}, ${z.width} × ${z.height})`).join("; ") || "-",
        `${f.logoTile} px, ${f.logoCorner}`,
      ])
    ),
    `${t("social.sizes.guide")}: ${socialSizes()
      .map((s) => `[${s.width} × ${s.height}](${link(base, s.guide)})`)
      .join(", ")}`,
    `## ${t("social.h.examples")}`,
    t("social.examples.artNote"),
    ...examplesIn(scope).map((p) => {
      const f = getFormat(p.format)
      return [
        `### ${getBrand(p.brand).name}: ${t(`examples.${p.id}.title`)}`,
        list([
          `${f.platform} ${f.name}, ${f.width} × ${f.height}${p.slides > 1 ? `, ${p.slides} slides` : ""}`,
          `PNG: ${examplePostFiles(p).map((x) => link(base, x)).join(", ")}`,
          `Source of the claims: ${p.source}`,
        ]),
        "Caption:",
        "```text\n" + t(`examples.${p.id}.caption`) + "\n```",
      ].join("\n\n")
    }),
  ].join("\n\n")

const videos: Section = (t, base, scope) =>
  [
    `## ${t("common.h.usage")}`,
    list([t("videos.how.muted"), t("videos.how.fit"), t("videos.how.audio")]),
    `## ${t("videos.h.list")}`,
    ...videosIn(scope).map((v) =>
      [
        `### ${t(`videos.items.${v.id}.title`)}`,
        t(`videos.items.${v.id}.description`),
        list([
          `${videoRatio(v)}, ${v.width} × ${v.height}, ${v.seconds} s`,
          `${t("videos.files.sound")}: ${link(base, v.src)} (${megabytes(v.bytes.src)})`,
          `${t("videos.files.muted")}: ${link(base, v.srcMuted)} (${megabytes(v.bytes.muted)})`,
          `${t("videos.files.poster")}: ${link(base, v.poster)}`,
        ]),
        "Caption:",
        "```text\n" + t(`videos.items.${v.id}.caption`) + "\n```",
      ].join("\n\n")
    ),
    ...(videosIn(scope).length ? [] : [t("videos.none", { name: getBrand(scope.brand!).name })]),
    `## ${t("videos.h.make")}`,
    t("videos.make.line"),
  ].join("\n\n")

const VOICE_RULES = ["plain", "real", "names", "short", "indonesian", "show"] as const

const voice: Section = (t, _base, scope) =>
  [
    `## ${t("voice.h.tone")}`,
    list(
      brandsIn(scope).map((b) => `${b.name}: ${t(`brands.${b.id}.character`)} ${t(`voice.tone.${b.id}`)} Example: "${b.sampleHeadline}"`)
    ),
    `## ${t("common.h.usage")}`,
    ...VOICE_RULES.map((k) =>
      [
        `### ${t(`voice.rules.${k}.title`)}`,
        t(`voice.rules.${k}.rule`),
        list([`${t("common.do")}: ${t(`voice.rules.${k}.good`)}`, `${t("common.dont")}: ${t(`voice.rules.${k}.bad`)}`]),
      ].join("\n\n")
    ),
    `## ${t("voice.h.caption")}`,
    t("voice.caption.description"),
    list([
      `${t("voice.caption.what")}: ${t("voice.caption.exampleWhat")}`,
      `${t("voice.caption.proof")}: ${t("voice.caption.exampleProof")}`,
      `${t("voice.caption.link")}: ${t("voice.caption.exampleLink")}`,
    ]),
    `## ${t("voice.h.words")}`,
    t("voice.words.description"),
    list(BANNED_COPY.map((w) => `"${w}…"`)),
  ].join("\n\n")

const shape: Section = (t) =>
  [
    `## ${t("common.h.usage")}`,
    t("shape.use.description"),
    `## ${t("shape.h.radius")}`,
    table(
      [t("shape.table.element"), t("shape.table.radius"), "CSS"],
      (Object.keys(RADIUS) as (keyof typeof RADIUS)[]).map((k) => [
        t(`shape.radius.${k}`),
        k === "button" ? t("shape.radius.pill") : `${RADIUS[k]} px`,
        `border-radius: ${RADIUS[k]}px`,
      ])
    ),
    `## ${t("shape.h.status")}`,
    table(
      ["Status", "Text", "Background", t("colors.values.contrast")],
      Object.entries(STATUS).map(([id, s]) => [
        t(`shape.status.${id}`),
        s.text,
        s.background,
        `${contrastRatio(s.text, s.background).toFixed(1)}:1`,
      ])
    ),
    `## ${t("common.h.dosDonts")}`,
    list([
      `${t("common.do")}: ${t("shape.rules.statusGood")}`,
      `${t("common.dont")}: ${t("shape.rules.statusBad")}`,
      `${t("common.do")}: ${t("shape.rules.cornersGood")}`,
      `${t("common.dont")}: ${t("shape.rules.cornersBad")}`,
    ]),
  ].join("\n\n")

const SECTIONS: Record<BrandPageId, Section> = { overview, logos, colors, typography, patterns, social, videos, voice, shape }

/** One page as Markdown. `base` is the site origin for absolute links. */
/** One page as Markdown. `base` is the site origin for absolute links;
 * `brand` limits it to one brand, as the page shows it. */
export function pageMarkdown(id: BrandPageId, t: BrandT, base = "", brand?: BrandId) {
  const scope = { brand }
  return `${header(id, t, base, scope)}\n\n${SECTIONS[id](t, base, scope)}\n`
}

/** llmstxt.org index. */
export function llmsTxt(t: BrandT, base = "", brand?: BrandId) {
  return [
    `# RantAI brand guide`,
    `> ${t("ai.summary")}`,
    `## Pages`,
    list(
      BRAND_PAGE_IDS.map(
        (p) => `[${t(`pages.${p}.title`)}](${link(base, mdPath(p, { brand }))}): ${t(`pages.${p}.description`)}`
      )
    ),
    `## Files`,
    list([
      `[llms-full.txt](${link(base, BRAND_AI_FILES.llmsFull)}): ${t("ai.llmsFull")}`,
      `[tokens.json](${link(base, BRAND_AI_FILES.tokens)}): ${t("ai.tokens")}`,
      `[SKILL.md](${link(base, BRAND_AI_FILES.skill)}): ${t("ai.skill")}`,
    ]),
  ].join("\n\n") + "\n"
}

/** Every page in one file. */
export function llmsFull(t: BrandT, base = "", brand?: BrandId) {
  const title = brand ? `# RantAI brand guide · ${getBrand(brand).name}` : "# RantAI brand guide"
  return [`${title}\n\n> ${t("ai.summary")}`, ...BRAND_PAGE_IDS.map((p) => pageMarkdown(p, t, base, brand))].join("\n\n---\n\n")
}

/** An instruction file an AI assistant or coding agent can load to work
 * on brand. English only: it is for tools. */
export function skillMd(base = "", brand?: BrandId) {
  const scope = { brand }
  const one = brand ? getBrand(brand) : null
  const brands = table(
    ["Brand", "Use for", "Accent", "Pale / ink", "Greys (0 → 950)", "Site"],
    brandsIn(scope).map((b) => [
      b.name,
      b.kind === "company" ? "The company, hiring, services" : "This product only",
      b.accent,
      `${b.pale} / ${b.ink}`,
      b.neutrals.join(" "),
      b.site,
    ])
  )
  const formats = table(
    ["Format", "Size", "Safe area (t/r/b/l)", "Keep clear", "Logo", "Headline / body"],
    SOCIAL_FORMATS.map((f) => {
      const ty = POST_TYPE[`${f.width}x${f.height}`]
      return [
        `${f.platform} ${f.name}`,
        `${f.width}×${f.height}`,
        `${f.safe.top}/${f.safe.right}/${f.safe.bottom}/${f.safe.left}`,
        f.avoid.map((z) => z.label).join(", ") || "-",
        `${f.logoTile} px tile, ${f.logoCorner}`,
        `${ty.headline} / ${ty.body} px`,
      ]
    })
  )
  return `---
name: ${one ? `rantai-brand-${one.id}` : "rantai-brand"}
description: ${
    one
      ? `Make posts, slides, pages and app UI for ${one.name}, following the RantAI brand. Use when choosing colours, logos, fonts, layout or copy for ${one.name}.`
      : "Make posts, slides, pages and app UI that follow the RantAI brand (RantAI and its products RantAI Agents, RantAI Claw, RantAI Lakehouse, RantAI LLMOps). Use when choosing colours, logos, fonts, layout or copy for anything RantAI."
  }
---

# RantAI brand

RantAI is the company; RantAI Agents, RantAI Claw, RantAI Lakehouse and RantAI LLMOps are its products. Each has its own colour; they share navy buttons, Geist and the same rules.${one ? ` This file is for ${one.name}: use its colours and patterns only.` : ""} Full guide: ${link(base, withGuideBrand(BRAND_AI_FILES.llmsFull, brand))} · tokens: ${link(base, BRAND_AI_FILES.tokens)}

## Colours

${brands}

- Navy ${CORE_COLORS.navy} with white text is the primary button in every brand, pill shaped.
- Sky ${CORE_COLORS.sky} lives inside the logos only.
- One accent per post, the post's own brand. Never mix two products' accents.
- Text: the darker half of the greys (500 and darker) on light; white on accent. Keep 4.5:1 contrast.
- Status colours mean status only: ${Object.entries(STATUS)
    .map(([id, s]) => `${id} ${s.text} on ${s.background}`)
    .join("; ")}.

## Logos

- Default: the official full-colour file, never redrawn, stretched or recoloured. Files: ${link(base, "/admin/brand/logos.md")}
- On a dark or coloured background: the full-colour logo centred in a square white tile (radius ${LOGO_RULES.tile.radius * 100}% of its side, logo fills ${LOGO_RULES.tile.content * 100}%).
- One colour (pure white ${MONO_COLORS.white} or pure black ${MONO_COLORS.black}) only for a small video watermark, a logo over a photo, one-colour print, or a dark app interface where a white tile would be heavy. No other recolour, no tint in a product accent.
- Clear space ¼ of the logo height. Smallest: logo ${LOGO_RULES.minHeightPx} px tall, tile ${LOGO_RULES.minTilePx} px.
- Always the full name next to or near the mark: "RantAI Agents", never "Agents" or "Rantai".

## Type

- ${TYPOGRAPHY.family.sans} for everything (fallback ${TYPOGRAPHY.family.sansFallback}). ${TYPOGRAPHY.family.mono} only for code and terminals.
- Medium (500) headlines, tracking about −0.045 em, line height 1.02; Regular (400) body. No bold, italics or all caps.
- Headline two lines at most, one short line under it.

## Posts

${formats}

- Build a post from five parts: safe area, one headline with one line, one focal visual of the real product (a window ~10 px corners, a browser window for web apps, a syntax-coloured terminal with commands only), the logo in its corner, and the site.
- Backgrounds: the brand's colour or its pattern (${patternsIn(scope).map((p) => `${getBrand(p.brand).name}: ${p.name}`).join(", ")}), solid, no glow, no purple-blue gradients, no sparkles or emoji.

## Shape

- Corner radius: ${(Object.keys(RADIUS) as (keyof typeof RADIUS)[]).map((k) => `${k} ${k === "button" ? "pill" : `${RADIUS[k]} px`}`).join(", ")}.

## Voice and honesty

- Plain words: say what it does, as to a colleague. Short.
- Only what is real: no invented customers, testimonials, metrics ("3x faster"), prices, versions, dates or events. Mock screens use neutral sample data.
- Never: ${BANNED_COPY.map((w) => `"${w}…"`).join(", ")}.
- Indonesian copy is rewritten for Indonesian readers, with "Anda"; technical terms stay in English.
`
}
