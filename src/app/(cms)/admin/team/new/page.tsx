import { getAdminTranslations } from "@/i18n/admin-messages";
import { TeamForm } from "@/components/admin/team-form";

export default async function NewTeamPage() {
  const t = await getAdminTranslations("admin.titles");
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">{t("newMember")}</h1>
      <TeamForm />
    </div>
  );
}
