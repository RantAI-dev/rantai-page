import type { useTranslations } from "next-intl"

/** The `admin` translator, passed into table column builders. */
export type AdminT = ReturnType<typeof useTranslations>
