import { beforeEach, describe, expect, it, vi } from "vitest"

const posts = vi.hoisted(() => ({
  getLivePostSlugs: vi.fn(),
  getLivePostTags: vi.fn(),
  getPostBySlug: vi.fn(),
  getNextPost: vi.fn(),
  getAllPostSlugs: vi.fn(),
  getPosts: vi.fn(),
  isValidCursor: vi.fn(),
}))
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
const nav = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
}))

vi.mock("@/lib/blog/posts", () => ({ ...posts, POSTS_PER_PAGE: 12 }))
vi.mock("next/cache", () => cache)
vi.mock("next/navigation", () => nav)
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (k: string) => k,
  setRequestLocale: vi.fn(),
}))
vi.mock("@/components/blog/blog-post-view", () => ({ BlogPostView: () => null }))
vi.mock("@/components/shared/json-ld", () => ({ JsonLd: () => null }))

import { GET } from "@/app/api/blog/route"
import BlogPostPage, { generateMetadata } from "@/app/[locale]/blog/[slug]/page"
import { revalidatePosts, revalidateTags } from "@/lib/revalidate"

const params = (slug: string) => Promise.resolve({ locale: "en", slug })
const post = { id: "1", slug: "hi", title: "Hi", date: "2026-01-01", tag: "x", excerpt: "e" }

beforeEach(() => {
  vi.clearAllMocks()
  posts.getLivePostSlugs.mockResolvedValue(["hi"])
  posts.getLivePostTags.mockResolvedValue(["news"])
  posts.getPostBySlug.mockResolvedValue(post)
  posts.getNextPost.mockResolvedValue(null)
  posts.getPosts.mockResolvedValue({ posts: [], nextCursor: null })
  posts.isValidCursor.mockImplementation((c: string) => c.includes("__"))
})

describe("blog slug page", () => {
  it("unknown slug: notFound without a post query", async () => {
    await expect(BlogPostPage({ params: params("nope") })).rejects.toThrow("NEXT_NOT_FOUND")
    const meta = await generateMetadata({ params: params("nope") })
    expect(meta.title).toBe("title")
    expect(posts.getPostBySlug).not.toHaveBeenCalled()
  })

  it("known slug: one lookup per render path, from the shared cached function", async () => {
    const meta = await generateMetadata({ params: params("hi") })
    expect(meta.title).toBe("Hi")
    await BlogPostPage({ params: params("hi") })
    // React cache() dedupes these in a real render; the page never calls it twice itself.
    expect(posts.getPostBySlug).toHaveBeenCalledTimes(2)
    expect(posts.getPostBySlug).toHaveBeenCalledWith("hi")
  })
})

describe("/api/blog", () => {
  const get = (qs: string) => GET(new Request(`http://x/api/blog?${qs}`) as never)

  it("sets cache headers", async () => {
    const res = await get("")
    expect(res.headers.get("cache-control")).toBe(
      "public, s-maxage=300, stale-while-revalidate=3600"
    )
  })
  it("truncates and trims q", async () => {
    await get(`q=${encodeURIComponent("  " + "a".repeat(200))}`)
    expect(posts.getPosts.mock.calls[0][0].query).toBe("a".repeat(64))
  })
  it("clamps limit", async () => {
    await get("limit=9999")
    expect(posts.getPosts.mock.calls[0][0].limit).toBe(24)
    await get("limit=abc")
    expect(posts.getPosts.mock.calls[1][0].limit).toBe(12)
  })
  it("rejects a bad cursor with 400 and no query", async () => {
    const res = await get("cursor=garbage")
    expect(res.status).toBe(400)
    expect(posts.getPosts).not.toHaveBeenCalled()
  })
  it("unknown tag answers empty without a posts query", async () => {
    const res = await get("tag=zzz")
    expect(await res.json()).toEqual({ posts: [], nextCursor: null })
    expect(posts.getPosts).not.toHaveBeenCalled()
  })
  it("known tag is queried", async () => {
    await get("tag=news")
    expect(posts.getPosts.mock.calls[0][0].tag).toBe("news")
  })
})

describe("revalidate", () => {
  it("revalidatePosts expires the posts tag and the feed", () => {
    revalidatePosts("a")
    expect(cache.revalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
    expect(cache.revalidatePath).toHaveBeenCalledWith("/rss.xml")
  })
  it("revalidateTags expires the posts tag", () => {
    revalidateTags()
    expect(cache.revalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
  })
})
