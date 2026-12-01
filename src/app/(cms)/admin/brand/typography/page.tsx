import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { TypeDoc } from "../_components/type-section"

export const metadata: Metadata = { title: "Typography · Brand" }

export default function Page() {
  return (
    <DocPage id="typography">
      <TypeDoc />
    </DocPage>
  )
}
