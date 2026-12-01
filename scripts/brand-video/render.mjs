// Renders one promo page to an MP4, frame by frame, in headless Chrome.
//
//   node render.mjs <name> [--stills 1,3.5,7] [--poster 12.5] [--crf 20] [--no-video]
//
// Each frame: window.seek(t), capture a PNG, pipe it into ffmpeg (libx264,
// yuv420p, BT.709). Nothing is written to disk but the MP4, the poster, the
// stills (scratchpad) and the sound cues (out/<name>.cues.json).
import http from "node:http"
import fs from "node:fs"
import path from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const PUPPETEER = process.env.PUPPETEER_CORE ?? "puppeteer-core"
const FFMPEG = process.env.FFMPEG
const SCRATCH = process.env.SCRATCH || "/tmp"
const { default: puppeteer } = await import(PUPPETEER)

const args = process.argv.slice(2)
const name = args[0]
const opt = (k, d) => {
  const i = args.indexOf(k)
  return i >= 0 ? args[i + 1] : d
}
const flag = (k) => args.includes(k)
const crf = opt("--crf", "20")
const stills = (opt("--stills", "") || "").split(",").filter(Boolean).map(Number)
const posterAt = opt("--poster", null)
const outName = opt("--out", name)

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" }
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname))
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" })
  fs.createReadStream(p).pipe(res)
})
await new Promise((r) => server.listen(0, "127.0.0.1", r))
const port = server.address().port

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none", "--disable-lcd-text", "--mute-audio"],
})
try {
  const page = await browser.newPage()
  await page.goto(`http://127.0.0.1:${port}/src/${name}.html?render`, { waitUntil: "load" })
  await page.evaluate(() => window.ready)
  const { width, height, duration, fps, cues } = await page.evaluate(() => ({ ...window.SIZE, duration: window.DURATION, fps: window.FPS, cues: window.CUES }))
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.evaluate(() => window.ready)
  fs.mkdirSync(path.join(ROOT, "out"), { recursive: true })
  fs.writeFileSync(path.join(ROOT, "out", `${outName}.cues.json`), JSON.stringify({ duration, fps, cues }, null, 1))
  const cdp = await page.createCDPSession()
  const shot = async (t) => {
    await page.evaluate((t) => window.seek(t), t)
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, captureBeyondViewport: false })
    return Buffer.from(data, "base64")
  }
  const stillDir = path.join(SCRATCH, "stills", outName)
  if (stills.length) fs.mkdirSync(stillDir, { recursive: true })
  for (const t of stills) fs.writeFileSync(path.join(stillDir, `${t.toFixed(2).padStart(5, "0")}.png`), await shot(t))
  if (posterAt != null) {
    fs.mkdirSync(path.join(ROOT, "posters"), { recursive: true })
    fs.writeFileSync(path.join(ROOT, "posters", `${outName}.png`), await shot(Number(posterAt)))
  }
  if (!flag("--no-video")) {
    const out = path.join(ROOT, "out", `${outName}.silent.mp4`)
    const ff = spawn(FFMPEG, [
      "-y", "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-",
      "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", crf, "-profile:v", "high", "-tune", "animation",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-movflags", "+faststart", "-an", out,
    ], { stdio: ["pipe", "inherit", "inherit"] })
    const total = Math.round(duration * fps)
    const t0 = Date.now()
    for (let i = 0; i < total; i++) {
      const buf = await shot(i / fps)
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r))
      if (i % 60 === 0) console.log(`${outName}: frame ${i}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`)
    }
    ff.stdin.end()
    await new Promise((r, j) => ff.on("close", (c) => (c === 0 ? r() : j(new Error("ffmpeg " + c)))))
    console.log(`${outName}: done ${out} ${(fs.statSync(out).size / 1e6).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(0)}s`)
  }
} finally {
  await browser.close()
  server.close()
}
