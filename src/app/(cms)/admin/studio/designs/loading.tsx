import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

/** Your designs' one placeholder: the title row and the table's rows. */
export default async function DesignsLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Skeleton className="mr-auto h-8 w-40" />
        <Skeleton className="size-8" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="flex flex-col gap-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  )
}
