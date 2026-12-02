"use client"

import {
  lazy,
  memo,
  startTransition,
  Suspense,
  use,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"

import { cn } from "@/lib/utils"

// The scenes' code loads with them: the server renders them into the first
// frame, and the browser fetches it only when they come alive.
const AgentsChatScene = lazy(() =>
  import("@/components/platform/agents-chat-scene").then((m) => ({
    default: m.AgentsChatScene,
  }))
)
const ClawTerminalScene = lazy(() =>
  import("@/components/platform/claw-terminal-scene").then((m) => ({
    default: m.ClawTerminalScene,
  }))
)
const LakeDashboardScene = lazy(() =>
  import("@/components/platform/lake-dashboard-scene").then((m) => ({
    default: m.LakeDashboardScene,
  }))
)
const LlmopsFinetuneScene = lazy(() =>
  import("@/components/platform/llmops-finetune-scene").then((m) => ({
    default: m.LlmopsFinetuneScene,
  }))
)

// Hero background: a panorama ring of the four products, each one its real
// interface rebuilt in code (the scenes in components/platform), seen from
// inside a cylinder, with the large ASCII Earth rising in front of it.
//
// The ring's shape is CSS (container units), so the server's HTML already
// draws it: no script is needed for the first frame. The scenes in it stay
// the server's HTML (a still frame) until the visitor first moves, scrolls,
// taps or types, or a few seconds pass, and only then hydrate, each in a
// task of its own, so they add nothing to the work that delays the first
// taps. Once the page is idle a script turns the ring,
// dims the cards toward the sides, mounts a card's scene only while it is
// near the front (in a transition, so it never blocks) and, on screens
// wider than a phone, lets the front one play. Phones keep the scenes still:
// the ring still turns, but no scene re-renders, which keeps them light.

const PRODUCTS = ["lake", "agents", "claw", "llmops"] as const
type Product = (typeof PRODUCTS)[number]
/** Cards around the ring: each product twice, never two alike side by side. */
const CARDS = 8
const STEP = (Math.PI * 2) / CARDS
const productAt = (slot: number): Product => PRODUCTS[slot % PRODUCTS.length]

/**
 * Each scene's base font size, as a share of its card's width, so a big
 * card reads like the app at about its real size; never under 8px.
 */
const SCENE_FONT: Record<Product, string> = {
  agents: "max(1.5cqw, 8px)",
  lake: "max(1.2cqw, 8px)",
  claw: "max(1.25cqw, 8px)",
  llmops: "max(1.2cqw, 8px)",
}

/** Angle of a card from straight ahead, wrapped to [-π, π]. */
function relAngle(rot: number, slot: number) {
  let rel = (rot - slot * STEP) % (Math.PI * 2)
  if (rel > Math.PI) rel -= Math.PI * 2
  if (rel < -Math.PI) rel += Math.PI * 2
  return rel
}
const SHOWN = 1.2 // radians from the front: beyond it a card is turned away
/**
 * How much a card is darkened: none would be 0. Drawn as a black layer's
 * opacity over the card, which the compositor blends on its own, where a
 * brightness filter would repaint the whole scene under it. The light apps
 * (Lakehouse, LLMOps) are darkened more, so the white headline in front of
 * them stays easy to read.
 */
const BASE_DIM: Record<Product, number> = {
  agents: 0.25,
  claw: 0.25,
  lake: 0.45,
  llmops: 0.45,
}
const dimAt = (rel: number, product: Product) =>
  Math.min(0.85, BASE_DIM[product] + Math.min(0.35, Math.abs(rel) * 0.5)).toFixed(2)

/**
 * Resolves on the visitor's first input (or 8 s after load, whichever comes
 * first): the moment the scenes come alive. Marked fulfilled when it does,
 * so `use` reads it at once from then on.
 */
let live: Promise<void> | null = null
function whenLive() {
  if (!live) {
    const p = new Promise<void>((resolve) => {
      const events = ["pointermove", "pointerdown", "keydown", "wheel", "scroll"]
      let timer = 0
      const go = () => {
        events.forEach((e) => window.removeEventListener(e, go))
        window.clearTimeout(timer)
        resolve()
      }
      events.forEach((e) => window.addEventListener(e, go, { passive: true }))
      const later = () => (timer = window.setTimeout(go, 8000))
      if (document.readyState === "complete") later()
      else window.addEventListener("load", later, { once: true })
    })
    p.then(() => {
      ;(p as Promise<void> & { status?: string }).status = "fulfilled"
    })
    live = p
  }
  return live
}

/**
 * Keeps its children as the server rendered them until the scenes come
 * alive. Inside a Suspense boundary during hydration, React leaves that
 * HTML on screen untouched and hydrates it later.
 */
function WhenLive({ children }: Readonly<{ children: ReactNode }>) {
  if (typeof window !== "undefined") use(whenLive())
  return children
}

/**
 * One card's scene in its own Suspense boundary: hydrated when the scenes
 * come alive, as a task of its own. Memoised, so a re-render of the ring
 * never counts as an update to a boundary still waiting to hydrate (React
 * would drop its server HTML).
 */
const LiveScene = memo(function LiveScene({
  product,
  active,
  fade,
}: Readonly<{ product: Product; active: boolean; fade: boolean }>) {
  return (
    <Suspense fallback={null}>
      <WhenLive>
        <div
          className={cn(
            "absolute inset-0",
            // Scenes mounted later, as the ring turns, fade in
            fade && "animate-[scene-in_0.8s_ease-out_both] motion-reduce:animate-none"
          )}
        >
          <Scene product={product} active={active} />
        </div>
      </WhenLive>
    </Suspense>
  )
})

function Scene({ product, active }: Readonly<{ product: Product; active: boolean }>) {
  const props = { active, start: "done", variant: "hero" } as const
  if (product === "agents") return <AgentsChatScene {...props} />
  if (product === "claw") return <ClawTerminalScene {...props} />
  if (product === "lake") return <LakeDashboardScene {...props} />
  return <LlmopsFinetuneScene {...props} />
}

/* ----------------------------- ASCII Earth ----------------------------- */

const ramp = " .,:;-=+*#%@"
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z)
  const fx = x - ix,
    fy = y - iy,
    fz = z - iz
  const u = (v: number) => v * v * (3 - 2 * v)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const c = (dx: number, dy: number, dz: number) =>
    hash(ix + dx, iy + dy, iz + dz)
  return l(
    l(
      l(c(0, 0, 0), c(1, 0, 0), u(fx)),
      l(c(0, 1, 0), c(1, 1, 0), u(fx)),
      u(fy)
    ),
    l(
      l(c(0, 0, 1), c(1, 0, 1), u(fx)),
      l(c(0, 1, 1), c(1, 1, 1), u(fx)),
      u(fy)
    ),
    u(fz)
  )
}

const SCRAMBLE = "@#%*+=-:;.01xX/<>"

/**
 * Everything about the planet that doesn't change frame to frame, worked
 * out once per canvas size: each cell's place on the sphere, its light and
 * rim, and a table of the land noise around every row. The spin only turns
 * the sphere about its vertical axis, so a frame just looks up the land at
 * (longitude + spin), instead of two noise samples per character.
 */
type EarthCache = {
  w: number
  h: number
  dpr: number
  cx: number
  cy: number
  xs: Float32Array
  ys: Float32Array
  rows: Uint16Array
  lon: Float32Array
  shade: Float32Array // 0.25 + light
  rim: Float32Array // rim * 0.9
  land: Float32Array[] // per row, LON samples around the sphere
  rowNy: number[]
  /** Rows of `land` worked out so far: it is filled a few rows a frame. */
  filled: number
}
const CELL = 12
const CW = CELL * 0.62
const LON = 1024
const FONT = `500 ${CELL - 1}px ui-monospace, SFMono-Regular, Menlo, monospace`
const caches = new WeakMap<CanvasRenderingContext2D, EarthCache>()

function earthCache(w: number, h: number, dpr: number): EarthCache {
  const radius = Math.max(w, h) * 0.75
  const cx = w / 2
  // Phones: the panorama is a band above the text, so the planet's top
  // sits just under the cards (64% down), whatever the band's height.
  const cy = w < 640 ? h * 0.64 + radius : h + radius * 0.58
  const xs: number[] = []
  const ys: number[] = []
  const rows: number[] = []
  const lon: number[] = []
  const shade: number[] = []
  const rim: number[] = []
  const rowNy: number[] = []
  for (let y = 0, row = 0; y < h; y += CELL, row++) {
    const ny = (y - cy) / radius
    rowNy.push(ny)
    for (let x = 0; x < w; x += CW) {
      const nx = (x - cx) / radius
      const d2 = nx * nx + ny * ny
      if (d2 > 1) continue
      const nz = Math.sqrt(1 - d2)
      xs.push(x)
      ys.push(y)
      rows.push(row)
      lon.push(Math.atan2(nx, nz))
      shade.push(0.25 + Math.max(0, nx * -0.35 + ny * -0.75 + nz * 0.55))
      rim.push(Math.pow(1 - nz, 3) * 0.9)
    }
  }
  // Land noise around each row that has cells (rx, rz on a circle of
  // radius sqrt(1 - ny²)), sampled at LON longitudes.
  const used = new Set(rows)
  const land = rowNy.map((_, row) => new Float32Array(used.has(row) ? LON : 0))
  return {
    w,
    h,
    dpr,
    cx,
    cy,
    xs: Float32Array.from(xs),
    ys: Float32Array.from(ys),
    rows: Uint16Array.from(rows),
    lon: Float32Array.from(lon),
    shade: Float32Array.from(shade),
    rim: Float32Array.from(rim),
    land,
    rowNy,
    filled: 0,
  }
}

/**
 * Works out the land noise row by row for up to `budget` ms, so building
 * the planet never blocks the page for long. True once every row is done.
 */
function fillLand(c: EarthCache, budget: number) {
  const until = performance.now() + budget
  while (c.filled < c.land.length && performance.now() < until) {
    const t = c.land[c.filled]
    const ny = c.rowNy[c.filled]
    const r = Math.sqrt(Math.max(0, 1 - ny * ny))
    for (let i = 0; i < t.length; i++) {
      const a = (i / LON) * Math.PI * 2
      const rx = r * Math.sin(a)
      const rz = r * Math.cos(a)
      t[i] =
        noise3(rx * 3 + 10, ny * 3, rz * 3) * 0.65 +
        noise3(rx * 7, ny * 7, rz * 7) * 0.35
    }
    c.filled++
  }
  return c.filled === c.land.length
}

function drawEarth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spin: number,
  /** Cursor in canvas pixels, with 0–1 strength (fades in and out). */
  lamp: { x: number; y: number; k: number },
  dpr: number
): boolean {
  let c = caches.get(ctx)
  if (!c || c.w !== w || c.h !== h || c.dpr !== dpr) {
    c = earthCache(w, h, dpr)
    caches.set(ctx, c)
  }
  // Not drawn until the land is ready (a few frames after the first).
  if (!fillLand(c, 6)) return false
  ctx.clearRect(0, 0, w, h)
  const radius = Math.max(w, h) * 0.75
  const { cx, cy } = c
  // Dark body behind the characters, so the ring is hidden by the planet.
  // It fades out past the rim, letting the cards sink softly behind it
  // instead of being cut by a hard edge.
  const outer = radius * 1.1
  const body = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer)
  body.addColorStop(0, "rgba(0,0,0,1)")
  body.addColorStop(0.8 / 1.1, "rgba(0,0,0,1)")
  body.addColorStop(0.95 / 1.1, "rgba(0,0,0,0.8)")
  body.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = body
  ctx.fillRect(0, 0, w, h)

  const buckets: number[][] = ramp.split("").map(() => [])
  // Characters under the cursor: brighter, and some flicker to random glyphs.
  const lit: { x: number; y: number; a: number; c: string }[] = []
  const reach = 150
  const turn = (spin / (Math.PI * 2)) * LON
  for (let k = 0; k < c.xs.length; k++) {
    // Longitude after the spin, as a fractional index into the row's table.
    let f = (c.lon[k] / (Math.PI * 2)) * LON + turn
    f = ((f % LON) + LON) % LON
    const i0 = f | 0
    const t = c.land[c.rows[k]]
    const landV = t[i0] + (t[(i0 + 1) % LON] - t[i0]) * (f - i0)
    const v = Math.min(
      0.999,
      (landV > 0.52 ? 0.55 + landV * 0.5 : 0.12 + landV * 0.15) * c.shade[k] +
        c.rim[k]
    )
    const i = Math.floor(v * ramp.length)
    const x = c.xs[k]
    const y = c.ys[k]
    if (lamp.k > 0) {
      const d = Math.hypot(x - lamp.x, y - lamp.y)
      if (d < reach) {
        const fk = (1 - d / reach) ** 2 * lamp.k
        const ch =
          Math.random() < fk * 0.35
            ? SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]
            : ramp[Math.max(i, 2)]
        lit.push({ x, y, a: Math.min(1, 0.1 + i * 0.06 + fk * 0.8), c: ch })
        continue
      }
    }
    if (i > 0) buckets[i].push(x, y)
  }
  ctx.font = FONT
  ctx.textBaseline = "top"
  buckets.forEach((cells, i) => {
    if (!cells.length) return
    ctx.fillStyle = `rgba(255,255,255,${0.08 + i * 0.06})`
    for (let k = 0; k < cells.length; k += 2)
      ctx.fillText(ramp[i], cells[k], cells[k + 1])
  })
  if (lit.length) {
    for (const l of lit) {
      ctx.fillStyle = `rgba(255,255,255,${l.a})`
      ctx.fillText(l.c, l.x, l.y)
    }
  }
  return true
}

/* ------------------------------ Panorama ------------------------------ */

/**
 * Cards whose scene is mounted: near the front, from a little before the
 * card turns into view (SHOWN), so none pops in.
 */
const nearFront = (rot: number) =>
  Array.from({ length: CARDS }, (_, slot) => Math.abs(relAngle(rot, slot)) < 1.32)
const sameList = (a: boolean[], b: boolean[]) => a.every((v, i) => v === b[i])
const FIRST = nearFront(0)

export function HeroPanorama() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const earthRef = useRef<HTMLCanvasElement>(null)
  // The server draws the ring at rest, the first card in front.
  const [mounted, setMounted] = useState(FIRST)
  const [front, setFront] = useState<number | null>(null)

  useEffect(() => {
    const scene = sceneRef.current
    const ring = ringRef.current
    const stage = ring?.parentElement
    const canvas = earthRef.current
    const ctx = canvas?.getContext("2d")
    if (!scene || !ring || !stage || !canvas || !ctx) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const playScenes = window.matchMedia("(min-width: 640px)").matches
    // A scene's props change only once the scenes are alive: an update to a
    // boundary still waiting to hydrate would make React drop its HTML.
    let alive = false
    void whenLive().then(() => (alive = true))
    const cards = [...ring.querySelectorAll<HTMLElement>("[data-slot]")]
    const shades = cards.map((el) => el.querySelector<HTMLElement>("[data-shade]"))
    let R = 1000
    let frame = 0
    let lastNow = 0
    let lastScroll = window.scrollY
    let boost = 0
    let rot = 0
    let earthSpin = 0
    let dragging = false
    let dragX = 0
    let dragVel = 0
    let tiltX = 0
    let tiltY = 0
    let lampK = 0
    const pointer = { x: -999, y: -999, tx: 0, ty: 0, inside: false }
    let lastEarth = 0
    let earthReady = false
    let visible = false
    // Until the page has loaded and the browser is idle, the panorama is the
    // server's still frame: the spin, the planet and the scenes wait, so they
    // do not compete with the first paint and hydration.
    let waiting = true
    let mountedWas = FIRST
    let frontWas: number | null = null
    // Last values written per card, so styles are only touched on change.
    const shownWas: (boolean | null)[] = cards.map(() => null)
    const shadeWas: string[] = cards.map(() => "")
    let originWas = ""
    let canvasWas = ""

    const measure = () => {
      // The same sizes the CSS works out, for the drag speed.
      const w = scene.clientWidth
      const h = scene.clientHeight
      const cardW = (h * (w < 640 ? 0.44 : 0.68)) / 0.62
      R = Math.max(cardW * 1.4, w * 0.75)
      lastEarth = 0
      canvasWas = ""
    }

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - (lastNow || now)) / 1000)
      lastNow = now
      // Scroll speed briefly speeds up the spin, then it settles.
      const y = window.scrollY
      const speed = Math.abs(y - lastScroll) / Math.max(dt, 0.016)
      lastScroll = y
      boost += (Math.min(1.2, speed / 900) - boost) * 0.08
      if (!reduce) {
        if (!dragging) {
          // Let go of a drag: glide on, then return to the idle drift.
          dragVel *= 0.94
          rot += dragVel
        }
        rot -= dt * (0.035 + boost * 0.25)
        earthSpin += dt * (0.06 + boost * 0.5)
      }
      // Read layout before writing any style.
      const away = Math.max(0, -scene.getBoundingClientRect().top)
      const earthRect = canvas.getBoundingClientRect()
      tiltX += (pointer.tx - tiltX) * 0.06
      tiltY += (pointer.ty - tiltY) * 0.06
      lampK += ((pointer.inside ? 1 : 0) - lampK) * 0.1
      const origin = `${(50 + tiltX * 10).toFixed(1)}% ${(50 + tiltY * 8).toFixed(1)}%`
      if (origin !== originWas) {
        stage.style.perspectiveOrigin = origin
        originWas = origin
      }
      // Parallax as the hero scrolls away, inside the 3D transform (opacity
      // or a separate translate here would flatten the ring). Written as the
      // transform itself, not as custom properties: those are inherited, so
      // changing one would restyle every scene inside the ring each frame.
      ring.style.transform = `translateY(${(away * 0.12).toFixed(1)}px) translateZ(var(--r)) rotateY(${rot.toFixed(4)}rad)`
      const shift = `translate(${(-tiltX * 10).toFixed(1)}px, ${(away * 0.3 - tiltY * 6).toFixed(1)}px)`
      if (shift !== canvasWas) {
        canvas.style.transform = shift
        canvasWas = shift
      }
      // Each card: shown while it faces us, dimmed toward the sides.
      let best: number | null = null
      let bestRel = Infinity
      cards.forEach((el, k) => {
        const rel = relAngle(rot, k)
        const shown = Math.abs(rel) < SHOWN
        if (shownWas[k] !== shown) {
          el.style.visibility = shown ? "visible" : "hidden"
          shownWas[k] = shown
        }
        if (Math.abs(rel) < bestRel) {
          bestRel = Math.abs(rel)
          best = k
        }
        if (!shown) return
        // Dimmed, never desaturated: the products keep their colours, and
        // their logos stay the official ones.
        const shade = dimAt(rel, productAt(k))
        if (shadeWas[k] !== shade && shades[k]) {
          shades[k].style.opacity = shade
          shadeWas[k] = shade
        }
      })
      // Scenes: mounted near the front, and only the front one plays.
      const near = nearFront(rot)
      if (alive && !sameList(near, mountedWas)) {
        mountedWas = near
        startTransition(() => setMounted(near))
      }
      const playing =
        reduce || !playScenes || !alive || bestRel > 0.45 ? null : best
      if (playing !== frontWas) {
        frontWas = playing
        setFront(playing)
      }
      // The planet turns slowly: ~15 fps on its own, ~30 under the cursor.
      if (now - lastEarth > (lampK > 0.01 ? 33 : 66)) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const w = canvas.clientWidth
        const h = canvas.clientHeight
        if (
          canvas.width !== Math.round(w * dpr) ||
          canvas.height !== Math.round(h * dpr)
        ) {
          canvas.width = Math.round(w * dpr)
          canvas.height = Math.round(h * dpr)
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        const drew = drawEarth(
          ctx,
          w,
          h,
          earthSpin,
          {
            x: pointer.x - earthRect.left,
            y: pointer.y - earthRect.top,
            k: reduce ? 0 : lampK,
          },
          dpr
        )
        if (drew) {
          // It rises in once, on its first frame.
          canvas.style.opacity = "1"
          earthReady = true
          lastEarth = now
        }
      }
      // With reduced motion the loop stops once the planet is drawn.
      frame =
        visible && (!reduce || !earthReady) ? requestAnimationFrame(render) : 0
    }

    // Pointer: tilt and lamp follow the cursor; drag spins the panorama.
    const card = scene.closest<HTMLElement>(".dark") ?? scene
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = card.getBoundingClientRect()
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
      pointer.inside = true
      if (dragging) {
        const dx = e.clientX - dragX
        dragX = e.clientX
        const step = (dx / Math.max(1, R)) * 1.2
        rot += step
        dragVel = step
      }
    }
    const onLeave = () => {
      pointer.inside = false
      pointer.tx = 0
      pointer.ty = 0
      dragging = false
      card.style.cursor = ""
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return
      if ((e.target as HTMLElement).closest("a,button,input,textarea")) return
      dragging = true
      dragX = e.clientX
      dragVel = 0
      card.style.cursor = "grabbing"
      card.style.userSelect = "none"
    }
    const onUp = () => {
      dragging = false
      card.style.cursor = ""
      card.style.userSelect = ""
    }

    const ro = new ResizeObserver(() => {
      measure()
      if (!waiting && !frame) frame = requestAnimationFrame(render)
    })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !waiting && !frame) frame = requestAnimationFrame(render)
    })
    let idle = 0
    const wake = () => {
      waiting = false
      measure()
      ro.observe(scene)
      io.observe(scene)
      if (!reduce) {
        card.addEventListener("pointermove", onMove)
        card.addEventListener("pointerleave", onLeave)
        card.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
      }
      // With reduced motion this draws the planet once and stops.
      frame = requestAnimationFrame(render)
    }
    const afterLoad = () => {
      // Safari has no requestIdleCallback: a short timeout instead.
      idle =
        typeof window.requestIdleCallback === "function"
          ? window.requestIdleCallback(wake, { timeout: 2500 })
          : (setTimeout(wake, 600) as unknown as number)
    }
    if (document.readyState === "complete") afterLoad()
    else window.addEventListener("load", afterLoad, { once: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("load", afterLoad)
      if (typeof window.cancelIdleCallback === "function")
        window.cancelIdleCallback(idle)
      clearTimeout(idle)
      ro.disconnect()
      io.disconnect()
      card.removeEventListener("pointermove", onMove)
      card.removeEventListener("pointerleave", onLeave)
      card.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
    }
  }, [])

  return (
    <div
      ref={sceneRef}
      aria-hidden="true"
      className="absolute inset-0 -z-10 overflow-hidden [container-type:size]"
    >
      {/* The ring's size, in the hero's own units: the front card runs from
          near the top down to the buttons (68% of the hero); on phones it is
          shorter, so the headline below keeps a calm background. The camera
          sits at the ring's centre: the perspective equals the radius. */}
      <div className="absolute inset-0 [--card-h:44cqh] [--card-w:calc(var(--card-h)/0.62)] [--r:max(calc(var(--card-w)*1.4),75cqw)] [perspective:var(--r)] sm:[--card-h:68cqh]">
        <div
          ref={ringRef}
          className="absolute top-[34cqh] left-1/2 [transform-style:preserve-3d] [transform:translateZ(var(--r))] sm:top-[43cqh]"
        >
          {Array.from({ length: CARDS }, (_, slot) => {
            const product = productAt(slot)
            const rel = relAngle(0, slot)
            const shown = Math.abs(rel) < SHOWN
            const style = {
              width: "var(--card-w)",
              height: "var(--card-h)",
              marginLeft: "calc(var(--card-w) / -2)",
              marginTop: "calc(var(--card-h) / -2)",
              transform: `rotateY(${(-slot * STEP).toFixed(4)}rad) translateZ(calc(var(--r) * -1))`,
              visibility: shown ? "visible" : "hidden",
              "--scene-fs": SCENE_FONT[product],
            } as CSSProperties
            return (
              <div
                key={slot}
                data-slot={slot}
                className="absolute top-0 left-0 overflow-hidden rounded-[14px] bg-neutral-900 [backface-visibility:hidden]"
                style={style}
              >
                {/* The card is the scene's container: its fonts follow it */}
                <div className="absolute inset-0 [container-type:inline-size]">
                  {mounted[slot] && (
                    <LiveScene
                      product={product}
                      active={front === slot}
                      fade={!FIRST[slot]}
                    />
                  )}
                </div>
                <div
                  data-shade
                  className="absolute inset-0 bg-black will-change-[opacity]"
                  style={{ opacity: shown ? dimAt(rel, product) : 1 }}
                />
              </div>
            )
          })}
        </div>
      </div>
      {/* Phones: the ring sits above the text, a step darker */}
      <div className="absolute inset-0 bg-black/45 sm:hidden" />
      <canvas
        ref={earthRef}
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-[1.2s] ease-out motion-reduce:transition-none"
      />
      {/* Shade behind the headline and copy (on phones the text sits below
          the panorama, so it needs none) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_44%_30%_at_50%_58%,rgb(0_0_0/0.85),transparent)] max-sm:hidden" />
      <div className="absolute inset-x-0 top-0 h-[12%] bg-gradient-to-b from-black to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[12%] bg-gradient-to-t from-black/80 to-transparent" />
      {/* Quiet patch behind the partner logos */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_42%_14%_at_50%_90%,rgb(0_0_0/0.95)_40%,transparent)] max-sm:hidden" />
    </div>
  )
}
