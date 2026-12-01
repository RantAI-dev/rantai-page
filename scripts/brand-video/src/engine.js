/*
 * Promo video engine. Every page is a pure function of time: `render(t)`
 * sets every style from t, so `seek(t)` can be called for any frame in any
 * order and the renderer captures frame-perfect stills. Nothing runs on the
 * wall clock except the preview loop (opened without ?render).
 *
 * A page calls V.boot({ width, height, duration, render, cues }).
 * `cues` are the sound events ({ t, type, ... }) the audio synth reads, so
 * picture and sound share one timeline.
 */
(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const lerp = (a, b, t) => a + (b - a) * t
  const ease = {
    linear: (t) => t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    in: (t) => t * t * t,
    inQuad: (t) => t * t,
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutQuint: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
    // A small, soft overshoot for things that land (cards, pills).
    back: (t) => {
      const c1 = 1.2
      const c3 = c1 + 1
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
    },
  }
  /** Progress of t through [a, b], eased. */
  const p = (t, a, b, e = ease.out) => e(clamp((t - a) / (b - a)))
  /** In over [a, a+d], out over [b, b+d2]: 0..1..0. */
  const life = (t, a, d, b, d2, eIn = ease.out, eOut = ease.inOut) =>
    Math.min(p(t, a, a + d, eIn), 1 - p(t, b, b + d2, eOut))

  const $ = (s, root = document) => root.querySelector(s)
  const $$ = (s, root = document) => [...root.querySelectorAll(s)]
  const css = (el, o) => {
    if (!el) return
    for (const k in o) {
      const v = o[k]
      if (k.startsWith("--")) el.style.setProperty(k, v)
      else el.style[k] = v
    }
  }
  /** Characters of `text` typed by time t, starting at a, chars per second. */
  const typed = (text, t, a, cps) => text.slice(0, Math.floor(clamp((t - a) * cps, 0, text.length)))
  /** Deterministic pseudo-random in [0,1) from an integer seed. */
  const rand = (i) => {
    let x = Math.sin(i * 127.1 + 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  const fmt = (n) => Math.round(n).toLocaleString("en-US")

  /**
   * A headline that swaps between lines: the old line rises and fades,
   * the new one comes up from under a mask. `lines` = [{ t, text }].
   */
  function swapper(el, lines, opts = {}) {
    const rise = opts.rise ?? 0.42
    const leave = opts.leave ?? 0.3
    const dist = opts.dist ?? 0.55 // in em
    const gap = opts.gap ?? 0.14 // the new line waits for the old one to clear
    el.classList.add("swap")
    const spans = lines.map((l) => {
      const s = document.createElement("span")
      s.className = "swap-line"
      s.innerHTML = l.text
      el.appendChild(s)
      return s
    })
    return (t) => {
      lines.forEach((l, i) => {
        const next = lines[i + 1]
        const end = l.end ?? (next ? next.t : Infinity)
        const a = p(t, l.t + (i ? gap : 0), l.t + (i ? gap : 0) + rise, ease.outQuint)
        const b = p(t, end, end + leave, ease.inOut)
        const s = spans[i]
        if (a <= 0 || b >= 1) {
          s.style.visibility = "hidden"
          return
        }
        s.style.visibility = "visible"
        const y = (1 - a) * dist - b * dist * 0.6
        css(s, {
          transform: `translateY(${y}em)`,
          opacity: String(Math.min(a * 1.4, 1) * (1 - b)),
        })
      })
    }
  }

  function loadImages() {
    return Promise.all(
      $$("img").map((img) => (img.complete && img.naturalWidth ? null : new Promise((r) => {
        img.onload = img.onerror = r
      })))
    )
  }

  function boot({ width, height, duration, fps = 30, render, cues = [], fonts = [] }) {
    const params = new URLSearchParams(location.search)
    const rendering = params.has("render")
    const stage = $("#stage")
    css(stage, { width: width + "px", height: height + "px" })
    window.DURATION = duration
    window.FPS = fps
    window.SIZE = { width, height }
    window.CUES = cues.slice().sort((a, b) => a.t - b.t)
    window.seek = (t) => {
      render(t)
      return true
    }
    const fontLoads = ["400 40px Geist", "500 40px Geist", "600 40px Geist", "400 30px 'Geist Mono'", ...fonts].map((f) =>
      document.fonts.load(f)
    )
    window.ready = Promise.all([...fontLoads, document.fonts.ready, loadImages()]).then(() => {
      render(0)
      return true
    })
    if (rendering) {
      document.documentElement.classList.add("rendering")
      return
    }
    // Preview: fit the stage in the window and loop on the clock.
    const fit = () => {
      const s = Math.min(innerWidth / width, innerHeight / height)
      css(stage, { transform: `scale(${s})`, transformOrigin: "0 0" })
    }
    fit()
    addEventListener("resize", fit)
    const t0 = performance.now()
    const at = params.get("t")
    window.ready.then(() => {
      if (at != null) return render(Number(at))
      const loop = () => {
        render(((performance.now() - t0) / 1000) % duration)
        requestAnimationFrame(loop)
      }
      loop()
    })
  }

  window.V = { clamp, lerp, ease, p, life, $, $$, css, typed, rand, fmt, swapper, boot }
})()
