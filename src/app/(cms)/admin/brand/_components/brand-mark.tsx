import Image from "next/image"
import type { CSSProperties } from "react"

import { LOGO_RULES, type Brand } from "@/lib/brand/tokens"
import { cn } from "@/lib/utils"

const src = (brand: Brand) => encodeURI(brand.logo.src)

/** The official logo at its true aspect ratio. Size it with a height (or
 * width) class; the other side follows. */
export function Logo({
  brand,
  className,
  style,
  decorative = false,
}: {
  brand: Brand
  className?: string
  style?: CSSProperties
  decorative?: boolean
}) {
  return (
    <span
      className={cn("relative block shrink-0", className)}
      style={{ aspectRatio: `${brand.logo.width} / ${brand.logo.height}`, ...style }}
    >
      <Image
        src={src(brand)}
        alt={decorative ? "" : `${brand.name} logo`}
        fill
        unoptimized
        draggable={false}
        className="object-contain select-none"
      />
    </span>
  )
}

/** The logo centred on the square white tile used on dark or coloured
 * backgrounds. Size it with a width class or style. */
export function LogoTile({
  brand,
  className,
  style,
  decorative = false,
}: {
  brand: Brand
  className?: string
  style?: CSSProperties
  decorative?: boolean
}) {
  const content = `${LOGO_RULES.tile.content * 100}%`
  return (
    <span
      className={cn("grid aspect-square shrink-0 place-items-center", className)}
      style={{
        background: LOGO_RULES.tile.background,
        borderRadius: `${LOGO_RULES.tile.radius * 100}%`,
        ...style,
      }}
    >
      <span className="relative" style={{ width: content, height: content }}>
        <Image
          src={src(brand)}
          alt={decorative ? "" : `${brand.name} logo`}
          fill
          unoptimized
          draggable={false}
          className="object-contain select-none"
        />
      </span>
    </span>
  )
}
