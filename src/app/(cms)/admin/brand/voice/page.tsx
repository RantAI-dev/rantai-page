import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { getGuideBrand, type GuideSearchParams } from "../_components/guide-brand"
import { VoiceDoc } from "../_components/voice-section"

export const metadata: Metadata = { title: "Voice · Brand" }

export default async function Page({ searchParams }: { searchParams: GuideSearchParams }) {
  const brand = await getGuideBrand(searchParams)
  return (
    <DocPage id="voice" brand={brand}>
      <VoiceDoc />
    </DocPage>
  )
}
