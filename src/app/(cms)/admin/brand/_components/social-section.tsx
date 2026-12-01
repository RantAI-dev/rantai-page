"use client"

import { useId, useState, type CSSProperties } from "react"
import { Download } from "lucide-react"

import {
  BRANDS,
  socialSizes,
  type Brand,
  type SocialFormat,
  type SocialSize,
} from "@/lib/brand/tokens"
import { buttonVariants } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { LogoTile } from "./brand-mark"
import { useBrandT } from "./doc"

const CARD = "rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"

const SIZES = socialSizes()
const ROWS = [
  SIZES.filter((s) => s.width <= s.height),
  SIZES.filter((s) => s.width > s.height),
]

/** The safe area (dashed) and the zones the app's own interface covers
 * (striped), laid over a post drawn to scale. */
export function SafeOverlay({
  format: f,
  show,
  onLight = false,
}: {
  format: SocialFormat
  show: boolean
  /** Draw the guide dark, for posts with a light background. */
  onLight?: boolean
}) {
  const ink = onLight ? "5 10 48" : "255 255 255"
  const { width: w, height: h, safe: s } = f
  const inset: CSSProperties = {
    top: `${(s.top / h) * 100}%`,
    right: `${(s.right / w) * 100}%`,
    bottom: `${(s.bottom / h) * 100}%`,
    left: `${(s.left / w) * 100}%`,
  }
  return (
    <div
      aria-hidden
      data-safe-overlay
      className={cn(
        "pointer-events-none absolute inset-0 transition-opacity duration-200 ease-out",
        show ? "opacity-100" : "opacity-0"
      )}
    >
      {f.avoid.map((z) => (
        <div
          key={z.label}
          title={z.label}
          className="absolute"
          style={{
            left: `${(z.x / w) * 100}%`,
            top: `${(z.y / h) * 100}%`,
            width: `${(z.width / w) * 100}%`,
            height: `${(z.height / h) * 100}%`,
            background:
              `repeating-linear-gradient(135deg, rgb(${ink} / .22) 0 6px, rgb(${ink} / .06) 6px 12px)`,
          }}
        />
      ))}
      <div
        className="absolute rounded-[2px] border border-dashed"
        style={{ ...inset, borderColor: `rgb(${ink} / .7)` }}
      />
    </div>
  )
}

/** A sample post drawn to scale. Every length is the design-pixel value
 * converted to container units, so the preview is exact at any width. */
function PostPreview({ size, brand, showSafe }: { size: SocialSize; brand: Brand; showSafe: boolean }) {
  const t = useBrandT()
  const { width: w, height: h } = size
  const f = size.formats[0]
  const s = f.safe
  const min = Math.min(w, h)
  // Headline size in design px: wide formats size from their height.
  const head = w > h ? h * 0.1 : w * 0.074
  const cq = (px: number) => `${((px / w) * 100).toFixed(3)}cqw`
  const inset: CSSProperties = {
    top: `${(s.top / h) * 100}%`,
    right: `${(s.right / w) * 100}%`,
    bottom: `${(s.bottom / h) * 100}%`,
    left: `${(s.left / w) * 100}%`,
  }
  const tile = <LogoTile brand={brand} decorative style={{ width: cq(f.logoTile) }} />
  const eyebrow = (
    <span style={{ fontSize: cq(head * 0.42), opacity: 0.8, fontWeight: 500, letterSpacing: "-0.01em" }}>
      {brand.name}
    </span>
  )
  const headline = (
    <span
      style={{
        fontSize: cq(head),
        lineHeight: 1.04,
        letterSpacing: "-0.04em",
        fontWeight: 500,
        maxWidth: "15em",
        textWrap: "balance",
      }}
    >
      {brand.sampleHeadline}
    </span>
  )
  return (
    <div
      className="relative w-full overflow-hidden rounded-[10px] text-white transition-colors duration-300 ease-out"
      style={{ aspectRatio: `${w} / ${h}`, containerType: "inline-size", background: brand.accent }}
      role="img"
      aria-label={t("social.sizes.sample", { name: brand.name, width: w, height: h })}
    >
      <div className="absolute flex flex-col justify-between" style={inset}>
        {f.logoCorner === "top-left" ? (
          <>
            {tile}
            <div className="flex flex-col" style={{ gap: cq(min * 0.02) }}>
              {eyebrow}
              {headline}
            </div>
          </>
        ) : (
          <>
            {eyebrow}
            <div className="flex flex-col items-start" style={{ gap: cq(min * 0.05) }}>
              {headline}
              {tile}
            </div>
          </>
        )}
      </div>
      <SafeOverlay format={f} show={showSafe} />
    </div>
  )
}

function SizeCard({ size, brand, showSafe }: { size: SocialSize; brand: Brand; showSafe: boolean }) {
  const aspect = size.width / size.height
  const platforms = size.formats.map((f) => `${f.platform} ${f.name}`).join(" · ")
  const t = useBrandT()
  const file = `RantAI layout guide ${size.width}x${size.height}.png`
  return (
    <li
      className={cn(
        CARD,
        "flex min-w-0 flex-col gap-2.5 p-2.5 md:basis-0",
        // On a phone, tall formats stop at about 26rem high.
        "max-md:mx-auto max-md:w-full max-md:max-w-[min(100%,calc(26rem*var(--ar)))]"
      )}
      style={{ flexGrow: aspect, "--ar": aspect } as CSSProperties}
    >
      <PostPreview size={size} brand={brand} showSafe={showSafe} />
      <div className="flex min-w-0 items-center gap-2 px-1">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium tabular-nums">
            {size.width} × {size.height}
          </p>
          <p className="truncate text-xs text-muted-foreground" title={platforms}>
            {platforms}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href={size.guide}
              download={file}
              aria-label={t("social.sizes.downloadGuide", { width: size.width, height: size.height })}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "transition-[background-color,transform] duration-150 ease-out active:scale-[0.94]"
              )}
            >
              <Download />
            </a>
          </TooltipTrigger>
          <TooltipContent>{t("social.sizes.guide")}</TooltipContent>
        </Tooltip>
      </div>
    </li>
  )
}

function BrandSwitch({ value, onChange }: { value: Brand; onChange: (b: Brand) => void }) {
  const t = useBrandT()
  return (
    <div role="radiogroup" aria-label={t("social.sizes.brand")} className="flex rounded-full bg-muted p-1">
      {BRANDS.map((brand) => {
        const active = brand.id === value.id
        return (
          <button
            key={brand.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={brand.name}
            onClick={() => onChange(brand)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap outline-none sm:px-2.5",
              "transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-background text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LogoTile brand={brand} decorative className="w-5 ring-1 ring-foreground/10" />
            <span className="hidden xl:inline">{brand.name}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Every post size, drawn to scale, with the safe area and a layout guide
 * to download. */
export function SizesBlock() {
  const t = useBrandT()
  const [brand, setBrand] = useState<Brand>(BRANDS[1])
  const [showSafe, setShowSafe] = useState(true)
  const switchId = useId()
  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BrandSwitch value={brand} onChange={setBrand} />
        <div className="flex items-center gap-2">
          <Switch id={switchId} checked={showSafe} onCheckedChange={setShowSafe} />
          <Label htmlFor={switchId} className="text-xs whitespace-nowrap">
            {t("common.safeArea")}
          </Label>
        </div>
      </div>
      {ROWS.map((row, i) => (
        <ul key={i} className="flex flex-col gap-3 md:flex-row">
          {row.map((size) => (
            <SizeCard key={`${size.width}x${size.height}`} size={size} brand={brand} showSafe={showSafe} />
          ))}
        </ul>
      ))}
    </div>
  )
}
