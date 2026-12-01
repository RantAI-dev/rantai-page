import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

/**
 * While a CMS page loads its data, the frame stays and the page's area shows
 * this placeholder (the Lakehouse console's `LoadingSkeleton`): a heading bar
 * and the rows of a list.
 */
export default async function AdminLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div className="flex flex-col gap-2" role="status" aria-label={t("loading")}>
      <Skeleton className="h-9 w-full max-w-sm" />
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}
