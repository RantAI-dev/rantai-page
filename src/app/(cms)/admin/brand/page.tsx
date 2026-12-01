import type { Metadata } from "next"

import { DocPage } from "./_components/doc"
import { OverviewDoc } from "./_components/overview-section"

export const metadata: Metadata = { title: "Brand" }

export default function Page() {
  return (
    <DocPage id="overview">
      <OverviewDoc />
    </DocPage>
  )
}
