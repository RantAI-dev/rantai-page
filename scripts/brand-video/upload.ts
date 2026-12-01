/**
 * Uploads the rendered promo videos to the site's Vercel Blob store and
 * prints their URLs, ready to paste into src/lib/brand/videos.ts.
 *
 *   BLOB_READ_WRITE_TOKEN=… npx tsx scripts/brand-video/upload.ts [dir]
 *
 * `dir` holds the MP4s (default: public/brand/videos). The token is read
 * from the environment only; it is never printed or logged.
 */
import { readFile } from "node:fs/promises"
import path from "node:path"

import { put } from "@vercel/blob"

import { BRAND_VIDEOS } from "../../src/lib/brand/videos"

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error("Set BLOB_READ_WRITE_TOKEN first.")
    process.exit(1)
  }
  const dir = path.resolve(process.argv[2] ?? path.join(__dirname, "../../public/brand/videos"))
  const urls: Record<string, string> = {}
  for (const video of BRAND_VIDEOS)
    for (const name of [`${video.file}.mp4`, `${video.file}-muted.mp4`]) {
      const body = await readFile(path.join(dir, name))
      const blob = await put(`brand/videos/${name}`, body, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "video/mp4",
      })
      urls[name] = blob.url
    }
  // Only the public URLs, as a snippet for videos.ts.
  console.log("// Paste into src/lib/brand/videos.ts")
  console.log(`export const VIDEO_URLS: Record<string, string> = ${JSON.stringify(urls, null, 2)}`)
}

main().catch((error: unknown) => {
  // The SDK's errors do not contain the token, but print the message only.
  console.error(error instanceof Error ? error.message : "Upload failed")
  process.exit(1)
})
