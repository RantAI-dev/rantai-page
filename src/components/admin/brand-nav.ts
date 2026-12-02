import { BookOpen, Clapperboard, Grid3x3, LayoutGrid, MessageSquareQuote, Palette, Shapes, SquareDashed, Type } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { BRAND_PAGE_IDS, brandPagePath, type BrandPageId } from "@/lib/brand/pages"

/** The brand guide's sub-pages, for the admin sidebar and the guide itself.
 * `label` is the English name; translated labels are `brand` messages
 * `nav.<id>`. */
export interface BrandNavItem {
  id: BrandPageId
  path: string
  label: string
  icon: LucideIcon
}

const LABELS: Record<BrandPageId, string> = {
  overview: "Overview",
  logos: "Logos",
  colors: "Colours",
  typography: "Typography",
  patterns: "Patterns",
  social: "Social posts",
  videos: "Videos",
  voice: "Voice",
  shape: "Shape and status",
}

const ICONS: Record<BrandPageId, LucideIcon> = {
  overview: BookOpen,
  logos: Shapes,
  colors: Palette,
  typography: Type,
  patterns: Grid3x3,
  social: LayoutGrid,
  videos: Clapperboard,
  voice: MessageSquareQuote,
  shape: SquareDashed,
}

export const BRAND_PAGES: readonly BrandNavItem[] = BRAND_PAGE_IDS.map((id) => ({
  id,
  path: brandPagePath(id),
  label: LABELS[id],
  icon: ICONS[id],
}))
