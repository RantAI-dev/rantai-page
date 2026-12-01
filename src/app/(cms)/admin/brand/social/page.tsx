import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { SocialDoc } from "../_components/social-doc"

export const metadata: Metadata = { title: "Social posts · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="social" brand={brand}>
      <SocialDoc />
    </DocPage>
  )
}
