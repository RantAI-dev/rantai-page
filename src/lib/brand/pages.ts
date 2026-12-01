/**
 * The brand guide's pages, in reading order, and the small translator the
 * Markdown builders use. Plain data: the admin navigation adds icons on top
 * (components/admin/brand-nav.ts).
 */

export const BRAND_PAGE_IDS = [
  "overview",
  "logos",
  "colors",
  "typography",
  "patterns",
  "social",
  "videos",
  "voice",
  "shape",
] as const

export type BrandPageId = (typeof BRAND_PAGE_IDS)[number]

export const BRAND_BASE = "/admin/brand"

export const brandPagePath = (id: BrandPageId) => (id === "overview" ? BRAND_BASE : `${BRAND_BASE}/${id}`)

/** The Markdown twin of a page, e.g. /admin/brand/logos.md. */
export const brandPageMarkdownPath = (id: BrandPageId) => `${BRAND_BASE}/${id}.md`

/** Files for AI tools, next to the pages. */
export const BRAND_AI_FILES = {
  llms: `${BRAND_BASE}/llms.txt`,
  llmsFull: `${BRAND_BASE}/llms-full.txt`,
  tokens: `${BRAND_BASE}/tokens.json`,
  skill: `${BRAND_BASE}/SKILL.md`,
} as const

export function neighbours(id: BrandPageId) {
  const i = BRAND_PAGE_IDS.indexOf(id)
  return {
    previous: i > 0 ? BRAND_PAGE_IDS[i - 1] : null,
    next: i < BRAND_PAGE_IDS.length - 1 ? BRAND_PAGE_IDS[i + 1] : null,
  }
}

type Messages = { [key: string]: string | Messages }
export type BrandT = (key: string, values?: Record<string, string | number>) => string

/** Looks up a dotted key in the `brand` messages and fills `{name}`
 * placeholders. The messages use no other ICU syntax, so this matches what
 * next-intl shows on the page. */
export function brandT(messages: Messages): BrandT {
  return (key, values) => {
    let node: string | Messages | undefined = messages
    for (const part of key.split(".")) node = typeof node === "object" ? node[part] : undefined
    if (typeof node !== "string") throw new Error(`Missing brand message: ${key}`)
    return values ? node.replace(/\{(\w+)\}/g, (m, name: string) => (name in values ? String(values[name]) : m)) : node
  }
}
