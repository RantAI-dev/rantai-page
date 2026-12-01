import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { VideosDoc } from "../_components/videos-section"

export const metadata: Metadata = { title: "Videos · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="videos" brand={brand}>
      <VideosDoc />
    </DocPage>
  )
}
