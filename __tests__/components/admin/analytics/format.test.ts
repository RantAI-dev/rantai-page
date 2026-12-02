import { describe, expect, it } from "vitest"
import { createFormatter } from "next-intl"

import { captionWithLink, platformOf, splitSiteUrl } from "@/components/admin/analytics/tracked-link"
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
    expect(captionWithLink("Hello.\n\n", link, "rantai.dev")).toBe("Hello.\n\nrantai.dev/s/k3vq")
    expect(captionWithLink("Hello.", null, "rantai.dev")).toBe("Hello.")
  })

  it("names a post by its headline, else its design name", () => {
    expect(postTitle(null, null, "Deleted design")).toBe("Deleted design")
    expect(postTitle(null, "Carousel · Lakehouse", "Deleted design")).toBe("Carousel · Lakehouse")
  })
})

describe("the tracked link in the caption", () => {
  const link = { code: "k3vq", designId: "d", platform: "instagram" as const, targetUrl: "https://agents.rantai.dev/", shortUrl: "https://www.rantai.dev/s/k3vq", createdAt: "" }

  it("takes the place of a plain link to the design's site at the end", () => {
    expect(captionWithLink("AI employees.\n\nagents.rantai.dev", link, "agents.rantai.dev")).toBe("AI employees.\n\nrantai.dev/s/k3vq")
    expect(captionWithLink("Four products.\n\nhttps://www.rantai.dev/\n", link, "rantai.dev")).toBe("Four products.\n\nrantai.dev/s/k3vq")
  })

  it("follows the text when the caption has no plain site link, or links elsewhere", () => {
    expect(captionWithLink("Hello.", link, "rantai.dev")).toBe("Hello.\n\nrantai.dev/s/k3vq")
    // A product's site is not the company site's link.
    expect(captionWithLink("Hello.\n\nagents.rantai.dev", link, "rantai.dev")).toBe("Hello.\n\nagents.rantai.dev\n\nrantai.dev/s/k3vq")
    expect(captionWithLink("Hello.\n\nrantai.dev", null, "rantai.dev")).toBe("Hello.\n\nrantai.dev")
  })

  it("splits the caption for the editor, keeping the plain link aside", () => {
    expect(splitSiteUrl("Text.\n\nrantai.dev", "rantai.dev")).toEqual({ body: "Text.", url: "rantai.dev" })
    expect(splitSiteUrl("Text about rantai.dev", "rantai.dev")).toEqual({ body: "Text about rantai.dev", url: null })
  })
})
