# Brand promo videos

The four promo videos shown at `/admin/brand/videos` are made here: each video is an HTML page animated on a timeline, captured frame by frame in headless Chrome, with music and sound effects synthesized in code. Nothing is sampled or licensed from elsewhere.

| Page | Output | Format |
| --- | --- | --- |
| `src/agents.html` | `rantai-agents-9x16` | 1080 × 1920, 15 s |
| `src/claw.html` | `rantai-claw-9x16` | 1080 × 1920, 15 s |
| `src/lakehouse.html` | `rantai-lakehouse-16x9` | 1920 × 1080, 20 s |
| `src/rantai.html` | `rantai-company-16x9` | 1920 × 1080, 18 s |

## Render one

Needs Google Chrome, `puppeteer-core` and a static `ffmpeg` binary. Neither is a dependency of this repo.

```sh
cd scripts/brand-video
export FFMPEG=/path/to/ffmpeg PUPPETEER_CORE=/path/to/puppeteer-core/lib/puppeteer/puppeteer-core.js
node render.mjs agents --poster 12.5        # out/agents.silent.mp4, poster and sound cues
node synth.mjs agents                       # out/agents.raw.wav
./master.sh agents rantai-agents-9x16       # loudness to -14 LUFS, mux, plus a -muted copy
```

## Publish

The MP4s are not committed (`public/brand/videos/*.mp4` is git-ignored). They live in the site's Vercel Blob store under `brand/videos/<file>.mp4`; the store's address is `VIDEO_HOST` in `src/lib/brand/videos.ts` (also allowed in the CSP's `media-src` in `next.config.ts`). Uploading again overwrites them at the same URLs:

```sh
BLOB_READ_WRITE_TOKEN=… npx tsx scripts/brand-video/upload.ts path/to/mp4-folder
```

Posters are small and live in `public/brand/videos/posters/` (JPEG for download, WebP for the page).

Open `src/<name>.html` in a browser to preview a page; `?render` is the mode the renderer uses. `out/` is scratch space and is not committed.

## Rules

Same as the brand guide: real product moments only, no invented customers or numbers, full product names, Geist, one colour per brand. Update the facts and captions in `src/lib/brand/videos.ts` and the `brand` messages when a video changes.
