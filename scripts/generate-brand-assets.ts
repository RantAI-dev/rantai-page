/**
 * Generates the downloadable brand assets under public/brand/ from the
 * official logo files and src/lib/brand/tokens.ts:
 *
 *   public/brand/logos/<slug>-512.png, -1024.png     transparent logo
 *   public/brand/logos/<slug>-tile.svg                logo on a white tile
 *   public/brand/logos/<slug>-tile-512.png, -1024.png
 *   public/brand/logos/<slug>-mono-white.svg, -black.svg, and PNGs
 *   public/brand/layout-guides/rantai-layout-<w>x<h>.png
 *   public/brand/patterns/<pattern>-<variant>-tile.svg, -2048.png
 *   public/brand/posts/<post>.png                      (only with BRAND_PAGE_URL)
 *
 * Run after changing a logo or a social format, and commit the output:
 *
 *   CHROME_PATH=/usr/bin/google-chrome GEIST_FONT=path/to/Geist.woff2 \
 *     npx tsx scripts/generate-brand-assets.ts
 *
 * ONLY=logos,mono,guides,patterns,posts limits it to some of the groups.
 *
 * Needs puppeteer-core (not a project dependency) and sharp (installed with
 * Next.js). Point PUPPETEER_CORE at
 * its entry file if it is not resolvable from here.
 *
 * The example posts are drawn by the brand guide page itself, so they are
 * captured from a running copy of the site: set BRAND_PAGE_URL to its
 * /admin/brand/social URL (signed in, or a local preview), then build again
 * so the new PNGs are served.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"

import { EXAMPLE_POSTS, examplePostFiles } from "../src/lib/brand/examples"
import {
  PATTERNS,
  PATTERN_SIZE,
  patternFiles,
  patternPosterSvg,
  patternTileSvg,
} from "../src/lib/brand/patterns"
import {
  BRANDS,
  LOGO_RULES,
  MONO_COLORS,
  getFormat,
  socialSizes,
  type Brand,
  type MonoColor,
  type SocialSize,
} from "../src/lib/brand/tokens"

const ROOT = path.resolve(__dirname, "..")
const PUBLIC = path.join(ROOT, "public")
const LOGOS_OUT = path.join(PUBLIC, "brand", "logos")
const GUIDES_OUT = path.join(PUBLIC, "brand", "layout-guides")
const PATTERNS_OUT = path.join(PUBLIC, "brand", "patterns")
const POSTS_OUT = path.join(PUBLIC, "brand", "posts")

type Page = {
  goto(url: string, o: { waitUntil: string }): Promise<unknown>
  setViewport(v: { width: number; height: number; deviceScaleFactor: number }): Promise<void>
  setContent(html: string, o: { waitUntil: string }): Promise<void>
  screenshot(o: { path: string; omitBackground: boolean; type: "png" }): Promise<unknown>
  screenshot(o: { path: string; type: "png"; clip: { x: number; y: number; width: number; height: number } }): Promise<unknown>
  evaluate<T>(fn: () => T): Promise<T>
  evaluate<T, A>(fn: (arg: A) => T, arg: A): Promise<T>
}

const publicPath = (src: string) => path.join(PUBLIC, decodeURI(src))

async function dataUri(src: string) {
  const bytes = await readFile(publicPath(src))
  const mime = src.endsWith(".svg") ? "image/svg+xml" : "image/png"
  return `data:${mime};base64,${bytes.toString("base64")}`
}

function fit(w: number, h: number, box: number) {
  const scale = box / Math.max(w, h)
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

/** The official SVG nested, unchanged, inside a white rounded square. */
async function tileSvg(brand: Brand) {
  const source = await readFile(publicPath(brand.logo.src), "utf8")
  const open = source.indexOf(">", source.indexOf("<svg")) + 1
  const inner = source.slice(open, source.lastIndexOf("</svg>")).trim()
  const side = 1024
  const { width, height } = fit(
    brand.logo.width,
    brand.logo.height,
    side * LOGO_RULES.tile.content
  )
  const x = (side - width) / 2
  const y = (side - height) / 2
  const rx = side * LOGO_RULES.tile.radius
  return `<svg width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="${side}" height="${side}" rx="${rx}" fill="${LOGO_RULES.tile.background}"/>
<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${brand.logo.width} ${brand.logo.height}" fill="none">
${inner}
</svg>
</svg>
`
}

async function shoot(page: Page, html: string, width: number, height: number, out: string) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.setContent(
    `<!doctype html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`,
    { waitUntil: "load" }
  )
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.screenshot({ path: out, omitBackground: true, type: "png" })
  console.log("wrote", path.relative(ROOT, out))
}

async function logoPngs(page: Page, brand: Brand) {
  const uri = await dataUri(brand.logo.src)
  for (const [size, src] of Object.entries(brand.downloads.png)) {
    if (src === brand.logo.src) continue // the original file itself
    const { width, height } = fit(brand.logo.width, brand.logo.height, Number(size))
    await shoot(
      page,
      `<img src="${uri}" width="${width}" height="${height}" style="display:block">`,
      width,
      height,
      publicPath(src)
    )
  }
  for (const [size, src] of Object.entries(brand.downloads.tilePng)) {
    const side = Number(size)
    const { width, height } = fit(
      brand.logo.width,
      brand.logo.height,
      side * LOGO_RULES.tile.content
    )
    await shoot(
      page,
      `<div style="width:${side}px;height:${side}px;border-radius:${side * LOGO_RULES.tile.radius}px;background:${LOGO_RULES.tile.background};display:grid;place-items:center">
        <img src="${uri}" width="${width}" height="${height}" style="display:block">
      </div>`,
      side,
      side,
      publicPath(src)
    )
  }
  if (brand.downloads.tileSvg) {
    const out = publicPath(brand.downloads.tileSvg)
    await writeFile(out, await tileSvg(brand))
    console.log("wrote", path.relative(ROOT, out))
  }
}

/** The official SVG with every colour fill replaced by one colour. Shapes,
 * sizes and the clip paths stay as they are. */
async function monoSvg(brand: Brand, color: MonoColor) {
  const source = await readFile(publicPath(brand.logo.src), "utf8")
  return source.replace(/(fill|stroke)="#[0-9A-Fa-f]{3,8}"/g, `$1="${MONO_COLORS[color]}"`)
}

async function monoLogos(page: Page, brand: Brand) {
  for (const color of ["white", "black"] as const) {
    const files = brand.downloads.mono[color]
    let uri: string
    let filter = ""
    if (brand.logo.format === "svg") {
      const svg = await monoSvg(brand, color)
      if (files.svg) {
        await writeFile(publicPath(files.svg), svg)
        console.log("wrote", files.svg)
      }
      uri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
    } else {
      // A raster source: keep its alpha, set every pixel to the one colour.
      uri = await dataUri(brand.logo.src)
      filter = color === "white" ? "brightness(0) invert(1)" : "brightness(0)"
    }
    for (const [size, src] of Object.entries(files.png)) {
      const { width, height } = fit(brand.logo.width, brand.logo.height, Number(size))
      await shoot(
        page,
        `<img src="${uri}" width="${width}" height="${height}" style="display:block;filter:${filter || "none"}">`,
        width,
        height,
        publicPath(src)
      )
    }
  }
}

/** Re-encodes a PNG as an indexed-colour (palette) PNG. The patterns use a
 * handful of colours, so this keeps them small without visible loss. */
async function compress(file: string) {
  const { default: sharp } = await import("sharp")
  const out = await sharp(file).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toBuffer()
  await writeFile(file, out)
}

async function patterns(page: Page) {
  await mkdir(PATTERNS_OUT, { recursive: true })
  for (const pattern of PATTERNS)
    for (const variant of pattern.variants) {
      const files = patternFiles(pattern, variant.id)
      await writeFile(publicPath(files.svg), patternTileSvg(pattern, variant.id))
      console.log("wrote", files.svg)
      await shoot(page, patternPosterSvg(pattern, variant.id), PATTERN_SIZE, PATTERN_SIZE, publicPath(files.png))
      await compress(publicPath(files.png))
    }
}

/** Captures each example post from the running guide page at its real
 * pixel size: the post is drawn in container units, so a copy of it placed
 * at full width is exact. */
async function posts(page: Page, url: string) {
  await mkdir(POSTS_OUT, { recursive: true })
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.goto(url, { waitUntil: "networkidle0" })
  await page.evaluate(() => document.fonts.ready.then(() => true))
  for (const post of EXAMPLE_POSTS) {
    const format = getFormat(post.format)
    const files = examplePostFiles(post)
    for (let i = 0; i < files.length; i++) {
      const id = `${post.id}-${i + 1}`
      await page.setViewport({ width: format.width, height: format.height, deviceScaleFactor: 1 })
      const found = await page.evaluate(
        ({ id, width }: { id: string; width: number }) => {
          document.getElementById("post-export")?.remove()
          const source = document.querySelector(`[data-export="${id}"]`)
          if (!source) return false
          const copy = source.cloneNode(true) as HTMLElement
          copy.id = "post-export"
          copy.removeAttribute("data-export")
          Object.assign(copy.style, {
            position: "fixed",
            left: "0",
            top: "0",
            width: `${width}px`,
            borderRadius: "0",
            zIndex: "2147483647",
          })
          copy.querySelectorAll("[data-safe-overlay]").forEach((el) => el.remove())
          document.body.appendChild(copy)
          return true
        },
        { id, width: format.width }
      )
      if (!found) throw new Error(`Post ${id} is not on ${url}`)
      await new Promise((resolve) => setTimeout(resolve, 150))
      await page.screenshot({
        path: publicPath(files[i]),
        type: "png",
        clip: { x: 0, y: 0, width: format.width, height: format.height },
      })
      console.log("wrote", files[i])
    }
  }
}

/** Optional: embed Geist for the guide labels (GEIST_FONT=path/to/Geist.woff2);
 * otherwise the labels use the system sans. */
let fontFace = ""

/** Transparent overlay for Canva: safe area, app UI zones and the logo slot. */
function guideHtml(size: SocialSize) {
  const { width, height } = size
  const f = size.formats[0]
  const s = f.safe
  const guide = "#FF2D8A"
  const tile = f.logoTile
  const tileTop = f.logoCorner === "top-left" ? s.top : height - s.bottom - tile
  const label = (text: string, style: string) =>
    `<div style="position:absolute;${style};font:500 22px/1.2 Geist,system-ui,sans-serif;color:${guide};background:rgba(255,255,255,.92);padding:6px 10px;border-radius:8px;white-space:nowrap">${text}</div>`
  const avoid = f.avoid
    .map(
      (z) => `<div style="position:absolute;left:${z.x}px;top:${z.y}px;width:${z.width}px;height:${z.height}px;background:repeating-linear-gradient(135deg,rgba(196,43,28,.28) 0 12px,rgba(196,43,28,.08) 12px 24px)"></div>
      ${label(z.width < 320 ? z.label : `${z.label}: keep clear`, `left:${z.x + 12}px;top:${z.y + z.height - 48}px`)}`
    )
    .join("")
  const platforms = size.formats.map((x) => `${x.platform} ${x.name}`).join(", ")
  return `${fontFace}
  <div style="position:relative;width:${width}px;height:${height}px;overflow:hidden">
    ${avoid}
    <div style="position:absolute;left:${s.left}px;top:${s.top}px;right:${s.right}px;bottom:${s.bottom}px;border:4px dashed ${guide};box-sizing:border-box"></div>
    <div style="position:absolute;left:${s.left}px;top:${tileTop}px;width:${tile}px;height:${tile}px;border:4px solid ${guide};border-radius:${tile * LOGO_RULES.tile.radius}px;box-sizing:border-box"></div>
    ${label(`Logo tile ${tile} px`, `left:${s.left + tile + 16}px;top:${tileTop + tile / 2 - 18}px`)}
    ${label(`${width} × ${height} · ${platforms}`, `left:${s.left + 8}px;top:${(f.logoCorner === "top-left" ? tileTop + tile + 16 : s.top + 8)}px`)}
    ${label(`Safe area · ${s.top === s.left && s.left === s.right ? `${s.left} px margin` : `${s.top}/${s.right}/${s.bottom}/${s.left} px`}`, `right:${s.right + 8}px;bottom:${s.bottom + 8}px`)}
  </div>`
}

async function main() {
  const entry = process.env.PUPPETEER_CORE ?? "puppeteer-core"
  const mod = await import(entry.startsWith("/") ? pathToFileURL(entry).href : entry)
  const puppeteer = mod.default ?? mod
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
    headless: true,
  })
  try {
    if (process.env.GEIST_FONT) {
      const font = (await readFile(process.env.GEIST_FONT)).toString("base64")
      fontFace = `<style>@font-face{font-family:Geist;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}</style>`
    }
    const page: Page = await browser.newPage()
    await mkdir(LOGOS_OUT, { recursive: true })
    await mkdir(GUIDES_OUT, { recursive: true })
    const only = process.env.ONLY?.split(",") ?? ["logos", "mono", "guides", "patterns", "posts"]
    if (only.includes("logos")) for (const brand of BRANDS) await logoPngs(page, brand)
    if (only.includes("mono")) for (const brand of BRANDS) await monoLogos(page, brand)
    if (only.includes("guides"))
      for (const size of socialSizes())
        await shoot(page, guideHtml(size), size.width, size.height, publicPath(size.guide))
    if (only.includes("patterns")) await patterns(page)
    if (only.includes("posts")) {
      if (process.env.BRAND_PAGE_URL) await posts(page, process.env.BRAND_PAGE_URL)
      else console.log("skipped example posts: set BRAND_PAGE_URL to capture them")
    }
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
