import type { Metadata } from "next"
import { Geist_Mono } from "next/font/google"

import { ColorsSection } from "./_components/colors-section"
import { ExamplesSection } from "./_components/examples-section"
import { JumpNav } from "./_components/jump-nav"
import { LogosSection } from "./_components/logos-section"
import { PatternsSection } from "./_components/patterns-section"
import { ShapeSection } from "./_components/shape-section"
import { SocialSection } from "./_components/social-section"
import { TypeSection } from "./_components/type-section"
import { VoiceSection } from "./_components/voice-section"

// Only code and terminals on this page use the mono face.
const geistMono = Geist_Mono({ subsets: ["latin"], weight: "400" })

export const metadata: Metadata = { title: "Brand" }

const SECTIONS = [
  { id: "logos", label: "Logos" },
  { id: "colours", label: "Colours" },
  { id: "type", label: "Type" },
  { id: "patterns", label: "Patterns" },
  { id: "social", label: "Social posts" },
  { id: "examples", label: "Example posts" },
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
          Logos, colours, fonts, patterns and posts for RantAI and its four products.
        </p>
      </div>
      <JumpNav items={SECTIONS} />
      <div className="flex flex-col gap-12 pb-10">
        <LogosSection />
        <ColorsSection />
        <TypeSection monoClassName={geistMono.className} />
        <PatternsSection />
        <SocialSection />
        <ExamplesSection monoClassName={geistMono.className} />
        <VoiceSection />
        <ShapeSection />
      </div>
    </div>
  )
}
