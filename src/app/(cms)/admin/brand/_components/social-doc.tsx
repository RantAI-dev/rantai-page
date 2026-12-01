"use client"

import { EXAMPLE_POSTS } from "@/lib/brand/examples"
import { PATTERN_SIZE } from "@/lib/brand/patterns"
import { SOCIAL_FORMATS, getFormat } from "@/lib/brand/tokens"

import { H2, Lead, SpecTable, Value, useBrandT } from "./doc"
import { ExamplesBlock, Slide } from "./examples-section"
import { SizesBlock } from "./social-section"

const STEPS = ["safe", "headline", "visual", "logo", "link"] as const

/** Where each numbered marker sits on the Agents example, in design px. */
const MARKERS: Record<(typeof STEPS)[number], [number, number]> = {
  safe: [1040, 36],
  headline: [40, 112],
  visual: [100, 660],
  logo: [40, 1218],
  link: [1040, 1218],
}

function Marker({ n, x, y }: { n: number; x: number; y: number }) {
  const f = getFormat("instagram-portrait")
  return (
    <span
      aria-hidden
      className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#FF2D8A] text-xs font-semibold text-white shadow-[0_2px_8px_rgb(0_0_0/0.25)] tabular-nums"
      style={{ left: `${(x / f.width) * 100}%`, top: `${(y / f.height) * 100}%` }}
    >
      {n}
    </span>
  )
}

/** The Agents example post with its five parts numbered. */
function Anatomy() {
  const t = useBrandT()
  const post = EXAMPLE_POSTS.find((p) => p.id === "agents-approval")!
  return (
    <div className="mt-4 grid items-center gap-6 rounded-xl bg-muted/40 p-4 ring-1 ring-foreground/10 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:p-6">
      <div className="relative mx-auto w-full max-w-[15rem]">
        <Slide post={post} i={0} showSafe />
        {STEPS.map((k, i) => (
          <Marker key={k} n={i + 1} x={MARKERS[k][0]} y={MARKERS[k][1]} />
        ))}
      </div>
      <ol className="flex flex-col gap-3">
        {STEPS.map((k, i) => (
          <li key={k} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#FF2D8A] text-xs font-semibold text-white tabular-nums">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{t(`social.compose.steps.${k}.title`)}</span>
              <span className="block text-xs text-pretty text-muted-foreground">{t(`social.compose.steps.${k}.line`)}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function SocialDoc() {
  const t = useBrandT()
  return (
    <>
      <H2 id="usage">{t("common.h.usage")}</H2>
      <Lead>{t("social.compose.description")}</Lead>
      <Anatomy />

      <H2 id="sizes">{t("social.h.sizes")}</H2>
      <Lead>{t("social.sizes.description")}</Lead>
      <SizesBlock />
      <SpecTable
        rowKey={(f) => f.id}
        rows={[...SOCIAL_FORMATS]}
        columns={[
          {
            key: "format",
            label: t("social.table.format"),
            render: (f) => (
              <span>
                {f.platform} {f.name}
                <span className="block text-xs text-muted-foreground tabular-nums">
                  {f.width} × {f.height}
                </span>
              </span>
            ),
          },
          {
            key: "safe",
            label: t("social.table.safe"),
            render: (f) => (
              <Value>
                {f.safe.top === f.safe.left && f.safe.left === f.safe.right && f.safe.right === f.safe.bottom
                  ? `${f.safe.top} px`
                  : `${f.safe.top}/${f.safe.right}/${f.safe.bottom}/${f.safe.left}`}
              </Value>
            ),
          },
          {
            key: "avoid",
            label: t("social.table.avoid"),
            wide: true,
            render: (f) => (f.avoid.length ? f.avoid.map((z) => z.label).join(", ") : "–"),
          },
          {
            key: "logo",
            label: t("social.table.logo"),
            align: "right",
            render: (f) => `${f.logoTile} px · ${t(`social.table.corner.${f.logoCorner}`)}`,
          },
        ]}
      />
      <p className="mt-3 text-xs text-muted-foreground">{t("social.sizes.patternNote", { size: PATTERN_SIZE })}</p>

      <H2 id="examples">{t("social.h.examples")}</H2>
      <Lead>{t("social.examples.description")}</Lead>
      <ExamplesBlock />
    </>
  )
}
