import { unstable_cache } from "next/cache"

import { LINK_CODE_RE } from "./link-code"
import { lookupTarget } from "./links"

export const linkTag = (code: string) => `link:${code}`

/**
 * Where `/s/<code>` leads, read through the data cache for a day so repeat
 * taps never reach Neon. Malformed codes are answered without any lookup.
 * A link never changes, and creating one clears its tag, so a code that was
 * unknown a minute ago is not remembered as unknown.
 */
export async function getRedirectTarget(code: string): Promise<string | null> {
  if (!LINK_CODE_RE.test(code)) return null
  const cached = unstable_cache(
    async () => {
      const { db } = await import("@/lib/db")
      return lookupTarget(db, code)
    },
    ["tracked-link", code],
    { tags: [linkTag(code)], revalidate: 86_400 }
  )
  return cached()
}
