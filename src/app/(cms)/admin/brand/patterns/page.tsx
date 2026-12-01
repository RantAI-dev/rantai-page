import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { PatternsDoc } from "../_components/patterns-section"

export const metadata: Metadata = { title: "Patterns · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="patterns" brand={brand}>
      <PatternsDoc />
    </DocPage>
  )
}
