import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { ColorsDoc } from "../_components/colors-section"

export const metadata: Metadata = { title: "Colours · Brand" }

export default function Page() {
  return (
    <DocPage id="colors">
      <ColorsDoc />
    </DocPage>
  )
}
