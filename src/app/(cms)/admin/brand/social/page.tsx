import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { SocialDoc } from "../_components/social-doc"

export const metadata: Metadata = { title: "Social posts · Brand" }

export default function Page() {
  return (
    <DocPage id="social">
      <SocialDoc />
    </DocPage>
  )
}
