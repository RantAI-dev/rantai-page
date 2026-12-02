"use client"

import { Search } from "lucide-react"

import { BUTTON, RADIUS, STATUS, getBrand } from "@/lib/brand/tokens"

import { StatusTable } from "./colors-section"
import { CodeBlock, H2, Lead, Preview, RuleCard, RuleGrid, SpecTable, Value, useBrandT } from "./doc"
import { geistMono } from "./fonts"

const SHAPES: { key: keyof typeof RADIUS; className: string }[] = [
  { key: "input", className: "h-10 w-full" },
  { key: "window", className: "aspect-[4/3] w-full" },
  { key: "card", className: "aspect-square w-full" },
  { key: "panel", className: "aspect-square w-full" },
  { key: "button", className: "h-10 w-full" },
]

const agents = getBrand("agents")

function RadiusPreview() {
  const t = useBrandT()
  return (
    <ul className="grid w-full grid-cols-5 items-end gap-3">
      {SHAPES.map((shape) => (
        <li key={shape.key} className="flex min-w-0 flex-col gap-2">
          <div className="bg-muted ring-1 ring-foreground/10" style={{ borderRadius: RADIUS[shape.key] }}>
            <div className={shape.className} />
          </div>
          <p className="text-xs leading-tight">
            <span className="block truncate font-medium">{t(`shape.radius.${shape.key}`)}</span>
            <span className="text-muted-foreground tabular-nums">
              {shape.key === "button" ? t("shape.radius.pill") : `${RADIUS[shape.key]} px`}
            </span>
          </p>
        </li>
      ))}
    </ul>
  )
}

/** A small window with a card, an input and a button, each with its own corner. */
function InUse() {
  const t = useBrandT()
  return (
    <div className="w-full max-w-md overflow-hidden bg-white text-[#090B0C] shadow-[0_12px_32px_-16px_rgb(0_0_0/0.35)] ring-1 ring-black/10" style={{ borderRadius: RADIUS.window }}>
      <div className="flex h-8 items-center gap-1.5 bg-[#F1F3F3] px-3">
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />
        ))}
        <span className="ml-auto text-[11px] text-[#5A6A6E]">{t("shape.use.windowLabel")}</span>
      </div>
      <div className="flex flex-col gap-3 p-4" style={{ background: agents.neutrals[1] }}>
        <div className="flex h-9 items-center gap-2 bg-white px-3 text-xs text-[#5A6A6E] ring-1 ring-[#E3E7E8]" style={{ borderRadius: RADIUS.input }}>
          <Search className="size-3.5" />
          {t("shape.use.placeholder")}
          <span className="ml-auto">{t("shape.use.inputLabel")}</span>
        </div>
        <div className="flex items-center justify-between gap-3 bg-white p-4 ring-1 ring-[#E3E7E8]" style={{ borderRadius: RADIUS.card }}>
          <div>
            <p className="text-sm font-medium">{t("colors.roles.sampleTitle")}</p>
            <p className="text-xs text-[#5A6A6E]">{t("shape.use.cardLabel")}</p>
          </div>
          <span
            className="inline-flex h-8 shrink-0 items-center px-4 text-xs font-medium"
            style={{ background: BUTTON.primaryBackground, color: BUTTON.primaryText, borderRadius: RADIUS.button }}
          >
            {t("shape.use.buttonLabel")}
          </span>
        </div>
      </div>
    </div>
  )
}

const radiusCss = `:root {\n${(Object.keys(RADIUS) as (keyof typeof RADIUS)[]).map((k) => `  --radius-${k}: ${RADIUS[k]}px;`).join("\n")}\n}`
const statusCss = `:root {\n${Object.entries(STATUS)
  .map(([id, s]) => `  --status-${id}: ${s.text};\n  --status-${id}-bg: ${s.background};`)
  .join("\n")}\n}`

export function ShapeDoc() {
  const t = useBrandT()
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("shape.use.description")}</Lead>
      <Preview stageClassName="bg-muted/40" tabs={[{ id: "preview", label: t("common.tabs.preview"), content: <InUse /> }]} />

      <H2 id="radius">{t("shape.h.radius")}</H2>
      <Preview
        stageClassName="bg-background"
        tabs={[
          { id: "preview", label: t("common.tabs.preview"), content: <RadiusPreview /> },
          { id: "code", label: t("common.tabs.code"), content: <CodeBlock mono={geistMono.className} code={`/* CSS */\n${radiusCss}\n\n// TypeScript\nimport { RADIUS } from "@/lib/brand/tokens"`} /> },
        ]}
      />
      <SpecTable
        rowKey={(k) => k}
        rows={Object.keys(RADIUS) as (keyof typeof RADIUS)[]}
        columns={[
          { key: "el", label: t("shape.table.element"), render: (k) => t(`shape.radius.${k}`) },
          { key: "r", label: t("shape.table.radius"), render: (k) => <Value>{k === "button" ? t("shape.radius.pill") : `${RADIUS[k]} px`}</Value> },
          { key: "use", label: t("shape.table.use"), wide: true, render: (k) => t(`shape.uses.${k}`) },
        ]}
      />

      <H2 id="status">{t("shape.h.status")}</H2>
      <Lead>{t("colors.roles.status.line")}</Lead>
      <Preview
        stageClassName="bg-background"
        tabs={[
          {
            id: "preview",
            label: t("common.tabs.preview"),
            content: (
              <div className="flex flex-wrap justify-center gap-2">
                {Object.entries(STATUS).map(([id, s]) => (
                  <span key={id} className="rounded-full px-3 py-1 text-sm font-medium" style={{ color: s.text, background: s.background }}>
                    {t(`shape.status.${id}`)}
                  </span>
                ))}
              </div>
            ),
          },
          { id: "code", label: t("common.tabs.code"), content: <CodeBlock mono={geistMono.className} code={`/* CSS */\n${statusCss}\n\n// TypeScript\nimport { STATUS } from "@/lib/brand/tokens"`} /> },
        ]}
      />
      <StatusTable />

      <H2 id="do-dont">{t("common.h.dosDonts")}</H2>
      <RuleGrid cols={2}>
        <RuleCard ok title={t("shape.rules.statusGood")} stageClassName="bg-white">
          <span className="rounded-full px-3 py-1 text-sm font-medium" style={{ color: STATUS.success.text, background: STATUS.success.background }}>
            {t("shape.rules.approved")}
          </span>
        </RuleCard>
        <RuleCard ok={false} title={t("shape.rules.statusBad")} stageClassName="bg-white">
          <span className="inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-white" style={{ background: STATUS.success.text }}>
            {t("colors.roles.sampleButton")}
          </span>
        </RuleCard>
        <RuleCard ok title={t("shape.rules.cornersGood")} stageClassName="bg-muted/40">
          <div className="h-20 w-32 bg-white shadow-sm ring-1 ring-black/10" style={{ borderRadius: RADIUS.window }} />
        </RuleCard>
        <RuleCard ok={false} title={t("shape.rules.cornersBad")} stageClassName="bg-muted/40">
          <div className="h-20 w-32 rounded-full bg-white shadow-sm ring-1 ring-black/10" />
        </RuleCard>
      </RuleGrid>
    </>
  )
}
