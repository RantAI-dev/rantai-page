import { existsSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { BANNED_COPY, EXAMPLE_POSTS, examplePostFiles } from "@/lib/brand/examples"
import { BRANDS, SOCIAL_FORMATS, getBrand } from "@/lib/brand/tokens"

const publicFile = (src: string) => path.join(__dirname, "../../../public", src)

describe("example posts", () => {
  it("covers every brand and most formats", () => {
    const brands = new Set(EXAMPLE_POSTS.map((p) => p.brand))
    for (const b of BRANDS) expect(brands.has(b.id), b.id).toBe(true)
    const formats = new Set(EXAMPLE_POSTS.map((p) => p.format))
    for (const f of formats) expect(SOCIAL_FORMATS.map((x) => x.id)).toContain(f)
    expect(formats.size).toBeGreaterThanOrEqual(6)
  })

  it("has unique ids and one PNG per slide", () => {
    expect(new Set(EXAMPLE_POSTS.map((p) => p.id)).size).toBe(EXAMPLE_POSTS.length)
    for (const p of EXAMPLE_POSTS) {
      const files = examplePostFiles(p)
      expect(files).toHaveLength(p.slides)
      for (const f of files) expect(existsSync(publicFile(f)), f).toBe(true)
    }
  })

  it("writes captions in the brand voice", () => {
    for (const p of EXAMPLE_POSTS) {
      const caption = p.caption.toLowerCase()
      for (const word of BANNED_COPY) expect(caption, `${p.id}: ${word}`).not.toContain(word)
      // No emoji or sparkles.
      expect(p.caption).not.toMatch(/\p{Extended_Pictographic}/u)
      // The full product name, and a link to its site.
      const brand = getBrand(p.brand)
      expect(p.caption, p.id).toContain(brand.name)
      expect(p.caption, p.id).toContain(new URL(brand.site).host)
      expect(p.source.length).toBeGreaterThan(0)
    }
  })
})
