import { describe, expect, it } from "vitest"

import { designSchema, fromStored, isImageUrl, newDesign, toStored } from "@/lib/brand/studio/templates"

describe("studio designs in the database", () => {
  it("round-trips a carousel through the stored row", () => {
    const d = { ...newDesign("carousel", "lakehouse", "linkedin-carousel", {}), name: "Depths" }
    const input = designSchema.parse(d)
    const row = { id: "0f7c6f0e-0000-4000-8000-000000000000", ...toStored(input) }
    expect(row.slots.slides).toHaveLength(3)
    const back = fromStored(row)
    expect(back).toEqual({ ...d, id: row.id })
  })

  it("fills slots an older row lacks", () => {
    const d = newDesign("announce", "agents", "x-post", {})
    const stored = toStored(designSchema.parse(d))
    const { note: _note, ...older } = stored.slots
    void _note
    const back = fromStored({ id: "x", ...stored, slots: older as typeof stored.slots })
    expect(back.slots.note).toBe("")
  })

  it("accepts only uploaded images: https or this site, never data URLs", () => {
    expect(isImageUrl("https://abc.public.blob.vercel-storage.com/brand/uploads/1-a.webp")).toBe(true)
    expect(isImageUrl("/api/qa-uploads/a.webp")).toBe(true)
    expect(isImageUrl("data:image/png;base64,AAAA")).toBe(false)
    expect(isImageUrl("http://example.com/a.png")).toBe(false)
    expect(isImageUrl("//evil.example/a.png")).toBe(false)
    expect(isImageUrl("javascript:alert(1)")).toBe(false)
    const d = newDesign("product", "agents", "instagram-portrait", {})
    d.style = { ...d.style, visual: "upload", image: "data:image/png;base64,AAAA" }
    expect(designSchema.safeParse(d).success).toBe(false)
  })
})
