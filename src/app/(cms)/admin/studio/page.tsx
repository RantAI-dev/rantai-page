import type { Metadata } from "next"

import { Studio } from "@/components/admin/studio/studio"
import { isStudioFormat } from "@/lib/brand/studio/formats"

import { studioCaptions } from "@/lib/brand/studio/designs-query"

export const metadata: Metadata = { title: "Studio" }

/** `?size=blog-cover` (the old Thumbnail page's links) opens the wall on that size. */
export default async function StudioPage({ searchParams }: { searchParams: Promise<{ size?: string }> }) {
  const { size } = await searchParams
  return <Studio captions={studioCaptions()} size={size && isStudioFormat(size) ? size : undefined} />
}
