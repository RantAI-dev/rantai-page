import { getAdminTranslations } from "@/i18n/admin-messages";
import { TagForm } from "@/components/admin/tag-form";

export default async function NewTagPage() {
  const t = await getAdminTranslations("admin.titles");
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">{t("newTag")}</h1>
      <TagForm />
    </div>
  );
}
