import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { ShapeDoc } from "../_components/shape-section"

export const metadata: Metadata = { title: "Shape and status · Brand" }

export default function Page() {
  return (
    <DocPage id="shape">
      <ShapeDoc />
    </DocPage>
  )
}
