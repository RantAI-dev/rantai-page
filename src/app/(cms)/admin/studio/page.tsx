import type { Metadata } from "next"

import { Studio } from "@/components/admin/studio/studio"

import { studioCaptions } from "@/lib/brand/studio/designs-query"

export const metadata: Metadata = { title: "Studio" }

export default function StudioPage() {
  return <Studio captions={studioCaptions()} />
}
