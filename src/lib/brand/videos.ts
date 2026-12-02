/**
 * The brand promo videos: one manifest. Made in scripts/brand-video/; the
 * MP4s live in the site's Vercel Blob store (scripts/brand-video/upload.ts),
 * not in git. Posters are small files in
 * public/brand/videos/posters/. Titles, descriptions and captions live in
 * the `brand` messages (videos.items.<id>.*), in English and Indonesian.
 */

import type { BrandId } from "./tokens"

export interface BrandVideo {
  id: string
  brand: BrandId
  width: number
  height: number
  seconds: number
  /** File name without extension, e.g. "rantai-agents-9x16". */
  file: string
  /** With the original sound. */
  src: string
  /** The same video without sound, for adding your own music. */
  srcMuted: string
  /** Full-size poster frame, JPEG. */
  poster: string
  /** Small poster for the page, WebP. */
  posterSmall: string
  /** File sizes in bytes, for the labels. */
  bytes: { src: number; muted: number }
}

/** The site's Vercel Blob store, where scripts/brand-video/upload.ts puts the
 * MP4s. Its host is allowed in the media-src of the CSP (next.config.ts). */
export const VIDEO_HOST = "https://r3djfhutjr8af8rp.public.blob.vercel-storage.com"
const VIDEO_BASE = `${VIDEO_HOST}/brand/videos`

const v = (id: string, file: string, poster: string, brand: BrandId, width: number, height: number, seconds: number, bytes: [number, number]): BrandVideo => ({
  id,
  brand,
  width,
  height,
  seconds,
  file,
  src: `${VIDEO_BASE}/${file}.mp4`,
  srcMuted: `${VIDEO_BASE}/${file}-muted.mp4`,
  poster: `/brand/videos/posters/${poster}.jpg`,
  posterSmall: `/brand/videos/posters/${poster}.webp`,
  bytes: { src: bytes[0], muted: bytes[1] },
})

export const BRAND_VIDEOS: readonly BrandVideo[] = [
  v("agents", "rantai-agents-9x16", "agents", "agents", 1080, 1920, 15, [1_440_497, 1_116_660]),
  v("claw", "rantai-claw-9x16", "claw", "claw", 1080, 1920, 15, [1_334_405, 1_011_469]),
  v("lakehouse", "rantai-lakehouse-16x9", "lakehouse", "lakehouse", 1920, 1080, 20, [2_707_057, 2_289_570]),
  v("rantai", "rantai-company-16x9", "rantai", "rantai", 1920, 1080, 18, [1_960_082, 1_568_388]),
]

/** "9:16" or "16:9". */
export const videoRatio = (video: BrandVideo) => (video.width < video.height ? "9:16" : "16:9")

/** A link that downloads the file: Vercel Blob answers `?download=1` with
 * Content-Disposition: attachment, since browsers ignore the `download`
 * attribute on another origin. The <video> uses the plain URL. */
export const downloadUrl = (url: string) => (url.startsWith("https://") ? `${url}?download=1` : url)

/** 1440497 → "1.4 MB". */
export const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`
