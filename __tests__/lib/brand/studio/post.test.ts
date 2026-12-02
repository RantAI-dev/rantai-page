import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Post } from "@/components/admin/studio/post"
import { NO_BRAND, STUDIO_BRANDS } from "@/lib/brand/studio/brands"
import { TEMPLATES, newDesign, templatesFor } from "@/lib/brand/studio/templates"

describe("studio post markup", () => {
  it("uses inline styles only, so the export (which has no stylesheets) draws it the same", () => {
    for (const b of STUDIO_BRANDS) {
      for (const id of templatesFor(b)) {
        for (const f of TEMPLATES[id].wallFormats) {
          const d = newDesign(id, b, f, {})
          for (const mode of ["fluid", "px"] as const) {
            const html = renderToStaticMarkup(createElement(Post, { design: d, mode }))
            expect(html, `${id}/${b}/${f}/${mode}`).not.toMatch(/\sclass=/)
            if (id !== "coverMark") expect(html.replace(/<[^>]+>/g, "")).toContain(d.slots.headline || d.slides![0].headline)
          }
        }
      }
    }
  })

  it("never breaks a hyphenated word: every one in the default copy stays on one line", () => {
    const hyphenated = /\S*[^\s-]-[^\s-]\S*/g
    for (const b of STUDIO_BRANDS) {
      for (const id of templatesFor(b)) {
        const d = newDesign(id, b, TEMPLATES[id].wallFormats[0], {})
        const html = renderToStaticMarkup(createElement(Post, { design: d }))
        const words = [d.slots.eyebrow, d.slots.headline, d.slots.sub, ...(d.slides ?? []).flatMap((s) => [s.kicker, s.headline, s.sub])]
          .join(" ")
          .match(hyphenated)
        for (const w of words ?? []) expect(html, `${id}/${b}: ${w}`).toContain(`<span style="white-space:nowrap">${w}</span>`)
      }
    }
    const d = newDesign("product", "rantai", "instagram-portrait", {})
    expect(renderToStaticMarkup(createElement(Post, { design: d }))).toContain('<span style="white-space:nowrap">real-world</span>')
  })

  it("draws real pixels in px mode and container units on screen", () => {
    const d = newDesign("announce", "agents", "instagram-square", {})
    expect(renderToStaticMarkup(createElement(Post, { design: d, mode: "px" }))).toMatch(/width:1080px;height:1080px/)
    expect(renderToStaticMarkup(createElement(Post, { design: d }))).toMatch(/cqw/)
  })

  it("draws No brand with no logo, no product name and no site", () => {
    for (const id of templatesFor(NO_BRAND)) {
      for (const f of TEMPLATES[id].wallFormats) {
        const d = newDesign(id, NO_BRAND, f, {})
        const html = renderToStaticMarkup(createElement(Post, { design: d, mode: "px" }))
        expect(html, `${id}/${f}`).not.toMatch(/<img|data-slot="logo"|RantAI|rantai\.dev/)
        expect(html).toContain(d.slots.headline)
      }
    }
    // Borrowed colours and another brand's pattern still bring no logo.
    const d = newDesign("statement", NO_BRAND, "instagram-portrait", {})
    d.style = { ...d.style, palette: "claw", bg: "accent", pattern: "lakehouse-ripples" }
    const html = renderToStaticMarkup(createElement(Post, { design: d, mode: "px" }))
    expect(html).not.toMatch(/<img|data-slot="logo"|RantAI|rantai\.dev/)
    expect(html).toContain("background:#B4532A")
  })
})

