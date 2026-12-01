import type { Metadata } from "next"

import { DocPage } from "./_components/doc"
import { getGuideBrand, type GuideSearchParams } from "./_components/guide-brand"
import { OverviewDoc } from "./_components/overview-section"

export const metadata: Metadata = { title: "Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="overview" brand={brand}>
      <OverviewDoc />
    </DocPage>
  )
}
