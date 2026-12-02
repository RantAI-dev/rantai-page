import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Post } from "@/components/admin/studio/post"
import {
  FRAMES,
  FRAME_RATIO,
  coverScale,
  cropForFrame,
  defaultCrop,
  flipped,
  imageLayout,
  maxRect,
  moved,
  rotated,
  viewAspect,
  viewportFor,
  withRatio,
  withZoom,
  zoomOf,
  type ImageCrop,
} from "@/lib/brand/studio/image"
import { designSchema, fromStored, newDesign, toStored } from "@/lib/brand/studio/templates"

const close = (a: ImageCrop, b: ImageCrop) => {
  for (const k of ["x", "y", "w", "h", "ratio"] as const) expect(a[k], k).toBeCloseTo(b[k], 5)
  expect([a.rotate, a.flipX, a.flipY]).toEqual([b.rotate, b.flipX, b.flipY])
}

describe("image crop math", () => {
  const wide = defaultCrop(2, "browser") // a 2:1 screenshot

  it("starts with the frame's shape, as large as it goes, from the top left", () => {
    expect(wide.h).toBe(1)
    expect(wide.x).toBe(0)
    expect(wide.y).toBe(0)
    expect((wide.w * 2) / wide.h).toBeCloseTo(FRAME_RATIO.browser, 5)
    expect(viewAspect(wide)).toBeCloseTo(2, 5)
    // A phone keeps the middle of a picture wider than its screen.
    const phone = defaultCrop(0.5, "phone")
    expect(phone.h).toBe(1)
    expect(phone.x).toBeCloseTo((1 - phone.w) / 2, 5)
    expect(phone.ratio).toBeCloseTo(9 / 19.5, 5)
    expect(defaultCrop(9 / 19.5, "phone").x).toBeCloseTo(0, 5)
  })

  it("turns four times back to where it was, and left undoes right", () => {
    const c = { ...moved(withZoom(wide, 2), 0.1, 0.2), flipX: true }
    close(rotated(rotated(rotated(rotated(c, 1), 1), 1), 1), c)
    close(rotated(rotated(c, 1), -1), c)
    const r = rotated(c, 1)
    expect(r.rotate).toBe(90)
    expect(r.ratio).toBeCloseTo(1 / c.ratio, 5)
    expect(viewAspect(r)).toBeCloseTo(1 / viewAspect(c), 5)
    // A flipped picture turned: the flip moves to the other axis.
    expect([r.flipX, r.flipY]).toEqual([false, true])
  })

  it("mirrors the crop with a flip, and two flips cancel", () => {
    const c = moved(withZoom(wide, 3), 0.05, 0.1)
    const f = flipped(c, "x")
    expect(f.x).toBeCloseTo(1 - c.x - c.w, 5)
    close(flipped(f, "x"), c)
    close(flipped(flipped(c, "y"), "y"), c)
  })

  it("zooms about the centre within the picture and reads the zoom back", () => {
    const z = withZoom(wide, 2.5)
    expect(zoomOf(z)).toBeCloseTo(2.5, 5)
    expect(z.x + z.w / 2).toBeCloseTo(wide.x + wide.w / 2, 5)
    expect(zoomOf(withZoom(wide, 99))).toBeCloseTo(8, 5)
    expect(zoomOf(withZoom(wide, 0.2))).toBeCloseTo(1, 5)
  })

  it("keeps every move inside the picture", () => {
    const m = moved(withZoom(wide, 2), 5, -5)
    expect(m.x + m.w).toBeCloseTo(1, 5)
    expect(m.y).toBe(0)
  })

  it("changes the shape around the same centre, inside the picture", () => {
    const sq = withRatio(withZoom(wide, 2), 1, "1:1")
    expect((sq.w * viewAspect(sq)) / sq.h).toBeCloseTo(1, 5)
    expect(sq.aspect).toBe("1:1")
    expect(sq.x).toBeGreaterThanOrEqual(0)
    expect(sq.x + sq.w).toBeLessThanOrEqual(1 + 1e-6)
    const max = maxRect(2, 1)
    expect(max).toEqual({ w: 0.5, h: 1 })
  })

  it("takes the phone's shape in a phone, and keeps a chosen shape elsewhere", () => {
    const sq = withRatio(wide, 1, "1:1")
    expect(cropForFrame(sq, "phone")!.ratio).toBeCloseTo(FRAME_RATIO.phone, 5)
    expect(cropForFrame(sq, "card")!.ratio).toBeCloseTo(1, 5)
    expect(cropForFrame(wide, "card")!.ratio).toBeCloseTo(FRAME_RATIO.card, 5)
    expect(cropForFrame(null, "phone")).toBeNull()
  })

  it("covers the box when straightened, and lays the picture out to fill the crop", () => {
    expect(coverScale(0, 1.6)).toBe(1)
    expect(coverScale(10, 1.6)).toBeGreaterThan(1)
    const c = { ...withZoom(wide, 2), x: 0.25, y: 0.25 }
    const L = imageLayout(c, 900, 560)
    expect(L.layer.width * c.w).toBeCloseTo(900, 5)
    expect(L.layer.left).toBeCloseTo(-0.25 * L.layer.width, 5)
    const t = imageLayout(rotated(c, 1), 560, 900)
    expect(t.image.width).toBeCloseTo(t.layer.height, 5)
    expect(t.transform).toContain("rotate(90deg)")
  })

  it("gives every frame a box of about the same area", () => {
    for (const f of FRAMES) {
      const v = viewportFor(f, FRAME_RATIO[f])
      expect(v.w / v.h).toBeCloseTo(FRAME_RATIO[f], 5)
      expect(v.w).toBeLessThanOrEqual(900)
    }
  })
})

describe("image settings in a saved design", () => {
  const img = "https://abc.public.blob.vercel-storage.com/brand/uploads/1-a.webp"
  const base = () => {
    const d = newDesign("product", "agents", "instagram-portrait", {})
    d.style = { ...d.style, visual: "upload", image: img }
    return d
  }

  it("reads designs saved before frames and crops as a browser window with the whole picture", () => {
    const d = base()
    const { frame: _f, crop: _c, ...older } = d.style
    void _f
    void _c
    const parsed = designSchema.parse({ ...d, style: older })
    expect(parsed.style.frame).toBe("browser")
    expect(parsed.style.crop).toBeNull()
    const row = { id: "x", ...toStored(parsed), style: older as typeof d.style }
    expect(fromStored(row).style.frame).toBe("browser")
    expect(fromStored(row).style.crop).toBeNull()
  })

  it("round-trips a frame and a turned, flipped, straightened crop", () => {
    const d = base()
    d.style.frame = "phone"
    d.style.crop = { ...rotated(cropForFrame(defaultCrop(1.5, "browser"), "phone")!, 1), straighten: -4.5 }
    d.style.crop = cropForFrame(d.style.crop, "phone")
    const parsed = designSchema.parse({ ...d, name: "Shot" })
    expect(fromStored({ id: d.id, ...toStored(parsed) }).style).toEqual(d.style)
  })

  it("rejects a crop past the picture, a big straighten, a shape a phone can't take, and an unknown frame", () => {
    const d = base()
    const c = defaultCrop(1.5, "browser")
    expect(designSchema.safeParse({ ...d, style: { ...d.style, crop: { ...c, x: 0.6, w: 0.6 } } }).success).toBe(false)
    expect(designSchema.safeParse({ ...d, style: { ...d.style, crop: { ...c, straighten: 30 } } }).success).toBe(false)
    expect(designSchema.safeParse({ ...d, style: { ...d.style, frame: "phone", crop: withRatio(c, 1, "1:1") } }).success).toBe(false)
    expect(designSchema.safeParse({ ...d, style: { ...d.style, frame: "tv" } }).success).toBe(false)
    expect(designSchema.safeParse({ ...d, style: { ...d.style, crop: { ...c, rotate: 45 } } }).success).toBe(false)
  })

  it("draws every frame with inline styles only, the picture turned as stored", () => {
    for (const frame of FRAMES) {
      const d = base()
      d.style.frame = frame
      d.style.crop = cropForFrame(rotated(defaultCrop(1.5, "browser"), 1), frame)
      const html = renderToStaticMarkup(createElement(Post, { design: d, mode: "px" }))
      expect(html, frame).not.toMatch(/\sclass=/)
      expect(html, frame).toContain("rotate(90deg)")
      expect(html, frame).toContain(img)
    }
  })
})
