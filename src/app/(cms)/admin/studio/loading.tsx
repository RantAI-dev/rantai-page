import { Skeleton } from "@/components/ui/skeleton"
import { getAdminTranslations } from "@/i18n/admin-messages"

const HEIGHTS = [340, 220, 300, 260, 380, 200, 320, 240]

/** Studio's one placeholder, shaped like the wall: the title row, the two
 * filter rows and the columns of posts. */
export default async function StudioLoading() {
  const t = await getAdminTranslations("admin.shell")
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-2">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="mt-2 h-8 w-full max-w-2xl" />
      <Skeleton className="mb-3 h-8 w-full max-w-3xl" />
      <div className="gap-5 [columns:2] md:[columns:4_240px]">
        {HEIGHTS.map((h, i) => (
          <Skeleton key={i} className="mb-5 w-full break-inside-avoid" style={{ height: h }} />
        ))}
      </div>
    </div>
  )
}
