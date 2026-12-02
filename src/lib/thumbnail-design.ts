// The recipe the old Thumbnail generator saved (table thumbnail_designs).
// The generator is gone: Brand Studio makes covers now, and these rows are
// shown view only under Studio → Old covers. Kept for the type of the column
// and for blob clean-up, which still keeps the images they point to.

export const THUMBNAIL_DESIGN_VERSION = 1;

export type ThumbnailDecorationKey =
  | "circles"
  | "squares"
  | "hexagons"
  | "grid"
  | "diagonals"
  | "crosshatch"
  | "waves"
  | "triangles"
  | "chevrons"
  | "rings"
  | "plus"
  | "starburst"
  | "none";

export interface ThumbnailDesignConfig {
  version: typeof THUMBNAIL_DESIGN_VERSION;
  color: string;
  decorationType: "builtin" | "custom";
  deco: ThumbnailDecorationKey;
  customDecoUrl: string | null;
  customDecoSize: number;
  customDecoOpacity: number;
  noiseEnabled: boolean;
  noiseIntensity: number;
  assetUrl: string;
  assetSize: number;
}
