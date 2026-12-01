import type { Metadata } from "next"
import { Geist_Mono } from "next/font/google"

import { ColorsSection } from "./_components/colors-section"
import { JumpNav } from "./_components/jump-nav"
import { LogosSection } from "./_components/logos-section"
import { ShapeSection } from "./_components/shape-section"
import { SocialSection } from "./_components/social-section"
import { TypeSection } from "./_components/type-section"
import { VoiceSection } from "./_components/voice-section"

// Only the code sample on this page uses the mono face.
const geistMono = Geist_Mono({ subsets: ["latin"], weight: "400" })

export const metadata: Metadata = { title: "Brand" }

const SECTIONS = [
  { id: "logos", label: "Logos" },
  { id: "colours", label: "Colours" },
  { id: "type", label: "Type" },
  { id: "social", label: "Social posts" },
  { id: "voice", label: "Voice" },
  { id: "shape", label: "Shape" },
]

/** The RantAI brand guide, drawn from src/lib/brand/tokens.ts. */
export default function BrandPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Brand</h1>
        <p className="text-sm text-muted-foreground">
          Logos, colours, fonts and post sizes for RantAI and its four products.
        </p>
      </div>
      <JumpNav items={SECTIONS} />
      <div className="flex flex-col gap-12 pb-10">
        <LogosSection />
        <ColorsSection />
        <TypeSection monoClassName={geistMono.className} />
        <SocialSection />
        <VoiceSection />
        <ShapeSection />
      </div>
    </div>
  )
}
