import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { LogosDoc } from "../_components/logos-section"

export const metadata: Metadata = { title: "Logos · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="logos" brand={brand}>
      <LogosDoc />
    </DocPage>
  )
}
