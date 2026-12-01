import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { ColorsDoc } from "../_components/colors-section"

export const metadata: Metadata = { title: "Colours · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="colors" brand={brand}>
      <ColorsDoc />
    </DocPage>
  )
}
