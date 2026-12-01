import type { CSSProperties } from "react"
import { X } from "lucide-react"

import { BRANDS, LOGO_RULES, getBrand, type Brand } from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Logo, LogoTile } from "./brand-mark"
import { CARD, GroupLabel, GuideSection } from "./guide-section"

function DownloadChip({ href, file, label }: { href: string; file: string; label: string }) {
  return (
    <a
      href={encodeURI(href)}
      download={file}
      className={cn(
        buttonVariants({ variant: "outline", size: "xs" }),
        "tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
      )}
      aria-label={`Download ${file}`}
    >
      {label}
    </a>
  )
}

function DownloadRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-9 shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function LogoRow({ brand }: { brand: Brand }) {
  const { downloads } = brand
  const ext = brand.logo.format
  return (
    <li className={cn(CARD, "grid gap-px overflow-hidden bg-border sm:grid-cols-[1fr_1fr_minmax(15rem,1.1fr)]")}>
      <div className="grid grid-cols-2 gap-px sm:contents">
        <div
          className="grid min-h-28 place-items-center sm:min-h-32"
          style={{ background: brand.neutrals[0] }}
          title="On light"
        >
          <Logo brand={brand} className="h-12" />
        </div>
        <div
          className="grid min-h-28 place-items-center sm:min-h-32"
          style={{ background: brand.accent }}
          title="On colour: always in the white tile"
        >
          <LogoTile brand={brand} decorative className="w-16" />
        </div>
      </div>
      <div className="flex flex-col justify-center gap-2 bg-card p-4">
        <p className="font-medium">{brand.name}</p>
        <DownloadRow label="Logo">
          {brand.logo.format === "svg" ? (
            <DownloadChip href={brand.logo.src} file={`${brand.name} logo.svg`} label="SVG" />
          ) : null}
          {Object.entries(downloads.png).map(([size, href]) => (
            <DownloadChip
              key={size}
              href={href}
              file={`${brand.name} logo ${size}.png`}
              label={`PNG ${size}`}
            />
          ))}
        </DownloadRow>
        <DownloadRow label="Tile">
          {downloads.tileSvg ? (
            <DownloadChip href={downloads.tileSvg} file={`${brand.name} tile.svg`} label="SVG" />
          ) : null}
          {Object.entries(downloads.tilePng).map(([size, href]) => (
            <DownloadChip
              key={size}
              href={href}
              file={`${brand.name} tile ${size}.png`}
              label={`PNG ${size}`}
            />
          ))}
        </DownloadRow>
        {ext === "png" ? (
          <p className="text-xs text-muted-foreground">Vector file pending · PNG only for now</p>
        ) : null}
      </div>
    </li>
  )
}

const demo = getBrand("agents")

const DONTS: { label: string; render: () => React.ReactNode }[] = [
  {
    label: "Whitened",
    render: () => (
      <Logo brand={demo} decorative className="h-8" style={{ filter: "brightness(0) invert(1)" }} />
    ),
  },
  {
    label: "Stretched",
    render: () => (
      <LogoTile brand={demo} decorative className="w-12 [&_img]:[transform:scaleX(1.45)]" />
    ),
  },
  {
    label: "Recoloured",
    render: () => (
      <LogoTile
        brand={demo}
        decorative
        className="w-12 [&_img]:[filter:hue-rotate(150deg)_saturate(1.6)]"
      />
    ),
  },
  {
    label: "Effects",
    render: () => (
      <LogoTile
        brand={demo}
        decorative
        className="w-12"
        style={{ boxShadow: "0 0 0 3px #ffd400, 0 8px 22px rgb(0 0 0 / .55)", transform: "rotate(-8deg)" }}
      />
    ),
  },
  {
    label: "No tile",
    render: () => <Logo brand={demo} decorative className="h-8" />,
  },
  {
    label: "Not square",
    render: () => (
      <span
        className="grid h-12 w-20 place-items-center"
        style={{ background: "#fff", borderRadius: 10 } as CSSProperties}
      >
        <Logo brand={demo} decorative className="h-7" />
      </span>
    ),
  },
]

function ClearSpace() {
  const pad = `${LOGO_RULES.clearSpace * 64}px`
  return (
    <div className={cn(CARD, "p-4")}>
      <GroupLabel>Clear space and size</GroupLabel>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
        <figure className="flex flex-col items-start gap-2">
          <div className="relative rounded-md bg-white outline-1 outline-dashed outline-sky-500/70" style={{ padding: pad }}>
            <div className="absolute inset-0 rounded-md bg-sky-500/10" aria-hidden />
            <div className="relative bg-white">
              <Logo brand={demo} className="h-16" />
            </div>
          </div>
          <figcaption className="text-xs text-muted-foreground">Keep ¼ of the logo height clear</figcaption>
        </figure>
        <figure className="flex flex-col items-start gap-2">
          <div className="flex items-end gap-5 rounded-md bg-white p-3 ring-1 ring-foreground/10">
            <Logo brand={demo} decorative style={{ height: LOGO_RULES.minHeightPx }} />
            <LogoTile
              brand={demo}
              decorative
              className="ring-1 ring-black/10"
              style={{ width: LOGO_RULES.minTilePx }}
            />
          </div>
          <figcaption className="text-xs text-muted-foreground tabular-nums">
            Smallest: logo {LOGO_RULES.minHeightPx} px tall · tile {LOGO_RULES.minTilePx} px
          </figcaption>
        </figure>
      </div>
    </div>
  )
}

function DontStrip() {
  return (
    <div className={cn(CARD, "p-4")}>
      <GroupLabel>Don&apos;t</GroupLabel>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {DONTS.map((item) => (
          <li key={item.label} className="flex flex-col gap-1.5">
            <div
              className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-lg"
              style={{ background: demo.accent }}
            >
              {item.render()}
              <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-[#C42B1C] text-white shadow-sm">
                <X className="size-3" strokeWidth={3} aria-hidden />
              </span>
            </div>
            <span className="text-xs text-muted-foreground">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LogosSection() {
  return (
    <GuideSection
      id="logos"
      title="Logos"
      description="Always the full-colour file. On a dark or coloured background, put it in the square white tile."
    >
      <ul className="flex flex-col gap-3">
        {BRANDS.map((brand) => (
          <LogoRow key={brand.id} brand={brand} />
        ))}
      </ul>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ClearSpace />
        <DontStrip />
      </div>
    </GuideSection>
  )
}
