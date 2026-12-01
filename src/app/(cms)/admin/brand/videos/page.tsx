import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { VideosDoc } from "../_components/videos-section"

export const metadata: Metadata = { title: "Videos · Brand" }

export default function Page() {
  return (
    <DocPage id="videos">
      <VideosDoc />
    </DocPage>
  )
}
