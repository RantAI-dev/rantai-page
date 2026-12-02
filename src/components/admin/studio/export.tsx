"use client"

import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { NO_BRAND } from "@/lib/brand/studio/brands"
import { getStudioFormat } from "@/lib/brand/studio/formats"
import { BRAND_ORDER, type Design } from "@/lib/brand/studio/templates"
import { zipStore } from "@/lib/brand/studio/zip"
import { getBrand, type BrandId } from "@/lib/brand/tokens"

import { Post, patternUri, type PostAssets } from "./post"

/*
 * Export, in the browser and with no library: the post is drawn at its real
 * size, copied into an SVG <foreignObject> with the fonts inlined, painted
 * on a canvas and saved as PNG. Everything inside is a data URL, so nothing
 * cross-origin touches the canvas and CSP's `connect-src 'self'` holds:
 * fonts and logos are fetched from this site, patterns are SVG strings.
 */

export const FONT_FILES = {
  geist: "/brand/fonts/geist.woff2",
  mono: "/brand/fonts/geist-mono.woff2",
} as const

/** The fonts for the on-screen posts: the same files the export embeds. */
export const STUDIO_FONT_CSS =
  `@font-face{font-family:Geist;src:url(${FONT_FILES.geist}) format("woff2");font-weight:100 900;font-display:block}` +
  `@font-face{font-family:"Geist Mono";src:url(${FONT_FILES.mono}) format("woff2");font-weight:100 900;font-display:block}`

/** Styles every post in Studio needs: the fonts the export embeds, and the
 * placeholders and outlines of text while editing. */
export const STUDIO_CSS =
  STUDIO_FONT_CSS +
  `[data-studio-edit] [data-ph]:empty::before{content:attr(data-ph);opacity:.42;pointer-events:none}` +
  `[data-studio-edit] [data-edit]{border-radius:2px;transition:box-shadow 150ms ease-out}` +
  `[data-studio-edit] [data-edit]:hover{box-shadow:0 0 0 2px rgba(26,111,214,.35)}` +
  `[data-studio-edit] [data-edit]:focus{box-shadow:0 0 0 2px rgba(26,111,214,.9)}`

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

async function fetchDataUrl(path: string): Promise<string> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`Could not load ${path}`)
  const type = res.headers.get("content-type") ?? ""
  if (type.includes("svg")) {
    const text = await res.text()
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`
  }
  return readAsDataUrl(await res.blob())
}

/** An image from another host (a saved upload) as a data URL, through a
 * canvas: Vercel Blob sends CORS headers, and img-src allows https. */
async function imageToDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) return src
  const img = new Image()
  img.crossOrigin = "anonymous"
  img.src = src
  await img.decode()
  const c = document.createElement("canvas")
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  c.getContext("2d")!.drawImage(img, 0, 0)
  return c.toDataURL("image/png")
}

interface Kit {
  assets: PostAssets
  fontCss: string
}

let kitPromise: Promise<Kit> | null = null

/** Fonts and logos as data URLs, loaded once. */
export function loadExportKit(): Promise<Kit> {
  if (!kitPromise) {
    kitPromise = (async () => {
      const [geist, mono, ...logos] = await Promise.all([
        fetchDataUrl(FONT_FILES.geist),
        fetchDataUrl(FONT_FILES.mono),
        ...BRAND_ORDER.map((b) => fetchDataUrl(encodeURI(getBrand(b).logo.src))),
      ])
      const logoMap = Object.fromEntries(BRAND_ORDER.map((b, i) => [b, logos[i]])) as Record<BrandId, string>
      return {
        assets: { logo: (b: BrandId) => logoMap[b], pattern: patternUri },
        fontCss:
          `@font-face{font-family:Geist;src:url(${geist}) format("woff2");font-weight:100 900}` +
          `@font-face{font-family:"Geist Mono";src:url(${mono}) format("woff2");font-weight:100 900}`,
      }
    })().catch((err) => {
      kitPromise = null
      throw err
    })
  }
  return kitPromise
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("The post could not be drawn"))
    img.src = src
  })
}

/** One post as a PNG (or JPEG) at its real size. */
export async function renderPng(design: Design, format: string, slide = 0, type: "image/png" | "image/jpeg" = "image/png"): Promise<Blob> {
  const kit = await loadExportKit()
  const f = getStudioFormat(format)
  const d: Design = { ...design, format: f.id }
  if (d.style.image && d.style.visual === "upload") {
    d.style = { ...d.style, image: await imageToDataUrl(d.style.image) }
  }

  const host = document.createElement("div")
  host.setAttribute("aria-hidden", "true")
  host.style.cssText = `position:fixed;left:-100000px;top:0;width:${f.width}px;height:${f.height}px;pointer-events:none;overflow:hidden`
  document.body.appendChild(host)
  const root = createRoot(host)
  let xml = ""
  try {
    flushSync(() => root.render(<Post design={d} mode="px" slide={slide} assets={kit.assets} />))
    await document.fonts.ready
    await Promise.all(Array.from(host.querySelectorAll("img")).map((img) => img.decode().catch(() => undefined)))
    // A frame for the visual to fit itself to the text.
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    xml = new XMLSerializer().serializeToString(host.firstElementChild!)
  } finally {
    root.unmount()
    host.remove()
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${f.width}" height="${f.height}" viewBox="0 0 ${f.width} ${f.height}">` +
    `<foreignObject x="0" y="0" width="100%" height="100%">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="margin:0"><style>${kit.fontCss}*{box-sizing:border-box}</style>${xml}</div>` +
    `</foreignObject></svg>`
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)

  const canvas = document.createElement("canvas")
  canvas.width = f.width
  canvas.height = f.height
  const ctx = canvas.getContext("2d")!
  ctx.drawImage(img, 0, 0)
  // Safari paints a foreignObject's fonts and images a beat late; the second draw settles it.
  await wait(60)
  ctx.clearRect(0, 0, f.width, f.height)
  ctx.drawImage(img, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9))
  if (!blob) throw new Error("The post could not be saved as an image")
  return blob
}

/** The upload limit is 2 MB; a cover over 1.9 MB as PNG goes as JPEG. */
const COVER_PNG_MAX = 1.9 * 1024 * 1024

/** A blog cover as one file to upload: PNG, or JPEG when the PNG is too big. */
export async function renderCover(design: Design): Promise<ExportFile> {
  const base = `${fileBase(design)}-cover`
  const png = await renderPng(design, design.format)
  if (png.size <= COVER_PNG_MAX) return { name: `${base}.png`, blob: png }
  return { name: `${base}.jpg`, blob: await renderPng(design, design.format, 0, "image/jpeg") }
}

export interface ExportFile {
  name: string
  blob: Blob
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export function fileBase(design: Design) {
  // No brand names no brand in the file either.
  const prefix = design.brand === NO_BRAND ? "post" : `rantai-${design.brand}`
  return `${prefix}-${slug(design.name || design.slots.headline || design.template).slice(0, 48) || design.template}`
}

/** Every file of an export: one per format, three per format for a carousel. */
export async function renderFiles(design: Design, formats: string[], onProgress?: (done: number, total: number) => void): Promise<ExportFile[]> {
  const slides = design.slides ? [0, 1, 2] : [0]
  const total = formats.length * slides.length
  const files: ExportFile[] = []
  for (const id of formats) {
    const f = getStudioFormat(id)
    for (const s of slides) {
      const blob = await renderPng(design, id, s)
      const n = design.slides ? `-${s + 1}` : ""
      files.push({ name: `${fileBase(design)}-${f.width}x${f.height}${n}.png`, blob })
      onProgress?.(files.length, total)
    }
  }
  // Two formats can share a size (Instagram 4:5 and Threads): keep the names unique.
  const seen = new Map<string, number>()
  for (const file of files) {
    const n = seen.get(file.name) ?? 0
    seen.set(file.name, n + 1)
    if (n) file.name = file.name.replace(/\.png$/, `-${n + 1}.png`)
  }
  return files
}

export async function zipFiles(files: ExportFile[]): Promise<Blob> {
  const entries = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) })))
  const bytes = zipStore(entries)
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/zip" })
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

/** Whether to hand images to the share sheet (a phone: "Save Image" goes to Photos). */
export function canShareImages(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false
  if (!window.matchMedia("(pointer: coarse)").matches) return false
  try {
    const probe = new File([new Uint8Array([0])], "probe.png", { type: "image/png" })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

/** Opens the share sheet with the files. Must run inside the tap's handler. */
export async function shareFiles(files: ExportFile[], title: string): Promise<"shared" | "cancelled"> {
  const list = files.map((f) => new File([f.blob], f.name, { type: "image/png" }))
  try {
    await navigator.share({ files: list, title })
    return "shared"
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return "cancelled"
    throw err
  }
}
