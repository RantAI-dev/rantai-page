import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { LogosDoc } from "../_components/logos-section"

export const metadata: Metadata = { title: "Logos · Brand" }

export default function Page() {
  return (
    <DocPage id="logos">
      <LogosDoc />
    </DocPage>
  )
}
