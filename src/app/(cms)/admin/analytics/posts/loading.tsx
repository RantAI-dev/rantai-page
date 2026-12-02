import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

/** The Posts page's one placeholder: the filter sentence, then the table's panel and rows. */
export default async function AnalyticsPostsLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div role="status" aria-label={t("loading")}>
      <div className="mb-5 flex h-8 items-center gap-2">
        <Skeleton className="h-8 w-24 max-sm:hidden" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="rounded-2xl bg-muted/60 px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4">
        <div className="mb-3 flex h-8 items-center gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="ml-auto h-8 w-16" />
        </div>
        <div className="grid gap-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[52px] w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
