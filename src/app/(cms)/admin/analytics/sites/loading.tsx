import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

/** The Sites page's one placeholder: the filter sentence, a card per site, then the pages list. */
export default async function AnalyticsSitesLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div role="status" aria-label={t("loading")}>
      <div className="mb-5 flex h-8 items-center gap-2">
        <Skeleton className="h-8 w-24 max-sm:hidden" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[286px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-3 h-[420px] rounded-2xl" />
    </div>
  )
}
