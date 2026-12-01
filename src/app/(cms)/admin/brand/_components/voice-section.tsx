import { Check, X } from "lucide-react"

import { STATUS } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

import { CARD, GuideSection } from "./guide-section"

const RULES: { title: string; rule: string; good: string; bad: string; lang?: "id" }[] = [
  {
    title: "Plain words",
    rule: "Say what it does, the way you'd say it to a colleague.",
    good: "Answers your team from your own documents.",
    bad: "Unlock the power of next-generation AI.",
  },
  {
    title: "Only what's real",
    rule: "No made-up customers, numbers, quotes or prices.",
    good: "Runs on your own servers.",
    bad: "Trusted by 500+ companies worldwide.",
  },
  {
    title: "Full product names",
    rule: "Always RantAI + the product, in this exact case.",
    good: "RantAI Claw · RantAI LLMOps",
    bad: "Claw · Rantai Lake · LLM Ops",
  },
  {
    title: "Short",
    rule: "A strong headline of two lines at most, one or two short lines under it.",
    good: "Your data has a home now.",
    bad: "Our revolutionary platform seamlessly empowers every team to transform data.",
  },
  {
    title: "Indonesian for Indonesians",
    rule: "Rewrite, don't translate. Say “Anda”; keep AI, deploy and dashboard in English.",
    good: "Deploy AI agent yang benar-benar bekerja, bukan sekadar demo.",
    bad: "Sebarkan agen kecerdasan buatan yang menangani pekerjaan nyata.",
    lang: "id",
  },
  {
    title: "Show, don't tell",
    rule: "Real product screens over paragraphs and stock art.",
    good: "A screenshot of the real app, in a browser window.",
    bad: "Sparkle icons, purple-blue gradients, stock photos, lorem ipsum.",
  },
]

function Example({ ok, text, lang }: { ok: boolean; text: string; lang?: string }) {
  const tone = ok ? STATUS.success : STATUS.error
  const Icon = ok ? Check : X
  return (
    <p className="flex items-start gap-2 text-sm">
      <span
        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full"
        style={{ background: tone.background, color: tone.text }}
      >
        <Icon className="size-3" strokeWidth={3} aria-label={ok ? "Do" : "Don't"} />
      </span>
      <span lang={lang} className={cn("min-w-0", !ok && "text-muted-foreground")}>
        {text}
      </span>
    </p>
  )
}

export function VoiceSection() {
  return (
    <GuideSection
      id="voice"
      title="Voice and copy"
      description="Few words, all of them true. Let the visuals carry the rest."
    >
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {RULES.map((r) => (
          <li key={r.title} className={cn(CARD, "flex flex-col gap-3 p-4")}>
            <div>
              <p className="font-medium">{r.title}</p>
              <p className="text-xs text-muted-foreground">{r.rule}</p>
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Example ok text={r.good} lang={r.lang} />
              <Example ok={false} text={r.bad} lang={r.lang} />
            </div>
          </li>
        ))}
      </ul>
    </GuideSection>
  )
}
