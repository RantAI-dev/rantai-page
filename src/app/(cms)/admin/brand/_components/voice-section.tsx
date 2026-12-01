"use client"

import { Check, X } from "lucide-react"

import { BANNED_COPY } from "@/lib/brand/examples"
import { STATUS } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

import { H2, Lead, useBrandT, useGuideBrand } from "./doc"

const RULES = ["plain", "real", "names", "short", "indonesian", "show"] as const

function Example({ ok, text, lang }: { ok: boolean; text: string; lang?: string }) {
  const t = useBrandT()
  const tone = ok ? STATUS.success : STATUS.error
  const Icon = ok ? Check : X
  return (
    <p className="flex items-start gap-2 text-sm">
      <span
        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full"
        style={{ background: tone.background, color: tone.text }}
      >
        <Icon className="size-3" strokeWidth={3} aria-label={ok ? t("common.do") : t("common.dont")} />
      </span>
      <span lang={lang} className={cn("min-w-0", !ok && "text-muted-foreground line-through decoration-foreground/25")}>
        {text}
      </span>
    </p>
  )
}

export function VoiceDoc() {
  const t = useBrandT()
  const brand = useGuideBrand()
  const blocks = [
    { key: "what", text: t("voice.caption.exampleWhat") },
    { key: "proof", text: t("voice.caption.exampleProof") },
    { key: "link", text: t("voice.caption.exampleLink") },
  ] as const
  return (
    <>
      <H2 id="tone">{t("voice.h.tone")}</H2>
      <div className="mt-4 grid gap-4 rounded-xl p-5 ring-1 ring-foreground/10 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
        <div>
          <p className="text-sm font-medium">{brand.name}</p>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{t(`voice.tone.${brand.id}`)}</p>
          <p className="mt-1 text-xs text-pretty text-muted-foreground">{t(`brands.${brand.id}.character`)}</p>
        </div>
        <div className="rounded-lg p-4 transition-colors duration-200" style={{ background: brand.accent }}>
          <p className="text-lg leading-tight font-medium tracking-[-0.03em] text-balance text-white">{brand.sampleHeadline}</p>
        </div>
      </div>

      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("pages.voice.description")}</Lead>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {RULES.map((k) => (
          <li key={k} className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
            <div>
              <p className="text-sm font-medium">{t(`voice.rules.${k}.title`)}</p>
              <p className="text-xs text-pretty text-muted-foreground">{t(`voice.rules.${k}.rule`)}</p>
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Example ok text={t(`voice.rules.${k}.good`)} lang={k === "indonesian" ? "id" : undefined} />
              <Example ok={false} text={t(`voice.rules.${k}.bad`)} lang={k === "indonesian" ? "id" : undefined} />
            </div>
          </li>
        ))}
      </ul>

      <H2 id="captions">{t("voice.h.caption")}</H2>
      <Lead>{t("voice.caption.description")}</Lead>
      <div className="mt-4 flex flex-col gap-2 rounded-xl bg-muted/40 p-4 ring-1 ring-foreground/10 sm:p-5">
        {blocks.map((b, i) => (
          <div key={b.key} className="grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="grid size-5 place-items-center rounded-full bg-background text-[11px] tabular-nums ring-1 ring-foreground/10">
                {i + 1}
              </span>
              {t(`voice.caption.${b.key}`)}
            </span>
            <p className="text-sm">{b.text}</p>
          </div>
        ))}
      </div>

      <H2 id="words">{t("voice.h.words")}</H2>
      <Lead>{t("voice.words.description")}</Lead>
      <ul className="mt-4 flex flex-wrap gap-2">
        {BANNED_COPY.map((w) => (
          <li
            key={w}
            className="rounded-full px-3 py-1 text-sm line-through decoration-[#C42B1C]/60"
            style={{ background: STATUS.error.background, color: STATUS.error.text }}
          >
            {w}…
          </li>
        ))}
      </ul>
    </>
  )
}
