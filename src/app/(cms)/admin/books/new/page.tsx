import { getAdminTranslations } from "@/i18n/admin-messages";
import { BookForm } from "@/components/admin/book-form";

export default async function NewBookPage() {
  const t = await getAdminTranslations("admin.titles");
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">{t("newBook")}</h1>
      <BookForm />
    </div>
  );
}
