import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { TypeDoc } from "../_components/type-section"

export const metadata: Metadata = { title: "Typography · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="typography" brand={brand}>
      <TypeDoc />
    </DocPage>
  )
}
