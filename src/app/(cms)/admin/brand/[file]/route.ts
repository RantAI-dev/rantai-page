import { llmsFull, llmsTxt, pageMarkdown, skillMd } from "@/lib/brand/docs"
import { designTokens } from "@/lib/brand/design-tokens"
import { BRAND_PAGE_IDS, brandT, type BrandPageId } from "@/lib/brand/pages"
import { GUIDE_BRAND_PARAM, isBrandId } from "@/lib/brand/selection"
import en from "@/messages/en/brand.json"
import id from "@/messages/id/brand.json"

/**
 * The brand guide for AI tools, next to the pages, behind the same admin
 * sign-in (src/proxy.ts covers /admin/*):
 *
 *   /admin/brand/<page>.md     one page as Markdown (?lang=id for Indonesian)
 *   (each also takes ?brand=<id> for one brand only)
 *   /admin/brand/llms.txt      index, llmstxt.org style
 *   /admin/brand/llms-full.txt every page in one file
 *   /admin/brand/tokens.json   W3C design tokens
 *   /admin/brand/SKILL.md      instructions an AI assistant can load
 *
 * Built on every request from the same sources as the pages.
 */
export const dynamic = "force-dynamic"

const text = (body: string, type: string) =>
  new Response(body, {
    headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "private, no-store" },
  })

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const url = new URL(req.url)
  const t = brandT(url.searchParams.get("lang") === "id" ? id : en)
  const base = url.origin
  // ?brand=claw: that brand only, as the pages show it. Without it, every brand.
  const param = url.searchParams.get(GUIDE_BRAND_PARAM)
  const brand = isBrandId(param) ? param : undefined

  if (file === "llms.txt") return text(llmsTxt(t, base, brand), "text/plain")
  if (file === "llms-full.txt") return text(llmsFull(t, base, brand), "text/plain")
  if (file === "SKILL.md") return text(skillMd(base, brand), "text/markdown")
  if (file === "tokens.json")
    return new Response(JSON.stringify(designTokens(), null, 2), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store" },
    })

  const page = file.endsWith(".md") ? file.slice(0, -3) : null
  if (page && (BRAND_PAGE_IDS as readonly string[]).includes(page))
    return text(pageMarkdown(page as BrandPageId, t, base, brand), "text/markdown")

  return new Response("Not found", { status: 404 })
}
