import * as React from "react"

const STORAGE_KEY = "rantai-cms:sidebar-groups"

/**
 * Which sidebar sections are expanded, remembered across visits (ported from
 * the Lakehouse console's `use-sidebar-groups`).
 *
 * 1. The section holding the current page is always open, whatever is stored,
 *    so the sidebar always shows where you are.
 * 2. Everything else is the person's choice; several may be open at once.
 *
 * Read in an effect, not during render, so the server and the first client
 * render agree.
 */
export function useSidebarGroups({
  activeId,
  defaultOpenIds,
}: {
  activeId: string | undefined
  defaultOpenIds: string[]
}) {
  const [stored, setStored] = React.useState<string[] | null>(null)

  React.useEffect(() => {
    let next: string[] = defaultOpenIds
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : null
      if (Array.isArray(parsed) && parsed.every((v) => typeof v === "string")) {
        next = parsed as string[]
      }
    } catch {
      // Private mode or a corrupt value: the defaults.
    }
    // A one-time read of the browser's storage after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(next)
    // Defaults are only consulted on the first read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openIds = React.useMemo(() => {
    const base = new Set(stored ?? defaultOpenIds)
    if (activeId) base.add(activeId)
    return base
  }, [stored, defaultOpenIds, activeId])

  const toggle = React.useCallback(
    (id: string) => {
      setStored((current) => {
        const next = new Set(current ?? defaultOpenIds)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        const list = [...next]
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
        } catch {
          // Not remembered, still works for this visit.
        }
        return list
      })
    },
    [defaultOpenIds]
  )

  const isOpen = React.useCallback((id: string) => openIds.has(id), [openIds])

  return { isOpen, toggle }
}
