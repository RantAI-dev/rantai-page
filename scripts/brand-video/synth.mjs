// Original music and UI sounds for the promo videos, synthesized in code.
//
//   node synth.mjs <name>      -> out/<name>.raw.wav (48 kHz stereo float)
//
// Deterministic: the same input gives the same file. The music follows each
// brand's tempo and bar grid (the pages are timed to it), and the sound
// effects come from out/<name>.cues.json, which the renderer exported from the
// page's own timeline, so every click lands on the frame it belongs to.
// Nothing sampled: oscillators, noise, filters, a delay and a reverb.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const name = process.argv[2]
const { duration, cues } = JSON.parse(fs.readFileSync(path.join(ROOT, "out", `${name}.cues.json`), "utf8"))
const SR = 48000
const N = Math.ceil(duration * SR)
const TAU = Math.PI * 2

// Buses: music (dry + send), sfx (dry + send). Stereo.
const bus = () => [new Float32Array(N), new Float32Array(N)]
const music = bus(), musicSend = bus(), sfx = bus(), sfxSend = bus()

let seed = 12345
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)
const dbg = (db) => Math.pow(10, db / 20)

/** Topology-preserving state variable filter (per voice). */
function svf() {
  let ic1 = 0, ic2 = 0
  return (x, fc, q = 0.7) => {
    const g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR)
    const k = 1 / q
    const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2
    const v3 = x - ic2
    const v1 = a1 * ic1 + a2 * v3
    const v2 = ic2 + a2 * ic1 + a3 * v3
    ic1 = 2 * v1 - ic1
    ic2 = 2 * v2 - ic2
    return { lp: v2, bp: v1, hp: x - k * v1 - v2 }
  }
}
const polyblep = (t, dt) => {
  if (t < dt) { t /= dt; return t + t - t * t - 1 }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1 }
  return 0
}
/** Write a mono voice into a stereo bus with pan and a reverb send. */
function put(dry, send, i, v, pan, sendAmt) {
  if (i < 0 || i >= N) return
  const l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4)
  dry[0][i] += v * l; dry[1][i] += v * r
  send[0][i] += v * l * sendAmt; send[1][i] += v * r * sendAmt
}

/* ---------------- Instruments ---------------- */

/** Warm pad: three detuned saws through a low-pass, slow attack. */
function pad(notes, t0, dur, { gain = 0.05, cut = 900, cutEnd, att = 0.8, rel = 1.6, send = 0.5, bright = 0 } = {}) {
  for (let ni = 0; ni < notes.length; ni++) {
    const f0 = mtof(notes[ni])
    for (let d = 0; d < 3; d++) {
      const f = f0 * Math.pow(2, ((d - 1) * 7) / 1200)
      const flt = svf()
      let ph = rnd()
      const pan = ((ni / Math.max(1, notes.length - 1)) * 2 - 1) * 0.5 + (d - 1) * 0.15
      const start = Math.floor(t0 * SR), len = Math.floor((dur + rel) * SR)
      for (let k = 0; k < len; k++) {
        const t = k / SR
        const env = Math.min(1, t / att) * (t > dur ? Math.exp(-(t - dur) / (rel / 4)) : 1)
        if (env < 1e-5 && t > dur) break
        const dt = f / SR
        ph += dt; if (ph >= 1) ph -= 1
        const saw = 2 * ph - 1 - polyblep(ph, dt)
        const c = (cutEnd ? cut + (cutEnd - cut) * Math.min(1, t / dur) : cut) * (1 + 0.08 * Math.sin(TAU * 0.13 * t + ni))
        const y = flt(saw, c + bright * 400, 0.6).lp
        put(music, musicSend, start + k, y * env * gain / Math.sqrt(notes.length), pan, send)
      }
    }
  }
}

/** Soft FM keys (a Rhodes-like pluck). ratio 1 = warm, 3.5 = bell. */
function keys(note, t0, { gain = 0.12, ratio = 1, index = 1.6, decay = 0.6, len = 1.6, pan = 0, send = 0.35, out = music, outSend = musicSend, trem = 0 } = {}) {
  const f = mtof(note)
  const start = Math.floor(t0 * SR), n = Math.floor(len * SR)
  for (let k = 0; k < n; k++) {
    const t = k / SR
    const env = Math.min(1, t / 0.004) * Math.exp(-t / decay)
    const idx = index * Math.exp(-t / (decay * 0.35))
    const m = Math.sin(TAU * f * ratio * t) * idx
    let v = Math.sin(TAU * f * t + m) * env
    v += 0.25 * Math.sin(TAU * f * 2 * t) * env * Math.exp(-t / (decay * 0.3))
    if (trem) v *= 1 - trem * (0.5 + 0.5 * Math.sin(TAU * 5.2 * t))
    const fade = k > n - 2400 ? (n - k) / 2400 : 1
    put(out, outSend, start + k, v * gain * fade, pan, send)
  }
}

/** Sine bass with a little second harmonic. */
function bass(note, t0, dur, { gain = 0.16 } = {}) {
  const f = mtof(note)
  // Long notes get a long tail, so a held bass never stops on a cliff.
  const rel = Math.max(0.05, dur * 0.35)
  const start = Math.floor(t0 * SR), n = Math.floor((dur + rel * 6) * SR)
  for (let k = 0; k < n; k++) {
    const t = k / SR
    const env = Math.min(1, t / 0.01) * Math.exp(-Math.min(t, dur) / (dur * 2.5)) * (t > dur ? Math.exp(-(t - dur) / rel) : 1)
    const v = (Math.sin(TAU * f * t) + 0.18 * Math.sin(TAU * 2 * f * t)) * env
    put(music, musicSend, start + k, v * gain * 0.55, 0, 0.05)
  }
}

function kick(t0, { gain = 0.3, out = music, outSend = musicSend } = {}) {
  const start = Math.floor(t0 * SR), n = Math.floor(0.45 * SR)
  let ph = 0
  for (let k = 0; k < n; k++) {
    const t = k / SR
    const f = 45 + 85 * Math.exp(-t / 0.035)
    ph += f / SR
    const env = Math.exp(-t / 0.16) * Math.min(1, t / 0.002)
    put(out, outSend, start + k, Math.sin(TAU * ph) * env * gain * 0.6, 0, 0.02)
  }
}

function noiseHit(t0, { gain = 0.05, hp = 7000, decay = 0.04, len = 0.15, pan = 0, send = 0.1, out = music, outSend = musicSend, bp } = {}) {
  const start = Math.floor(t0 * SR), n = Math.floor(len * SR)
  const flt = svf()
  for (let k = 0; k < n; k++) {
    const t = k / SR
    const x = rnd() * 2 - 1
    const y = bp ? flt(x, bp, 1.2).bp : flt(x, hp, 0.7).hp
    const env = Math.min(1, t / 0.001) * Math.exp(-t / decay)
    put(out, outSend, start + k, y * env * gain, pan, send)
  }
}

/** Filtered noise swept through a band-pass: whooshes, swells, risers. */
function sweep(t0, dur, { gain = 0.06, f0 = 300, f1 = 3000, q = 1.4, shape = "swell", pan = 0, send = 0.4, out = sfx, outSend = sfxSend } = {}) {
  const start = Math.floor(t0 * SR), n = Math.floor(dur * SR)
  const fl = svf(), fr = svf()
  for (let k = 0; k < n; k++) {
    const u = k / n
    const env = shape === "swell" ? Math.sin(Math.PI * Math.pow(u, 0.7)) ** 2 : shape === "rise" ? u * u : Math.exp(-u * 5) * Math.min(1, u * 40)
    const fc = f0 * Math.pow(f1 / f0, shape === "fall" ? 1 - u : u)
    const a = fl(rnd() * 2 - 1, fc, q).bp, b = fr(rnd() * 2 - 1, fc * 1.03, q).bp
    const p = pan + (u - 0.5) * 0.6
    const L = Math.cos((p + 1) * Math.PI / 4), R = Math.sin((p + 1) * Math.PI / 4)
    const i = start + k
    if (i >= N) break
    out[0][i] += a * env * gain * L; out[1][i] += b * env * gain * R
    outSend[0][i] += a * env * gain * L * send; outSend[1][i] += b * env * gain * R * send
  }
}

/** A tiny pitched blip, for checks and taps. */
function blip(t0, f, { gain = 0.08, decay = 0.05, drop = 0, len = 0.2, pan = 0, send = 0.25, wave = "sine" } = {}) {
  const start = Math.floor(t0 * SR), n = Math.floor(len * SR)
  let ph = 0
  for (let k = 0; k < n; k++) {
    const t = k / SR
    const ff = f * (1 + drop * Math.exp(-t / 0.02))
    ph += ff / SR
    let v = Math.sin(TAU * ph)
    if (wave === "tri") v = 1 - 4 * Math.abs(Math.round(ph - 0.25) - (ph - 0.25))
    const env = Math.min(1, t / 0.0015) * Math.exp(-t / decay)
    put(sfx, sfxSend, start + k, v * env * gain, pan, send)
  }
}

/* ---------------- Sound effects ---------------- */
const SFX = {
  key: (c) => {
    const v = 0.75 + 0.5 * rnd()
    noiseHit(c.t, { gain: 0.05 * v, bp: 2600 + rnd() * 1800, decay: 0.012, len: 0.05, pan: -0.2 + rnd() * 0.4, out: sfx, outSend: sfxSend, send: 0.08 })
    blip(c.t, 160 + rnd() * 30, { gain: 0.035 * v, decay: 0.012, len: 0.04, send: 0.02 })
  },
  softkey: (c) => noiseHit(c.t, { gain: 0.028 * (0.8 + 0.4 * rnd()), bp: 1800 + rnd() * 900, decay: 0.01, len: 0.04, pan: 0.15, out: sfx, outSend: sfxSend, send: 0.05 }),
  enter: (c) => {
    noiseHit(c.t, { gain: 0.07, bp: 1500, decay: 0.02, len: 0.08, out: sfx, outSend: sfxSend, send: 0.1 })
    blip(c.t, 120, { gain: 0.07, decay: 0.03, len: 0.08, drop: 0.6, send: 0.05 })
  },
  tick: (c) => {
    blip(c.t, 1567.98, { gain: 0.05 * (c.gain ?? 1), decay: 0.06, len: 0.3, pan: 0.1, send: 0.35 })
    blip(c.t, 3135.96, { gain: 0.012 * (c.gain ?? 1), decay: 0.03, len: 0.15, send: 0.3 })
  },
  alert: (c) => {
    keys(76, c.t, { gain: 0.07, ratio: 3.5, index: 1.2, decay: 0.35, len: 1.2, out: sfx, outSend: sfxSend, send: 0.45 })
    keys(72, c.t + 0.14, { gain: 0.06, ratio: 3.5, index: 1.2, decay: 0.35, len: 1.2, out: sfx, outSend: sfxSend, send: 0.45 })
  },
  ping: (c) => {
    keys(84, c.t, { gain: 0.07, ratio: 3.5, index: 1.4, decay: 0.45, len: 1.6, pan: 0.15, out: sfx, outSend: sfxSend, send: 0.5 })
    keys(91, c.t + 0.09, { gain: 0.05, ratio: 3.5, index: 1.2, decay: 0.5, len: 1.6, pan: 0.2, out: sfx, outSend: sfxSend, send: 0.5 })
  },
  click: (c) => {
    blip(c.t, 420, { gain: 0.09, decay: 0.018, len: 0.06, drop: 0.5, send: 0.1 })
    noiseHit(c.t, { gain: 0.035, bp: 3200, decay: 0.008, len: 0.03, out: sfx, outSend: sfxSend, send: 0.05 })
  },
  success: (c) => {
    keys(79, c.t, { gain: 0.06, ratio: 2, index: 0.8, decay: 0.4, len: 1.4, pan: -0.1, out: sfx, outSend: sfxSend, send: 0.45 })
    keys(86, c.t + 0.11, { gain: 0.055, ratio: 2, index: 0.8, decay: 0.5, len: 1.6, pan: 0.1, out: sfx, outSend: sfxSend, send: 0.45 })
  },
  send: (c) => {
    sweep(c.t - 0.02, 0.22, { gain: 0.05, f0: 900, f1: 5000, q: 2, shape: "swell", send: 0.2 })
    blip(c.t + 0.12, 1318.5, { gain: 0.035, decay: 0.04, len: 0.15, send: 0.3 })
  },
  whoosh: (c) => sweep(c.t - 0.15, 0.6, { gain: 0.09 * (c.gain ?? 1), f0: 250, f1: 2400, q: 1.1, shape: "swell", send: 0.35 }),
  swell: (c) => sweep(c.t, 0.9, { gain: 0.05 * (c.gain ?? 1), f0: 200, f1: 1200, q: 0.9, shape: "swell", send: 0.6 }),
  endswell: (c) => sweep(c.t - 0.9, 1.1, { gain: 0.06, f0: 300, f1: 6000, q: 0.8, shape: "rise", send: 0.6 }),
  drop: (c) => {
    // A water droplet: a quick upward sine chirp.
    const start = Math.floor(c.t * SR), n = Math.floor(0.12 * SR)
    let ph = 0
    for (let k = 0; k < n; k++) {
      const t = k / SR
      const f = 500 * Math.pow(3, Math.min(1, t / 0.05))
      ph += f / SR
      const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.03)
      put(sfx, sfxSend, start + k, Math.sin(TAU * ph) * env * 0.07, -0.2 + rnd() * 0.4, 0.6)
    }
  },
  thump: (c) => kick(c.t, { gain: 0.22, out: sfx, outSend: sfxSend }),
}

/* ---------------- Music per brand ---------------- */
const ARR = {
  // Calm, confident: D major, 100 BPM, bars of 2.4 s. End card at bar 5.
  agents() {
    const B = 2.4, b = 0.6
    const chords = [[50, 57, 61, 64, 66], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 57, 59, 64], [43, 50, 57, 59, 66]]
    const roots = [38, 35, 31, 33, 31]
    chords.forEach((c, i) => pad(c, i * B, B, { gain: 0.05, cut: 700 + i * 120, att: i ? 0.25 : 1.0, rel: 0.9 }))
    pad([45, 52, 57, 62, 64], 4 * B + 2 * b, 2 * b, { gain: 0.04, cut: 1100, att: 0.3, rel: 0.5 }) // Asus4 lift into the end
    pad([38, 50, 57, 62, 66, 69], 5 * B, 1.6, { gain: 0.06, cut: 1300, cutEnd: 700, att: 0.15, rel: 2.2 })
    roots.forEach((r, i) => { if (i) { bass(r, i * B, 1.0); bass(r, i * B + 2 * b, 0.9, { gain: 0.11 }) } })
    bass(38, 5 * B, 2.0)
    // Arpeggio of chord tones, an octave up, on eighths from beat 2.
    const pat = [0, 2, 1, 3, 2, 4, 3, 2]
    for (let bar = 0; bar < 5; bar++) {
      const c = chords[bar].map((n) => n + 12)
      pat.forEach((pi, k) => {
        const t = bar * B + k * (b / 2)
        if (bar === 0 && k < 2) return
        keys(c[pi], t, { gain: k % 2 ? 0.045 : 0.06, decay: 0.45, len: 1.0, pan: k % 2 ? 0.3 : -0.3, send: 0.3 })
      })
    }
    ;[62, 66, 69, 74].forEach((n, k) => keys(n + 12, 5 * B + k * 0.3, { gain: 0.065, decay: 0.9, len: 2.6, pan: (k - 1.5) * 0.2, send: 0.45 }))
    for (let bar = 1; bar < 5; bar++) {
      kick(bar * B, { gain: 0.16 }); kick(bar * B + 2 * b, { gain: 0.12 })
      for (let k = 0; k < 8; k++) noiseHit(bar * B + k * (b / 2) + b / 4, { gain: 0.012, hp: 8000, decay: 0.03, pan: 0.25 })
    }
    kick(5 * B, { gain: 0.18 })
  },
  // Warm: F major Rhodes, 96 BPM, bars of 2.5 s. End card at bar 5.
  claw() {
    const B = 2.5, b = 0.625
    const chords = [[53, 60, 64, 67, 69], [50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [48, 55, 58, 62, 67], [46, 53, 57, 60, 65]]
    const roots = [41, 38, 34, 36, 34]
    chords.forEach((c, i) => pad(c, i * B, B, { gain: 0.035, cut: 650 + i * 80, att: i ? 0.3 : 1.0, rel: 0.8 }))
    pad([41, 53, 57, 60, 64, 67], 5 * B, 1.4, { gain: 0.05, cut: 1100, cutEnd: 650, att: 0.15, rel: 2.2 })
    // Rhodes comping: chord stabs on beats 1 and the "and" of 2, gentle tremolo.
    for (let bar = 0; bar < 5; bar++) {
      const c = chords[bar]
      ;[0, 1.5, 2.5].forEach((beat, j) => {
        if (bar === 0 && j === 0) return
        c.slice(1).forEach((n, k) => keys(n, bar * B + beat * b + k * 0.008, { gain: 0.032 - j * 0.004, decay: 0.7, len: 1.4, pan: (k - 1.5) * 0.25, send: 0.3, trem: 0.25 }))
      })
      if (bar) { bass(roots[bar], bar * B, 1.0, { gain: 0.14 }); bass(roots[bar] + 7, bar * B + 2.5 * b, 0.5, { gain: 0.09 }) }
    }
    // A small melody on top, answered at the end card.
    const mel = [[1, 0, 72], [1, 1, 74], [1, 2, 76], [2, 0, 77], [2, 2, 76], [3, 0, 74], [3, 1.5, 72], [4, 0, 74], [4, 2, 72]]
    mel.forEach(([bar, beat, n]) => keys(n, bar * B + beat * b, { gain: 0.05, ratio: 1, index: 1.1, decay: 0.55, len: 1.4, pan: 0.15, send: 0.4 }))
    ;[72, 77, 81, 84].forEach((n, k) => keys(n, 5 * B + k * 0.16, { gain: 0.05, decay: 1.0, len: 2.4, pan: (k - 1.5) * 0.2, send: 0.5 }))
    bass(29, 5 * B, 2.2, { gain: 0.15 })
    for (let bar = 1; bar < 5; bar++) {
      kick(bar * B, { gain: 0.13 })
      for (let k = 0; k < 4; k++) noiseHit(bar * B + k * b + b / 2, { gain: 0.012, hp: 6500, decay: 0.05, pan: -0.25 })
    }
  },
  // Deep, watery: D minor ambient, 80 BPM, bars of 3 s, no drums. End card at 16.3 s.
  lakehouse() {
    const B = 3.0
    const chords = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 64], [43, 50, 53, 57, 62], [45, 52, 55, 62, 64], [46, 53, 57, 60, 65]]
    chords.forEach((c, i) => pad(c, i * B, B, { gain: 0.05, cut: 500 + i * 40, att: i ? 0.9 : 1.6, rel: 1.4, send: 0.7 }))
    pad([45, 52, 57, 62, 64], 15.0, 1.3, { gain: 0.045, cut: 700, att: 0.5, rel: 0.6, send: 0.7 })
    pad([38, 50, 57, 62, 64, 66], 16.3, 1.6, { gain: 0.06, cut: 1000, cutEnd: 550, att: 0.25, rel: 2.6, send: 0.8 })
    // A low drone and a slow pulse, like pressure at depth.
    pad([26], 0, 16.3, { gain: 0.05, cut: 200, att: 2.0, rel: 1.5, send: 0.2 })
    for (let bar = 1; bar < 6; bar++) bass(38, bar * B, 0.6, { gain: 0.07 })
    // Bubbles: high bells, sparse, scattered on eighths.
    const scale = [74, 76, 77, 79, 81, 84, 86]
    for (let k = 0; k < 40; k++) {
      const t = 0.75 + k * 0.375
      if (t > 16) break
      if (rnd() < 0.5) continue
      keys(scale[Math.floor(rnd() * scale.length)], t, { gain: 0.028, ratio: 3.5, index: 0.9, decay: 0.4, len: 1.6, pan: rnd() * 1.2 - 0.6, send: 0.8 })
    }
    ;[62, 66, 69, 74, 78].forEach((n, k) => keys(n + 12, 16.3 + k * 0.375, { gain: 0.04, ratio: 3.5, index: 0.8, decay: 1.1, len: 2.4, pan: (k - 2) * 0.2, send: 0.8 }))
    bass(26, 16.3, 2.4, { gain: 0.14 })
  },
  // Rhythmic: A minor, 120 BPM, bars of 2 s, scene changes on the downbeat. End card at bar 7.
  rantai() {
    const B = 2.0, b = 0.5
    const prog = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
    const roots = [45, 41, 36, 43, 45, 41, 43]
    prog.forEach((c, i) => pad(c, i * B, B, { gain: 0.032, cut: 800 + i * 90, att: 0.08, rel: 0.4, send: 0.35 }))
    pad([48, 55, 60, 64, 67, 74], 7 * B, 1.6, { gain: 0.055, cut: 1500, cutEnd: 700, att: 0.05, rel: 2.0, send: 0.55 })
    for (let bar = 0; bar < 7; bar++) {
      const c = prog[bar].map((n) => n + 12)
      for (let s = 0; s < 16; s++) {
        if (bar === 0 && s < 8) continue
        const n = c[[0, 2, 1, 3][s % 4]] + (s % 8 === 7 ? 12 : 0)
        keys(n, bar * B + s * (b / 4), { gain: s % 4 === 0 ? 0.04 : 0.028, ratio: 2, index: 1.0, decay: 0.12, len: 0.4, pan: s % 2 ? 0.35 : -0.35, send: 0.25 })
      }
      for (let k = 0; k < 4; k++) {
        if (bar === 0 && k < 2) continue
        kick(bar * B + k * b, { gain: 0.2 })
        noiseHit(bar * B + k * b + b / 2, { gain: 0.02, hp: 8000, decay: 0.035, pan: 0.2 })
      }
      bass(roots[bar] - 12, bar * B, 0.45, { gain: 0.15 }); bass(roots[bar] - 12, bar * B + 1.5 * b, 0.3, { gain: 0.1 }); bass(roots[bar], bar * B + 3 * b, 0.3, { gain: 0.09 })
    }
    sweep(12.0, 2.0, { gain: 0.04, f0: 400, f1: 7000, q: 0.9, shape: "rise", out: music, outSend: musicSend, send: 0.5 })
    kick(7 * B, { gain: 0.24 })
    ;[72, 76, 79, 84].forEach((n, k) => keys(n, 7 * B + k * 0.125, { gain: 0.05, ratio: 2, index: 0.9, decay: 0.8, len: 2.6, pan: (k - 1.5) * 0.25, send: 0.5 }))
    bass(36, 7 * B, 2.4, { gain: 0.15 })
  },
}

/* ---------------- Mix ---------------- */
ARR[name]()
for (const c of cues) (SFX[c.type] || (() => {}))(c)

/** Freeverb-style reverb, one per bus. */
function reverb([inL, inR], room = 0.82, damp = 0.35, out) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round((d * SR) / 44100))
  const aps = [556, 441, 341, 225].map((d) => Math.round((d * SR) / 44100))
  for (let ch = 0; ch < 2; ch++) {
    const input = ch ? inR : inL
    const spread = ch ? 23 : 0
    const acc = new Float32Array(N)
    for (const d0 of combs) {
      const d = d0 + spread
      const buf = new Float32Array(d)
      let idx = 0, store = 0
      for (let i = 0; i < N; i++) {
        const y = buf[idx]
        store = y * (1 - damp) + store * damp
        buf[idx] = input[i] * 0.015 + store * room
        idx = (idx + 1) % d
        acc[i] += y
      }
    }
    for (const d0 of aps) {
      const d = d0 + spread
      const buf = new Float32Array(d)
      let idx = 0
      for (let i = 0; i < N; i++) {
        const bo = buf[idx]
        const y = -acc[i] + bo
        buf[idx] = acc[i] + bo * 0.5
        idx = (idx + 1) % d
        acc[i] = y
      }
    }
    for (let i = 0; i < N; i++) out[ch][i] += acc[i]
  }
}
const ROOM = { agents: [0.8, 0.4, 0.9], claw: [0.78, 0.45, 0.8], lakehouse: [0.9, 0.3, 1.3], rantai: [0.78, 0.4, 0.8] }[name]
const mix = bus()
for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) mix[ch][i] = music[ch][i] + sfx[ch][i]
const wet = bus()
for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) wet[ch][i] = musicSend[ch][i] + sfxSend[ch][i] * 0.8
const rv = bus()
reverb(wet, ROOM[0], ROOM[1], rv)
// Gentle high-pass on the reverb return (no mud), then sum.
for (let ch = 0; ch < 2; ch++) {
  const f = svf()
  for (let i = 0; i < N; i++) mix[ch][i] += f(rv[ch][i], 180, 0.7).hp * ROOM[2]
}
// A 40 Hz high-pass on the whole mix: nothing a phone cannot play anyway.
for (let ch = 0; ch < 2; ch++) {
  const f = svf()
  for (let i = 0; i < N; i++) mix[ch][i] = f(mix[ch][i], 40, 0.7).hp
}
// Clean edges: 8 ms fade in, and the last 1.2 s fade out on an S-curve.
const fadeIn = Math.floor(0.008 * SR), fadeOut = Math.floor(1.2 * SR)
for (let i = 0; i < N; i++) {
  let g = 1
  if (i < fadeIn) g = i / fadeIn
  if (i > N - fadeOut) { const u = (N - i) / fadeOut; g = u * u * (3 - 2 * u) }
  // A soft saturator keeps stray peaks round before mastering.
  mix[0][i] = Math.tanh(mix[0][i] * g * 1.2) / 1.2
  mix[1][i] = Math.tanh(mix[1][i] * g * 1.2) / 1.2
}

// 32-bit float WAV.
const data = Buffer.alloc(N * 8)
for (let i = 0; i < N; i++) { data.writeFloatLE(mix[0][i], i * 8); data.writeFloatLE(mix[1][i], i * 8 + 4) }
const hdr = Buffer.alloc(44)
hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + data.length, 4); hdr.write("WAVE", 8)
hdr.write("fmt ", 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(3, 20); hdr.writeUInt16LE(2, 22)
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 8, 28); hdr.writeUInt16LE(8, 32); hdr.writeUInt16LE(32, 34)
hdr.write("data", 36); hdr.writeUInt32LE(data.length, 40)
const out = path.join(ROOT, "out", `${name}.raw.wav`)
fs.writeFileSync(out, Buffer.concat([hdr, data]))
let peak = 0
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(mix[0][i]), Math.abs(mix[1][i]))
console.log(`${name}: ${out} ${duration}s peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS, ${cues.length} cues`)
