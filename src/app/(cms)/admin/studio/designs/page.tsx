import type { Metadata } from "next"
import { Suspense } from "react"

import { YourDesigns } from "@/components/admin/studio/designs"

import { loadDesigns, studioCaptions } from "@/lib/brand/studio/designs-query"

export const metadata: Metadata = { title: "Your designs · Studio" }

export default async function DesignsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { rows, pageCount } = await loadDesigns(await searchParams)
  return (
    <Suspense>
      <YourDesigns captions={studioCaptions()} rows={rows} pageCount={pageCount} />
    </Suspense>
  )
}
