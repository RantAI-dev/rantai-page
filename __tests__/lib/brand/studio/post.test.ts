import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Post } from "@/components/admin/studio/post"
import { BRAND_ORDER, TEMPLATES, newDesign, templatesFor } from "@/lib/brand/studio/templates"

describe("studio post markup", () => {
  it("uses inline styles only, so the export (which has no stylesheets) draws it the same", () => {
    for (const b of BRAND_ORDER) {
      for (const id of templatesFor(b)) {
        for (const f of TEMPLATES[id].wallFormats) {
          const d = newDesign(id, b, f, {})
          for (const mode of ["fluid", "px"] as const) {
            const html = renderToStaticMarkup(createElement(Post, { design: d, mode }))
            expect(html, `${id}/${b}/${f}/${mode}`).not.toMatch(/\sclass=/)
            expect(html).toContain(d.slots.headline || d.slides![0].headline)
          }
        }
      }
    }
  })

  it("draws real pixels in px mode and container units on screen", () => {
    const d = newDesign("announce", "agents", "instagram-square", {})
    expect(renderToStaticMarkup(createElement(Post, { design: d, mode: "px" }))).toMatch(/width:1080px;height:1080px/)
    expect(renderToStaticMarkup(createElement(Post, { design: d }))).toMatch(/cqw/)
  })
})
