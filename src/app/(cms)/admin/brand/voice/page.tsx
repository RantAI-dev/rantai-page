import type { Metadata } from "next"

import { DocPage } from "../_components/doc"
import { VoiceDoc } from "../_components/voice-section"

export const metadata: Metadata = { title: "Voice · Brand" }

export default function Page() {
  return (
    <DocPage id="voice">
      <VoiceDoc />
    </DocPage>
  )
}
