import { createHash, createHmac } from "node:crypto"

import type { Day, SiteId } from "./types"

/**
 * A cookieless visitor id that only lives for one WIB day:
 * sha256(HMAC(secret, "analytics:" + day) + ip + user-agent + site).
 * Tomorrow the same person gets a different id, and the id is never stored
 * raw: it only goes into HyperLogLogs and a short-lived hit counter.
 */
export function visitorId(secret: string, day: Day, ip: string, userAgent: string, site: SiteId): string {
  const dayKey = createHmac("sha256", secret).update(`analytics:${day}`).digest("hex")
  return createHash("sha256").update(`${dayKey}${ip}${userAgent}${site}`).digest("hex").slice(0, 24)
}
