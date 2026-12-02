import type { Metadata } from "next"

import enBrand from "@/messages/en/brand.json"
import idBrand from "@/messages/id/brand.json"
import { Studio } from "@/components/admin/studio/studio"
import type { CaptionBook } from "@/lib/brand/studio/templates"

export const metadata: Metadata = { title: "Studio" }

type Examples = Record<string, { caption: string }>

/** The guide's example captions in both languages, whatever the CMS language:
 * a post goes out in English and Indonesian. */
function captions(): CaptionBook {
  const en = enBrand.examples as unknown as Examples
  const id = idBrand.examples as unknown as Examples
  return Object.fromEntries(
    Object.keys(en)
      .filter((k) => typeof en[k]?.caption === "string")
      .map((k) => [k, { en: en[k].caption, id: id[k]?.caption ?? en[k].caption }])
  )
}

export default function StudioPage() {
  return <Studio captions={captions()} />
}
