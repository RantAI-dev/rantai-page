import { cn } from "@/lib/utils"

/*
 * The sidebar's boxes, ported 1:1 from the RantAI Lakehouse console
 * (`app-shell/sidebar-classes.ts`), shared by the sidebar and the loading
 * shell so neither can drift from the other.
 *
 * Collapsing is one move (`SIDEBAR_MOTION` in `ui/sidebar.tsx`): the rows keep
 * the expanded layout in both states, left-aligned on one icon column (16 px
 * from the edge, the centre of the 48 px rail), so collapsing only narrows the
 * row's box and fades the label; no icon moves and no row jumps.
 */
export const SIDEBAR_CLASS = "border-r border-sidebar-border bg-sidebar shadow-sm"
export const SIDEBAR_CONTENT_CLASS = "min-w-0"
export const SIDEBAR_GROUP_CLASS = "gap-0 px-2 py-2"
export const SIDEBAR_MENU_CLASS = "mt-0 flex flex-col gap-0.5"
export const SIDEBAR_FOOTER_CLASS = "border-t border-sidebar-border p-2"
export const NAV_ROW_CLASS = "h-8 rounded-md px-2 py-1.5 text-sm tracking-normal"
/** The sidebar's two views (main menu, a section's pages), side by side: they slide together,
 * in the shell's UI curve, and stand still when motion is reduced (Lakehouse `WEB-18`). */
export const SIDEBAR_VIEW_PANE_CLASS =
  "absolute inset-0 flex min-h-0 flex-col transition-transform duration-[220ms] ease-ui motion-reduce:transition-none"


/** A row's colours: the active page lit, the others quiet until hovered. */
export function navRowClass(active: boolean): string {
  return cn(
    NAV_ROW_CLASS,
    active
      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
      : "font-normal text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
  )
}
