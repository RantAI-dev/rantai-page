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
// One compact row: a 24 px avatar, the name, a chevron, 32 px tall. Collapsed, it is the avatar
// alone, kept in the 32 px icon column by 4 px of padding (the faded name and chevron still take
// room, so centring would push the avatar out of the button's overflow-hidden box).
export const ACCOUNT_CARD_CLASS =
  "h-8 gap-2 rounded-lg px-1.5 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-start group-data-[collapsible=icon]:p-1!"
export const ACCOUNT_AVATAR_CLASS =
  "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-[10px] font-semibold text-primary"
export const NAV_ROW_CLASS = "h-8 rounded-md px-2 py-1.5 text-sm tracking-normal"
/** The sidebar's two views (main menu, a section's pages), side by side: they slide together,
 * in the shell's UI curve, and stand still when motion is reduced (Lakehouse `WEB-18`). */
export const SIDEBAR_VIEW_PANE_CLASS =
  "absolute inset-0 flex min-h-0 flex-col transition-transform duration-[220ms] ease-ui motion-reduce:transition-none"

/** Up to two initials of a display name or an email's local part, for the avatar. */
export function initialsOf(name: string | undefined): string {
  const words = (name ?? "")
    .split("@")[0]
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
  if (words.length === 0) return "?"
  const letters =
    words.length === 1
      ? [...words[0]].slice(0, 2)
      : [[...words[0]][0], [...words[words.length - 1]][0]]
  return letters.join("").toUpperCase()
}

/** A row's colours: the active page lit, the others quiet until hovered. */
export function navRowClass(active: boolean): string {
  return cn(
    NAV_ROW_CLASS,
    active
      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
      : "font-normal text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
  )
}
