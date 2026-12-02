import { unstable_cache } from "next/cache"

import { keys } from "./keys"
import { LINK_CODE_RE } from "./link-code"
import { lookupTarget } from "./links"
import { getRedis } from "./redis"

export const linkTag = (code: string) => `link:${code}`

/**
 * Where `/s/<code>` leads, read through the data cache for a day so repeat
 * taps never reach Neon. Malformed codes are answered without any lookup, and
 * with Redis configured unknown codes never reach Neon either.
 * A link never changes, and creating one clears its tag, so a code that was
 * unknown a minute ago is not remembered as unknown.
 */
export async function getRedirectTarget(code: string): Promise<string | null> {
  if (!LINK_CODE_RE.test(code)) return null
  // With Redis, a code that was never made is refused here: no Neon read and
  // no cache entry per scanned code. If Redis fails, fall through to the lookup.
  const redis = getRedis()
  if (redis) {
    try {
      const [known] = await redis.run([["SISMEMBER", keys.links(), code]])
      if (Number(known) !== 1) return null
    } catch {
      // fall through
    }
  }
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
