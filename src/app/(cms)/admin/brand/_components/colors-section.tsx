"use client"

import { Check, Copy } from "lucide-react"

import {
  BRANDS,
  BUTTON,
  CORE_COLORS,
  NEUTRAL_STEPS,
  STATUS,
  brandColorVars,
  contrastGrade,
  contrastRatio,
  getBrand,
  hexToRgb,
  type Brand,
  type Hex,
} from "@/lib/brand/tokens"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { LogoTile } from "./brand-mark"
import { CodeBlock, H2, H3, Lead, Preview, RuleCard, RuleGrid, SpecTable, Value, useBrandT } from "./doc"
import { geistMono } from "./fonts"
import { useCopy } from "./use-copy"

type CopyApi = ReturnType<typeof useCopy>

const rgb = (hex: Hex) => hexToRgb(hex).join(", ")

/** A colour you can click to copy its hex code. */
function Swatch({
  id,
  hex,
  label,
  sample,
  note,
  size = "md",
  api,
}: {
  id: string
  hex: Hex
  label: string
  /** Text colour for an "Aa" sample on the swatch. */
  sample?: Hex
  note?: string
  size?: "lg" | "md"
  api: CopyApi
}) {
  const t = useBrandT()
  const copied = api.copied === id
  const failed = api.failed === id
  return (
    <button
      type="button"
      onClick={() => api.copy(id, hex)}
      aria-label={t("common.copy", { value: `${label} ${hex}` })}
      className={cn(
        "group/sw relative flex min-w-0 flex-col overflow-hidden rounded-lg bg-card text-left ring-1 ring-foreground/10 outline-none",
        "transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] active:translate-y-0 active:scale-[0.98]",
        "focus-visible:ring-3 focus-visible:ring-ring/50"
      )}
    >
      <span
        className={cn("relative flex items-end justify-between gap-2 p-2.5", size === "lg" ? "h-24" : "h-14")}
        style={{ background: hex, boxShadow: "inset 0 -1px 0 rgb(0 0 0 / 0.06)" }}
      >
        {sample ? (
          <span className="text-2xl leading-none font-medium tracking-[-0.03em]" style={{ color: sample }}>
            Aa
          </span>
        ) : null}
        {note ? (
          <span
            className="rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium whitespace-nowrap tabular-nums"
            style={{ color: sample, background: "rgb(255 255 255 / 0.16)" }}
          >
            {note}
          </span>
        ) : null}
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center bg-black/55 text-xs font-medium text-white opacity-0 transition-opacity duration-150",
            (copied || failed) && "opacity-100"
          )}
        >
          <span className="flex items-center gap-1">
            {failed ? (
              t("common.copyFailed")
            ) : (
              <>
                <Check className="size-3.5" /> {t("common.copied")}
              </>
            )}
          </span>
        </span>
      </span>
      <span
        className={cn("flex min-w-0 flex-col py-2 leading-snug", size === "lg" ? "px-2.5 text-xs" : "px-2 text-[11px] sm:text-xs")}
      >
        <span className="truncate font-medium tabular-nums">{hex}</span>
        <span className="truncate text-muted-foreground">{label}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? t("common.valueCopied", { value: hex }) : ""}
      </span>
    </button>
  )
}

function canvaList(brand: Brand) {
  return [...new Set([brand.accent, brand.pale, brand.ink, ...brand.neutrals])]
}

/** Lightest neutral step that still reads as text on the lightest one. */
function firstTextStep(brand: Brand) {
  const index = brand.neutrals.findIndex((hex) => contrastRatio(hex, brand.neutrals[0]) >= 4.5)
  return NEUTRAL_STEPS[index]
}

function CanvaButton({ brand, api }: { brand: Brand; api: CopyApi }) {
  const t = useBrandT()
  const list = canvaList(brand)
  const id = `canva-${brand.id}`
  const copied = api.copied === id
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          onClick={() => api.copy(id, list.join("\n"))}
          className="w-[9.5rem] transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
        >
          {copied ? <Check /> : <Copy />}
          {copied ? t("colors.palette.canvaCopied", { count: list.length }) : t("colors.palette.canva")}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-64">
        {t("colors.palette.canvaHelp", { count: list.length, name: brand.name })}
      </TooltipContent>
    </Tooltip>
  )
}

function PalettePreview({ brand, api }: { brand: Brand; api: CopyApi }) {
  const t = useBrandT()
  const white = "#FFFFFF" as Hex
  const whiteOnAccent = contrastRatio(white, brand.accent)
  const inkOnPale = contrastRatio(brand.ink, brand.pale)
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <LogoTile brand={brand} decorative className="w-9 ring-1 ring-foreground/10" />
        <p className="min-w-0 flex-1 basis-40 text-sm text-pretty text-muted-foreground">
          {t(`brands.${brand.id}.character`)}
        </p>
        <CanvaButton brand={brand} api={api} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Swatch
          id={`${brand.id}-accent`}
          hex={brand.accent}
          label={t("colors.palette.accent")}
          sample={white}
          note={`${whiteOnAccent.toFixed(1)} ${contrastGrade(whiteOnAccent)}`}
          size="lg"
          api={api}
        />
        <Swatch
          id={`${brand.id}-pale`}
          hex={brand.pale}
          label={t("colors.palette.pale")}
          sample={brand.ink}
          note={`${inkOnPale.toFixed(1)} ${contrastGrade(inkOnPale)}`}
          size="lg"
          api={api}
        />
        <Swatch id={`${brand.id}-ink`} hex={brand.ink} label={t("colors.palette.ink")} sample={brand.pale} size="lg" api={api} />
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2">
        {brand.neutrals.map((hex, i) => (
          <Swatch key={NEUTRAL_STEPS[i]} id={`${brand.id}-n${i}`} hex={hex} label={NEUTRAL_STEPS[i]} api={api} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("colors.palette.greys", { step: firstTextStep(brand) })}</p>
    </div>
  )
}

function CopyCell({ id, value, api }: { id: string; value: string; api: CopyApi }) {
  const t = useBrandT()
  const copied = api.copied === id
  return (
    <button
      type="button"
      onClick={() => api.copy(id, value)}
      aria-label={t("common.copy", { value })}
      className="inline-flex max-w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left tabular-nums transition-colors duration-150 ease-out hover:bg-muted"
    >
      <span className="truncate">{copied ? t("common.copied") : value}</span>
      {copied ? <Check className="size-3 shrink-0 text-[#0C7D4D]" aria-hidden /> : null}
    </button>
  )
}

function Values({ rows, api }: { rows: [string, Hex, string][]; api: CopyApi }) {
  const t = useBrandT()
  return (
    <div className="rounded-xl px-4 ring-1 ring-foreground/10">
      <SpecTable
        rowKey={(r) => r[0]}
        rows={rows}
        columns={[
          {
            key: "name",
            label: t("colors.values.name"),
            render: ([, hex, label]) => (
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-4 shrink-0 rounded-[4px] ring-1 ring-foreground/15" style={{ background: hex }} />
                <span className="truncate">{label}</span>
              </span>
            ),
          },
          { key: "hex", label: "HEX", render: ([name, hex]) => <CopyCell id={`${name}-hex`} value={hex} api={api} /> },
          { key: "rgb", label: "RGB", wide: true, render: ([name, hex]) => <CopyCell id={`${name}-rgb`} value={rgb(hex)} api={api} /> },
          {
            key: "var",
            label: t("colors.values.variable"),
            wide: true,
            render: ([name]) => <CopyCell id={`${name}-var`} value={name} api={api} />,
          },
        ]}
      />
    </div>
  )
}

const css = (vars: [string, Hex][]) => `:root {\n${vars.map(([n, h]) => `  ${n}: ${h};`).join("\n")}\n}`

function BrandPalette({ brand, api }: { brand: Brand; api: CopyApi }) {
  const t = useBrandT()
  const vars = brandColorVars(brand)
  return (
    <>
      <H3 id={`colour-${brand.id}`}>{brand.name}</H3>
      <Preview
        stageClassName="items-stretch bg-background"
        tabs={[
          { id: "preview", label: t("common.tabs.preview"), content: <PalettePreview brand={brand} api={api} /> },
          {
            id: "values",
            label: t("common.tabs.values"),
            content: <Values api={api} rows={vars.map(([n, h]) => [n, h, n.replace(`--${brand.id}-`, "")])} />,
          },
          {
            id: "code",
            label: t("common.tabs.code"),
            content: (
              <CodeBlock
                mono={geistMono.className}
                code={`/* CSS */\n${css(vars)}\n\n// TypeScript\nimport { getBrand } from "@/lib/brand/tokens"\nconst { accent, pale, ink, neutrals } = getBrand("${brand.id}")`}
              />
            ),
          },
        ]}
      />
    </>
  )
}

const CORE_VARS: [string, Hex, string][] = [
  ["--core-navy", CORE_COLORS.navy, "Navy"],
  ["--core-sky", CORE_COLORS.sky, "Sky"],
  ["--core-white", CORE_COLORS.white, "White"],
]

function CorePalette({ api }: { api: CopyApi }) {
  const t = useBrandT()
  const items: { id: string; hex: Hex; label: string; sample?: Hex; note?: string }[] = [
    {
      id: "core-navy",
      hex: CORE_COLORS.navy,
      label: t("colors.core.navy"),
      sample: CORE_COLORS.white,
      note: `${contrastRatio(CORE_COLORS.white, CORE_COLORS.navy).toFixed(1)} AAA`,
    },
    { id: "core-sky", hex: CORE_COLORS.sky, label: t("colors.core.sky") },
    { id: "core-white", hex: CORE_COLORS.white, label: t("colors.core.white") },
  ]
  return (
    <Preview
      stageClassName="items-stretch bg-background"
      tabs={[
        {
          id: "preview",
          label: t("common.tabs.preview"),
          content: (
            <div className="grid w-full gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="grid grid-cols-3 gap-2">
                {items.map((item) => (
                  <Swatch key={item.id} {...item} size="lg" api={api} />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg bg-muted/50 p-4">
                <span
                  className="inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
                  style={{ background: BUTTON.primaryBackground, color: BUTTON.primaryText }}
                >
                  {t("colors.core.primary")}
                </span>
                <span className="inline-flex h-10 items-center rounded-full px-5 text-sm font-medium ring-1 ring-foreground/15">
                  {t("colors.core.secondary")}
                </span>
                <span className="w-full text-center text-xs text-muted-foreground">{t("colors.core.buttons")}</span>
              </div>
            </div>
          ),
        },
        { id: "values", label: t("common.tabs.values"), content: <Values api={api} rows={CORE_VARS} /> },
        {
          id: "code",
          label: t("common.tabs.code"),
          content: (
            <CodeBlock
              mono={geistMono.className}
              code={`/* CSS */\n${css(CORE_VARS.map(([n, h]) => [n, h]))}\n\n// TypeScript\nimport { BUTTON, CORE_COLORS } from "@/lib/brand/tokens"\nBUTTON.primaryBackground // "${BUTTON.primaryBackground}"`}
            />
          ),
        },
      ]}
    />
  )
}

const lake = getBrand("lakehouse")
const agents = getBrand("agents")

export function ColorsDoc() {
  const t = useBrandT()
  const api = useCopy()
  const roles = [
    { id: "accent", example: lake.accent },
    { id: "navy", example: CORE_COLORS.navy },
    { id: "greys", example: agents.neutrals[5] },
    { id: "status", example: STATUS.success.text },
  ]
  const greyOnWhite = contrastRatio(agents.neutrals[4], "#FFFFFF")
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("colors.roles.description")}</Lead>
      <RuleGrid cols={4}>
        <RuleCard title={t("colors.roles.accent.title")} line={t("colors.roles.accent.line")} stageStyle={{ background: lake.accent }}>
          <p className="max-w-[9rem] text-lg leading-tight font-medium tracking-[-0.03em] text-white">
            {t("colors.roles.sampleHeadline")}
          </p>
        </RuleCard>
        <RuleCard title={t("colors.roles.navy.title")} line={t("colors.roles.navy.line")} stageClassName="bg-white">
          <span
            className="inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            style={{ background: BUTTON.primaryBackground, color: BUTTON.primaryText }}
          >
            {t("colors.roles.sampleButton")}
          </span>
        </RuleCard>
        <RuleCard title={t("colors.roles.greys.title")} line={t("colors.roles.greys.line")} stageStyle={{ background: agents.neutrals[1] }}>
          <div className="w-36 rounded-lg bg-white p-3" style={{ boxShadow: `inset 0 0 0 1px ${agents.neutrals[3]}` }}>
            <p className="text-sm font-medium" style={{ color: agents.neutrals[7] }}>
              {t("colors.roles.sampleTitle")}
            </p>
            <p className="text-xs" style={{ color: agents.neutrals[5] }}>
              {t("colors.roles.sampleLine")}
            </p>
          </div>
        </RuleCard>
        <RuleCard title={t("colors.roles.status.title")} line={t("colors.roles.status.line")} stageClassName="bg-white">
          <div className="flex flex-col items-center gap-1.5">
            {(["success", "waiting", "error"] as const).map((k) => (
              <span
                key={k}
                className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{ color: STATUS[k].text, background: STATUS[k].background }}
              >
                {t(`shape.status.${k}`)}
              </span>
            ))}
          </div>
        </RuleCard>
      </RuleGrid>
      <SpecTable
        rowKey={(r) => r.id}
        rows={roles}
        columns={[
          {
            key: "role",
            label: t("colors.values.role"),
            render: (r) => (
              <span className="flex items-center gap-2">
                <span className="size-4 shrink-0 rounded-[4px] ring-1 ring-foreground/15" style={{ background: r.example }} />
                {t(`colors.roles.${r.id}.title`)}
              </span>
            ),
          },
          { key: "use", label: t("colors.values.use"), render: (r) => t(`colors.roles.${r.id}.line`) },
          { key: "where", label: t("colors.values.where"), wide: true, render: (r) => t(`colors.roles.${r.id}.where`) },
        ]}
      />

      <H2 id="shared">{t("colors.h.core")}</H2>
      <Lead>{t("colors.core.line")}</Lead>
      <CorePalette api={api} />

      <H2 id="palettes">{t("colors.h.palettes")}</H2>
      <Lead>{t("pages.colors.description")}</Lead>
      {BRANDS.map((b) => (
        <BrandPalette key={b.id} brand={b} api={api} />
      ))}

      <H2 id="do-dont">{t("common.h.dosDonts")}</H2>
      <Lead>{t("colors.contrast.description")}</Lead>
      <RuleGrid cols={2}>
        <RuleCard ok title={t("colors.contrast.good1")} line={`${contrastRatio("#FFFFFF", lake.accent).toFixed(1)} : 1`} stageStyle={{ background: lake.accent }}>
          <p className="text-xl font-medium tracking-[-0.03em] text-white">{t("colors.roles.sampleHeadline")}</p>
        </RuleCard>
        <RuleCard
          ok={false}
          title={t("colors.contrast.bad1")}
          line={`${greyOnWhite.toFixed(1)} : 1`}
          stageClassName="bg-white"
        >
          <p className="text-xl font-medium tracking-[-0.03em]" style={{ color: agents.neutrals[4] }}>
            {t("colors.roles.sampleHeadline")}
          </p>
        </RuleCard>
        <RuleCard
          ok
          title={t("colors.contrast.good2")}
          line={`${contrastRatio(agents.ink, agents.pale).toFixed(1)} : 1`}
          stageClassName="bg-white"
        >
          <span className="rounded-full px-3 py-1 text-sm font-medium" style={{ color: agents.ink, background: agents.pale }}>
            {t("colors.roles.sampleTitle")}
          </span>
        </RuleCard>
        <RuleCard ok={false} title={t("colors.contrast.bad2")} line={t("colors.contrast.bad2Line")} stageClassName="p-0">
          <div className="grid h-full min-h-36 w-full grid-cols-2">
            <div style={{ background: getBrand("claw").accent }} />
            <div style={{ background: getBrand("llmops").accent }} />
          </div>
        </RuleCard>
      </RuleGrid>
    </>
  )
}

/** Status colours as a reference table, shared with the Shape page. */
export function StatusTable() {
  const t = useBrandT()
  return (
    <SpecTable
      rowKey={(r) => r[0]}
      rows={Object.entries(STATUS)}
      columns={[
        {
          key: "status",
          label: t("colors.values.status"),
          render: ([id, s]) => (
            <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ color: s.text, background: s.background }}>
              {t(`shape.status.${id}`)}
            </span>
          ),
        },
        { key: "text", label: t("colors.values.text"), render: ([, s]) => <Value>{s.text}</Value> },
        { key: "bg", label: t("colors.values.background"), render: ([, s]) => <Value>{s.background}</Value> },
        {
          key: "ratio",
          label: t("colors.values.contrast"),
          wide: true,
          align: "right",
          render: ([, s]) => `${contrastRatio(s.text, s.background).toFixed(1)} : 1`,
        },
      ]}
    />
  )
}
