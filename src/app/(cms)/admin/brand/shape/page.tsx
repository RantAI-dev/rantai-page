import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { ShapeDoc } from "../_components/shape-section"

export const metadata: Metadata = { title: "Shape and status · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="shape" brand={brand}>
      <ShapeDoc />
    </DocPage>
  )
}
