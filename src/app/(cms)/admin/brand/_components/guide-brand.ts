import { cookies } from "next/headers"

import { GUIDE_BRAND_COOKIE, GUIDE_BRAND_PARAM, resolveGuideBrand } from "@/lib/brand/selection"
import type { BrandId } from "@/lib/brand/tokens"

export type GuideSearchParams = Promise<Record<string, string | string[] | undefined>>

/** The brand a guide page shows: `?brand=`, then the remembered choice, then RantAI. Server only. */
export async function getGuideBrand(searchParams: GuideSearchParams): Promise<BrandId> {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()])
  return resolveGuideBrand(params[GUIDE_BRAND_PARAM], cookieStore.get(GUIDE_BRAND_COOKIE)?.value)
}
