"use client"

import * as React from "react"
import { Command } from "cmdk"
import { usePathname, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import { BookOpen, Clock, ExternalLink, FileText, ImageIcon, Languages, Monitor, Moon, Palette, PenTool, Search, Sun, Tag, UserPlus } from "lucide-react"

import { setAdminLocale } from "@/i18n/admin-locale-actions"
import { withGuideBrand } from "@/lib/brand/selection"
import { BRANDS } from "@/lib/brand/tokens"
import { guideBrandStore, useSwitchGuideBrand } from "@/components/admin/guide-brand-switcher"
import { ADMIN_NAV_GROUPS, pageTitleKey } from "./nav-config"
import { readRecents, writeRecent } from "./recent-pages"

const OPEN_EVENT = "rantai-cms:open-command"

/** Call from anywhere (the navbar's search box) to open the palette. */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

const GROUP_CLASS =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"

/**
 * ⌘K, ported from the Lakehouse console's command palette: jump to any CMS
 * page, start a new post, book, tag, team member, design or blog cover, switch the
 * theme or the language, or reopen a recent page.
 */
export function CommandPalette() {
  const t = useTranslations()
  const locale = useLocale()
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [recents, setRecents] = React.useState<ReturnType<typeof readRecents>>([])
  const router = useRouter()
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    const onOpen = () => setOpen(true)
    document.addEventListener("keydown", onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => {
      document.removeEventListener("keydown", onKey)
      window.removeEventListener(OPEN_EVENT, onOpen)
    }
  }, [])

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) setSearch("")
  }
  // The recent list, read each time the palette opens (by the shortcut or the search box).
  React.useEffect(() => {
    // Browser storage is read when the palette opens, not during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setRecents(readRecents())
  }, [open])

  // Record the pages visited, for the Recent list.
  React.useEffect(() => {
    const labelKey = pageTitleKey(pathname)
    if (!labelKey) return
    writeRecent({ href: pathname, labelKey })
  }, [pathname])

  // On the brand guide, its pages keep the brand on screen, and the brands are actions.
  const inGuide = pathname.startsWith("/admin/brand")
  const guideBrand = React.useSyncExternalStore(guideBrandStore.subscribe, guideBrandStore.get, () => null)
  const switchGuideBrand = useSwitchGuideBrand()
  const go = (href: string) => {
    onOpenChange(false)
    router.push(href.startsWith("/admin/brand") && guideBrand ? withGuideBrand(href, guideBrand) : href)
  }
  const run = (fn: () => void) => {
    onOpenChange(false)
    fn()
  }

  const otherLocale = locale === "id" ? "en" : "id"
  const otherLanguage = t(`admin.shell.language.${otherLocale}`)

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label={t("admin.shell.palette.label")}
      contentClassName="fixed left-1/2 top-[18%] z-[100] w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl"
      overlayClassName="fixed inset-0 z-[99] bg-black/40 backdrop-blur-sm"
    >
      <div className="flex items-center gap-2 border-b border-border px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Command.Input
          autoFocus
          placeholder={t("admin.shell.palette.placeholder")}
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          value={search}
          onValueChange={setSearch}
        />
        <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
          {t("admin.shell.palette.close")}
        </kbd>
      </div>

      <Command.List className="max-h-[54vh] overflow-y-auto p-1.5">
        <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
          {t("admin.shell.palette.empty")}
        </Command.Empty>

        <Command.Group heading={t("admin.shell.palette.actions")} className={GROUP_CLASS}>
          <PaletteItem icon={FileText} label={t("admin.shell.palette.newPost")} value="new post article blog write" onSelect={() => go("/admin/blog/new")} />
          <PaletteItem icon={BookOpen} label={t("admin.shell.palette.newBook")} value="new book" onSelect={() => go("/admin/books/new")} />
          <PaletteItem icon={Tag} label={t("admin.shell.palette.newTag")} value="new tag" onSelect={() => go("/admin/tags/new")} />
          <PaletteItem icon={UserPlus} label={t("admin.shell.palette.newMember")} value="new team member person" onSelect={() => go("/admin/team/new")} />
          <PaletteItem icon={PenTool} label={t("admin.shell.palette.newDesign")} value="new design studio post social brand" onSelect={() => go("/admin/studio")} />
          <PaletteItem icon={ImageIcon} label={t("admin.shell.palette.newCover")} value="new blog cover thumbnail image" onSelect={() => go("/admin/studio?size=blog-cover")} />
          {/* The full choice, "System" included: the navbar button only flips light and dark. */}
          {(["light", "dark", "system"] as const)
            .filter((mode) => mode !== theme)
            .map((mode) => (
              <PaletteItem
                key={mode}
                icon={mode === "light" ? Sun : mode === "dark" ? Moon : Monitor}
                label={t(`admin.shell.palette.theme.${mode}`)}
                value={`theme ${mode} tema ${mode === "light" ? "terang" : mode === "dark" ? "gelap" : "sistem"}`}
                onSelect={() => run(() => setTheme(mode))}
              />
            ))}
          <PaletteItem
            icon={Languages}
            label={t("admin.shell.palette.language", { language: otherLanguage })}
            value={`language bahasa ${otherLanguage}`}
            onSelect={() => run(() => void setAdminLocale(otherLocale))}
          />
          <PaletteItem
            icon={ExternalLink}
            label={t("admin.shell.palette.openSite")}
            value="open site website rantai.dev"
            onSelect={() => run(() => window.open("/", "_blank", "noopener"))}
          />
        </Command.Group>

        {inGuide ? (
          <Command.Group heading={t("admin.nav.brand")} className={GROUP_CLASS}>
            {BRANDS.filter((b) => b.id !== guideBrand).map((b) => (
              <PaletteItem
                key={b.id}
                icon={Palette}
                label={t("brand.switcher.palette", { name: b.name })}
                value={`brand ${b.name} ${b.id}`}
                onSelect={() => run(() => switchGuideBrand(b.id))}
              />
            ))}
          </Command.Group>
        ) : null}

        {recents.length ? (
          <Command.Group heading={t("admin.shell.palette.recent")} className={GROUP_CLASS}>
            {recents.map((r) => (
              <PaletteItem key={r.href} icon={Clock} label={t(r.labelKey)} value={`recent ${t(r.labelKey)} ${r.href}`} onSelect={() => go(r.href)} />
            ))}
          </Command.Group>
        ) : null}

        {ADMIN_NAV_GROUPS.some((g) => g.items.length === 1) ? (
          <Command.Group heading={t("admin.shell.palette.pages")} className={GROUP_CLASS}>
            {ADMIN_NAV_GROUPS.filter((g) => g.items.length === 1).map((g) => {
              const item = g.items[0]
              return <PaletteItem key={item.id} icon={item.icon} label={t(item.labelKey)} value={`${t(item.labelKey)} ${item.href}`} onSelect={() => go(item.href)} />
            })}
          </Command.Group>
        ) : null}
        {ADMIN_NAV_GROUPS.filter((g) => g.items.length > 1).map((g) => (
          <Command.Group key={g.id} heading={t(g.labelKey)} className={GROUP_CLASS}>
            {g.items.map((item) => (
              <PaletteItem
                key={item.id}
                icon={item.icon}
                label={t(item.labelKey)}
                value={`${t(g.labelKey)} ${t(item.labelKey)} ${item.href}`}
                onSelect={() => go(item.href)}
              />
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  )
}

function PaletteItem({
  icon: Icon,
  label,
  value,
  onSelect,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  onSelect: () => void
}) {
  return (
    <Command.Item
      value={`${label} ${value}`}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </Command.Item>
  )
}
