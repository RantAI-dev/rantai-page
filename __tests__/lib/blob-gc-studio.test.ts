import { describe, expect, it, vi } from "vitest"

vi.mock("@vercel/blob", () => ({ del: vi.fn(), list: vi.fn() }))
vi.mock("@/lib/db", async () => {
  const schema = await import("@/lib/db/schema")
  const rows = new Map<unknown, unknown[]>([
    [schema.blogPosts, [{ thumbnail: null, content: "" }]],
    [schema.books, []],
    [schema.teamMembers, []],
    [schema.thumbnailDesigns, []],
    [
      schema.brandDesigns,
      [
        { style: { image: "https://x.public.blob.vercel-storage.com/brand/uploads/1-shot.webp" }, exportUrl: "https://x.public.blob.vercel-storage.com/thumbnails/cover.png" },
        { style: { image: null }, exportUrl: null },
      ],
    ],
  ])
  return { db: { select: () => ({ from: (table: unknown) => Promise.resolve(rows.get(table) ?? []) }) } }
})

describe("blob clean-up and Brand Studio", () => {
  it("keeps the images and exports Studio designs use", async () => {
    const { collectReferencedUrls } = await import("@/lib/blob-gc")
    const refs = await collectReferencedUrls()
    expect(refs).toContain("https://x.public.blob.vercel-storage.com/brand/uploads/1-shot.webp")
    expect(refs).toContain("https://x.public.blob.vercel-storage.com/thumbnails/cover.png")
  })
})
