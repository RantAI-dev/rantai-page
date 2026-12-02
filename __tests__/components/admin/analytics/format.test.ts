import { describe, expect, it } from "vitest"
import { createFormatter } from "next-intl"

import { captionWithLink, platformOf } from "@/components/admin/analytics/tracked-link"
import { makeFormat, postTitle, shortLabel } from "@/components/admin/analytics/ui"

const fmt = (locale: string) => makeFormat(createFormatter({ locale, timeZone: "Asia/Jakarta" }))

describe("analytics number formats", () => {
  it("separates thousands in the admin's language", () => {
    expect(fmt("en").n(1571564)).toBe("1,571,564")
    expect(fmt("id").n(1571564)).toBe("1.571.564")
    expect(fmt("en").n(394.6)).toBe("395")
  })

  it("writes shares as whole percentages and ratios with two decimals", () => {
    expect(fmt("en").pct(0.318)).toBe("32%")
    expect(fmt("id").pct(0.318)).toBe("32%")
    expect(fmt("en").dec(1.2697)).toBe("1.27")
    expect(fmt("id").dec(1.2697)).toBe("1,27")
  })

  it("writes a WIB day as that day in both languages", () => {
    expect(fmt("en").day("2026-11-24")).toBe("Nov 24")
    expect(fmt("id").day("2026-11-24")).toBe("24 Nov")
  })
})

describe("tracked link helpers", () => {
  it("picks the platform a post size is for", () => {
    expect(platformOf("instagram-story")).toBe("instagram")
    expect(platformOf("linkedin-carousel")).toBe("linkedin")
    expect(platformOf("x-post")).toBe("x")
    expect(platformOf("threads-post")).toBe("threads")
    expect(platformOf("youtube-thumbnail")).toBe("youtube")
  })

  it("adds the short link after the caption, once", () => {
    const link = { code: "k3vq", designId: null, platform: "instagram" as const, targetUrl: "https://agents.rantai.dev/", shortUrl: "https://www.rantai.dev/s/k3vq", createdAt: "" }
    expect(shortLabel(link.shortUrl)).toBe("rantai.dev/s/k3vq")
    expect(captionWithLink("Hello.\n\n", link)).toBe("Hello.\n\nrantai.dev/s/k3vq")
    expect(captionWithLink("Hello.", null)).toBe("Hello.")
  })

  it("names a post by its headline, else its design name", () => {
    expect(postTitle(null, null, "Deleted design")).toBe("Deleted design")
    expect(postTitle(null, "Carousel · Lakehouse", "Deleted design")).toBe("Carousel · Lakehouse")
  })
})
