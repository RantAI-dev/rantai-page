/**
 * The brand promo videos: one manifest. Made in scripts/brand-video/; the
 * MP4s are not committed (they go to the site's Vercel Blob store, see
 * scripts/brand-video/upload.ts). Posters are small files in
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

// TODO: replace with Vercel Blob URLs after upload (scripts/brand-video/upload.ts
// prints them). Until then the files are served from public/brand/videos/,
// which is git-ignored for MP4s.
const VIDEO_BASE = "/brand/videos"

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

/** 1440497 → "1.4 MB". */
export const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`
