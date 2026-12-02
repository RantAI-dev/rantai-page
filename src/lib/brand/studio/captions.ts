import enBrand from "@/messages/en/brand.json"
import idBrand from "@/messages/id/brand.json"
import enStudio from "@/messages/en/studio.json"
import idStudio from "@/messages/id/studio.json"

import { NO_BRAND_CAPTION, type CaptionBook } from "./templates"

type Examples = Record<string, { caption: string }>

/**
 * The captions a design starts with, in both languages whatever the CMS
 * language: the guide's example captions, and Studio's own for No brand
 * (which names no product).
 */
export function studioCaptions(): CaptionBook {
  const en = enBrand.examples as unknown as Examples
  const id = idBrand.examples as unknown as Examples
  return {
    ...Object.fromEntries(
      Object.keys(en)
        .filter((k) => typeof en[k]?.caption === "string")
        .map((k) => [k, { en: en[k].caption, id: id[k]?.caption ?? en[k].caption }])
    ),
    [NO_BRAND_CAPTION]: { en: enStudio.captions.none, id: idStudio.captions.none },
  }
}
