import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { PatternsDoc } from "../_components/patterns-section"

export const metadata: Metadata = { title: "Patterns · Brand" }

export default function Page() {
  return (
    <DocPage id="patterns">
      <PatternsDoc />
    </DocPage>
  )
}
