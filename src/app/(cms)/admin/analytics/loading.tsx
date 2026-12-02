import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

/** The overview's one placeholder, in its shape: the filter sentence, four tiles, the chart, then posts beside sites and pages. */
export default async function AnalyticsLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div role="status" aria-label={t("loading")}>
      <div className="mb-5 flex h-8 items-center gap-2">
        <Skeleton className="h-8 w-24 max-sm:hidden" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.35fr)]">
        <Skeleton className="h-[92px] rounded-2xl sm:h-[104px]" />
        <Skeleton className="h-[92px] rounded-2xl sm:h-[104px]" />
        <Skeleton className="h-[92px] rounded-2xl max-lg:col-span-2 sm:h-[104px]" />
        <Skeleton className="h-[92px] rounded-2xl max-lg:col-span-2 sm:h-[104px]" />
      </div>
      <Skeleton className="mb-3 h-[310px] rounded-2xl sm:h-[344px]" />
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)]">
        <Skeleton className="h-[520px] rounded-2xl" />
        <div className="grid gap-3 md:max-xl:grid-cols-2">
          <Skeleton className="h-[268px] rounded-2xl" />
          <Skeleton className="h-[300px] rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
