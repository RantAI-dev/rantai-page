import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { designTokens, type TokenGroup } from "@/lib/brand/design-tokens"
import { llmsFull, llmsTxt, pageMarkdown, skillMd } from "@/lib/brand/docs"
import { BRAND_PAGE_IDS, brandPageMarkdownPath, brandT } from "@/lib/brand/pages"
import { PATTERNS } from "@/lib/brand/patterns"
import { BRANDS, CORE_COLORS, RADIUS, STATUS } from "@/lib/brand/tokens"
import { BRAND_VIDEOS, VIDEO_HOST, downloadUrl } from "@/lib/brand/videos"
import en from "@/messages/en/brand.json"
import id from "@/messages/id/brand.json"

const publicFile = (src: string) => path.join(__dirname, "../../../public", src)
const t = brandT(en)

describe("brand docs for AI", () => {
  it("builds every page in both languages without a missing message", () => {
    for (const messages of [en, id])
      for (const p of BRAND_PAGE_IDS) {
        const md = pageMarkdown(p, brandT(messages), "https://example.test")
        expect(md.startsWith("# "), p).toBe(true)
        expect(md).not.toContain("undefined")
      }
  })

  it("mentions every brand and every page in the full bundle", () => {
    const full = llmsFull(t)
    for (const b of BRANDS) {
      expect(full).toContain(b.name)
      expect(full).toContain(b.accent)
    }
    for (const p of BRAND_PAGE_IDS) expect(full).toContain(`# ${t(`pages.${p}.title`)}`)
    for (const p of PATTERNS) expect(full).toContain(t(`patterns.rows.names.${p.id}`))
    for (const v of BRAND_VIDEOS) expect(full).toContain(v.src)
  })

  it("indexes every page in llms.txt", () => {
    const index = llmsTxt(t, "https://example.test")
    for (const p of BRAND_PAGE_IDS) expect(index).toContain(`https://example.test${brandPageMarkdownPath(p)}`)
    expect(index).toContain("tokens.json")
    expect(index).toContain("SKILL.md")
  })

  it("puts the key rules and values in SKILL.md", () => {
    const skill = skillMd()
    expect(skill.startsWith("---\nname: rantai-brand\n")).toBe(true)
    for (const b of BRANDS) {
      expect(skill).toContain(b.name)
      expect(skill).toContain(b.accent)
    }
    expect(skill).toContain(CORE_COLORS.navy)
    expect(skill).toMatch(/pure white/i)
    expect(skill).toMatch(/no invented customers/i)
  })
})

function walk(group: TokenGroup, visit: (path: string, token: { $type: string; $value: unknown }) => void, prefix = "") {
  for (const [key, value] of Object.entries(group)) {
    if (key.startsWith("$") || typeof value !== "object" || value === null) continue
    const path = prefix ? `${prefix}.${key}` : key
    if ("$value" in value) visit(path, value as { $type: string; $value: unknown })
    else walk(value as TokenGroup, visit, path)
  }
}

describe("design tokens (DTCG)", () => {
  const tokens = designTokens()

  it("gives every token a $value and a known $type", () => {
    const types = new Set(["color", "dimension", "fontFamily", "fontWeight", "number", "typography"])
    let count = 0
    walk(tokens, (p, token) => {
      count++
      expect(types.has(token.$type), p).toBe(true)
      expect(token.$value, p).toBeDefined()
      if (token.$type === "color") expect(token.$value, p).toMatch(/^#[0-9A-F]{6}$/)
      if (token.$type === "dimension") expect(token.$value, p).toMatch(/^\d+px$/)
    })
    expect(count).toBeGreaterThan(80)
  })

  it("matches tokens.ts", () => {
    const color = tokens.color as unknown as Record<string, Record<string, Record<string, unknown>>>
    for (const b of BRANDS) {
      const entry = color.brand[b.id] as Record<string, unknown>
      expect((entry.accent as { $value: string }).$value).toBe(b.accent)
      expect((entry.pale as { $value: string }).$value).toBe(b.pale)
      expect((entry.ink as { $value: string }).$value).toBe(b.ink)
      expect(Object.values(entry.grey as Record<string, { $value: string }>).map((g) => g.$value)).toEqual([...b.neutrals])
    }
    expect((color.core.navy as unknown as { $value: string }).$value).toBe(CORE_COLORS.navy)
    for (const [k, s] of Object.entries(STATUS)) {
      const st = color.status[k] as Record<string, { $value: string }>
      expect(st.text.$value).toBe(s.text)
      expect(st.background.$value).toBe(s.background)
    }
    const radius = tokens.radius as Record<string, { $value: string }>
    for (const [k, v] of Object.entries(RADIUS)) expect(radius[k].$value).toBe(`${v}px`)
  })
})

describe("promo videos", () => {
  it("streams from the Vercel Blob store the CSP allows", () => {
    const csp = readFileSync(path.join(__dirname, "../../../next.config.ts"), "utf8")
    expect(csp).toContain(`media-src 'self' blob: ${VIDEO_HOST}`)
    for (const v of BRAND_VIDEOS) {
      expect(v.src).toBe(`${VIDEO_HOST}/brand/videos/${v.file}.mp4`)
      expect(v.srcMuted).toBe(`${VIDEO_HOST}/brand/videos/${v.file}-muted.mp4`)
      expect(downloadUrl(v.src)).toBe(`${v.src}?download=1`)
    }
    expect(downloadUrl("/brand/videos/posters/agents.jpg")).toBe("/brand/videos/posters/agents.jpg")
  })

  it("links the videos unchanged in the Markdown, and site files with the origin", () => {
    const md = pageMarkdown("videos", t, "https://example.test")
    for (const v of BRAND_VIDEOS) {
      expect(md).toContain(v.src)
      expect(md).not.toContain(`https://example.test${VIDEO_HOST}`)
      expect(md).toContain(`https://example.test${v.poster}`)
    }
  })

  it("has a poster for each video and a title, description and caption in both languages", () => {
    for (const v of BRAND_VIDEOS) {
      expect(existsSync(publicFile(v.poster)), v.poster).toBe(true)
      expect(existsSync(publicFile(v.posterSmall)), v.posterSmall).toBe(true)
      for (const messages of [en, id]) {
        const item = (messages.videos.items as Record<string, { title: string; description: string; caption: string }>)[v.id]
        expect(item.title && item.description && item.caption, v.id).toBeTruthy()
      }
    }
  })
})
