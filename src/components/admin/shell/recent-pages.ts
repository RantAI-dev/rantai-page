/*
 * The ⌘K palette's Recent list, kept in this browser. Each page is stored with
 * its title's message key, so the list follows the admin's language.
 */

export type RecentPage = { href: string; labelKey: string }

const RECENT_KEY = "rantai-cms:recent-pages"
export const RECENT_MAX = 6

/** The list after a visit: the page first, listed once, at most `RECENT_MAX`. */
export function withRecent(list: RecentPage[], visit: RecentPage): RecentPage[] {
  return [visit, ...list.filter((r) => r.href !== visit.href)].slice(0, RECENT_MAX)
}

/** Only well-formed entries survive a hand-edited or old value. */
export function parseRecents(raw: string | null): RecentPage[] {
  try {
    const parsed: unknown = JSON.parse(raw || "[]")
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (r): r is RecentPage =>
          typeof r?.href === "string" && typeof r?.labelKey === "string"
      )
      .slice(0, RECENT_MAX)
  } catch {
    return []
  }
}

export function readRecents(): RecentPage[] {
  try {
    return parseRecents(localStorage.getItem(RECENT_KEY))
  } catch {
    return []
  }
}

export function writeRecent(visit: RecentPage): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(withRecent(readRecents(), visit)))
  } catch {
    // Private mode or a full quota: not remembered.
  }
}
