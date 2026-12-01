"use client"

import type { CSSProperties, ReactNode } from "react"

import { CORE_COLORS, LOGO_RULES, MONO_COLORS, getBrand, type Brand } from "@/lib/brand/tokens"

import { Logo, LogoTile } from "./brand-mark"
import { CodeBlock, DownloadChip, H2, H3, Lead, Preview, RuleCard, RuleGrid, SpecTable, Value, useBrandT, useGuideBrand } from "./doc"
import { geistMono } from "./fonts"


function FileRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-foreground/10 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-3">
      <span className="w-16 shrink-0 text-sm text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function Files({ brand }: { brand: Brand }) {
  const t = useBrandT()
  const { downloads } = brand
  const chips = (kind: string, svg: string | undefined, png: Readonly<Record<number, string>>) => (
    <>
      {svg ? <DownloadChip href={svg} file={`${brand.name} ${kind}.svg`} label="SVG" /> : null}
      {Object.entries(png).map(([size, href]) => (
        <DownloadChip key={size} href={href} file={`${brand.name} ${kind} ${size}.png`} label={`PNG ${size}`} />
      ))}
    </>
  )
  return (
    <div className="rounded-xl px-4 ring-1 ring-foreground/10">
      <FileRow label={t("logos.files.logo")}>
        {chips("logo", brand.logo.format === "svg" ? brand.logo.src : undefined, downloads.png)}
      </FileRow>
      <FileRow label={t("logos.files.tile")}>{chips("tile", downloads.tileSvg, downloads.tilePng)}</FileRow>
      <FileRow label={t("logos.files.white")}>
        {chips("logo white", downloads.mono.white.svg, downloads.mono.white.png)}
      </FileRow>
      <FileRow label={t("logos.files.black")}>
        {chips("logo black", downloads.mono.black.svg, downloads.mono.black.png)}
      </FileRow>
      {brand.logo.format === "png" ? (
        <p className="pb-3 text-xs text-muted-foreground">{t("logos.files.vectorPending")}</p>
      ) : null}
    </div>
  )
}

function codeFor(brand: Brand) {
  return `import { getBrand } from "@/lib/brand/tokens"

const ${brand.id} = getBrand("${brand.id}")
${brand.id}.logo.src               // "${brand.logo.src}"
${brand.id}.downloads.tilePng[512] // "${brand.downloads.tilePng[512]}"
${brand.id}.downloads.mono.white   // watermark, photo, print only

// React, in this repo:
// on light  <Logo brand={${brand.id}} className="h-8" />
// on colour <LogoTile brand={${brand.id}} className="w-12" />`
}

function BrandLogo({ brand }: { brand: Brand }) {
  const t = useBrandT()
  return (
    <>
      <H3 id={`logo-${brand.id}`}>{brand.name}</H3>
      <Preview
        stageClassName="min-h-0 p-0"
        tabs={[
          {
            id: "preview",
            label: t("common.tabs.preview"),
            content: (
              <div className="grid w-full grid-cols-2">
                <div
                  className="grid min-h-40 place-items-center"
                  style={{ background: brand.neutrals[0] }}
                  title={t("logos.files.onLight")}
                >
                  <Logo brand={brand} className="h-14" />
                </div>
                <div
                  className="grid min-h-40 place-items-center"
                  style={{ background: brand.accent }}
                  title={t("logos.files.onColour")}
                >
                  <LogoTile brand={brand} decorative className="w-20" />
                </div>
              </div>
            ),
          },
          { id: "files", label: t("common.tabs.files"), content: <Files brand={brand} /> },
          {
            id: "code",
            label: t("common.tabs.code"),
            content: <CodeBlock code={codeFor(brand)} mono={geistMono.className} />,
          },
        ]}
      />
    </>
  )
}

const DONTS: { key: string; render: (demo: Brand) => ReactNode }[] = [
  {
    key: "tinted",
    render: (demo) => {
      const mask = `url("${encodeURI(demo.logo.src)}") center / contain no-repeat`
      return (
        <span className="grid aspect-square w-14 place-items-center bg-white" style={{ borderRadius: "22%" }}>
          {/* Tinted in the brand's accent (RantAI's accent is black, a mono colour, so its logo
              blue stands in to show the mistake). */}
          <span
            className="block size-[62%]"
            style={{ background: demo.id === "rantai" ? CORE_COLORS.sky : demo.accent, mask, WebkitMask: mask }}
          />
        </span>
      )
    },
  },
  {
    key: "stretched",
    render: (demo) => <LogoTile brand={demo} decorative className="w-14 [&_img]:[transform:scaleX(1.45)]" />,
  },
  {
    key: "recoloured",
    render: (demo) => (
      <LogoTile brand={demo} decorative className="w-14 [&_img]:[filter:hue-rotate(150deg)_saturate(1.6)]" />
    ),
  },
  {
    key: "effects",
    render: (demo) => (
      <LogoTile
        brand={demo}
        decorative
        className="w-14"
        style={{ boxShadow: "0 0 0 3px #ffd400, 0 8px 22px rgb(0 0 0 / .55)", transform: "rotate(-8deg)" }}
      />
    ),
  },
  { key: "noTile", render: (demo) => <Logo brand={demo} decorative className="h-9" /> },
  {
    key: "notSquare",
    render: (demo) => (
      <span
        className="grid h-14 w-24 place-items-center"
        style={{ background: "#fff", borderRadius: 10 } as CSSProperties}
      >
        <Logo brand={demo} decorative className="h-8" />
      </span>
    ),
  },
]

function MonoVisual({ color, demo }: { color: "white" | "black"; demo: Brand }) {
  const src = demo.downloads.mono[color].svg ?? demo.downloads.mono[color].png[512]
  const ratio = `${demo.logo.width} / ${demo.logo.height}`
  if (color === "white")
    return (
      <div className="absolute inset-0" style={{ background: "#2F3C40" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
        <img
          src={encodeURI(src)}
          alt=""
          className="absolute right-4 bottom-6 h-5 opacity-90"
          style={{ aspectRatio: ratio }}
        />
        {/* A video's progress bar, so the swatch reads as a frame. */}
        <span aria-hidden className="absolute inset-x-4 bottom-3 h-0.5 rounded-full bg-white/25">
          <span className="block h-full w-2/5 rounded-full bg-white/80" />
        </span>
      </div>
    )
  // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
  return <img src={encodeURI(src)} alt="" className="h-10" style={{ aspectRatio: ratio }} />
}

/** A dark app's sidebar header, with the company's mono-white logo, as in this CMS. */
function DarkAppUi() {
  const rantai = getBrand("rantai")
  const white = rantai.downloads.mono.white.png[512]
  return (
    <div className="absolute inset-0 flex flex-col bg-[#0A0A0A]">
      <div className="flex h-11 items-center gap-2 border-b border-white/10 px-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static PNG */}
        <img src={white} alt="" className="size-6" />
        <span className="text-sm font-semibold text-white">{rantai.name}</span>
      </div>
      <div className="flex flex-col gap-1.5 p-3">
        {[56, 40, 48].map((w) => (
          <span key={w} className="h-2 rounded-full bg-white/12" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  )
}

export function LogosDoc() {
  const t = useBrandT()
  const demo = useGuideBrand()
  const pad = `${LOGO_RULES.clearSpace * 64}px`
  const spec = [
    { id: "clearSpace", value: t("logos.spec.clearSpaceValue", { share: "¼" }) },
    { id: "minLogo", value: `${LOGO_RULES.minHeightPx} px` },
    { id: "minTile", value: `${LOGO_RULES.minTilePx} px` },
    { id: "tileRadius", value: `${LOGO_RULES.tile.radius * 100}%` },
    { id: "tileContent", value: `${LOGO_RULES.tile.content * 100}%` },
    { id: "mono", value: `${MONO_COLORS.white} · ${MONO_COLORS.black}` },
  ]
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("logos.where.description")}</Lead>
      <RuleGrid>
        <RuleCard
          title={t("logos.where.light.title")}
          line={t("logos.where.light.line")}
          stageStyle={{ background: demo.neutrals[0] }}
        >
          <Logo brand={demo} decorative className="h-12" />
        </RuleCard>
        <RuleCard
          title={t("logos.where.colour.title")}
          line={t("logos.where.colour.line")}
          stageStyle={{ background: demo.accent }}
        >
          <LogoTile brand={demo} decorative className="w-16" />
        </RuleCard>
        <RuleCard title={t("logos.where.mono.title")} line={t("logos.where.mono.line")}>
          <MonoVisual color="white" demo={demo} />
        </RuleCard>
      </RuleGrid>

      <H2 id="files">{t("logos.h.files")}</H2>
      <Lead>{t("logos.files.description")}</Lead>
      <BrandLogo brand={demo} />

      <H2 id="clear-space">{t("logos.h.spec")}</H2>
      <Lead>{t("logos.clear.line")}</Lead>
      <RuleGrid cols={2}>
        <RuleCard title={t("logos.clear.space")} stageClassName="bg-white">
          <div className="relative rounded-md outline-1 outline-sky-500/70 outline-dashed" style={{ padding: pad }}>
            <div className="absolute inset-0 rounded-md bg-sky-500/10" aria-hidden />
            <div className="relative bg-white">
              <Logo brand={demo} className="h-14" />
            </div>
          </div>
        </RuleCard>
        <RuleCard
          title={t("logos.clear.smallest", { logo: LOGO_RULES.minHeightPx, tile: LOGO_RULES.minTilePx })}
          stageClassName="bg-white"
        >
          <div className="flex items-end gap-6">
            <Logo brand={demo} decorative style={{ height: LOGO_RULES.minHeightPx }} />
            <LogoTile
              brand={demo}
              decorative
              className="ring-1 ring-black/10"
              style={{ width: LOGO_RULES.minTilePx }}
            />
          </div>
        </RuleCard>
      </RuleGrid>
      <SpecTable
        rowKey={(r) => r.id}
        rows={spec}
        columns={[
          { key: "rule", label: t("common.table.rule"), render: (r) => t(`logos.spec.${r.id}`) },
          { key: "value", label: t("common.table.value"), render: (r) => <Value>{r.value}</Value> },
        ]}
      />

      <H2 id="one-colour">{t("logos.mono.title")}</H2>
      <Lead>{t("logos.mono.rule")}</Lead>
      <RuleGrid>
        <RuleCard ok title={t("logos.mono.white")} line={t("logos.mono.whiteLine")}>
          <MonoVisual color="white" demo={demo} />
        </RuleCard>
        <RuleCard
          ok
          title={t("logos.mono.black")}
          line={t("logos.mono.blackLine")}
          stageStyle={{ background: "#EFEFEA" }}
        >
          <MonoVisual color="black" demo={demo} />
        </RuleCard>
        <RuleCard ok title={t("logos.mono.uiTitle")} line={t("logos.mono.uiLine")} stageClassName="p-0">
          <DarkAppUi />
        </RuleCard>
      </RuleGrid>

      <H2 id="do-dont">{t("common.h.dosDonts")}</H2>
      <Lead>{t("logos.donts.description")}</Lead>
      <RuleGrid>
        {DONTS.map((d) => (
          <RuleCard
            key={d.key}
            ok={false}
            title={t(`logos.donts.${d.key}`)}
            line={t(`logos.donts.why.${d.key}`)}
            stageClassName="min-h-32"
            stageStyle={{ background: demo.accent }}
          >
            {d.render(demo)}
          </RuleCard>
        ))}
      </RuleGrid>
    </>
  )
}
