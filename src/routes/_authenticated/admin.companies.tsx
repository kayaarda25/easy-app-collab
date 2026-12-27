import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BriefcaseBusiness } from "lucide-react";
import { getMyAdminRoles } from "@/lib/flatch.functions";
import { useT } from "@/lib/i18n";
import { PageShell } from "@/components/BottomNav";
import { CompanyReview } from "@/components/CompanyReview";

export const Route = createFileRoute("/_authenticated/admin/companies")({
  head: () => ({ meta: [{ title: "Admin · Firmenanträge — flatch." }] }),
  component: AdminCompanies,
});

function AdminCompanies() {
  const { t } = useT();
  const fetchRoles = useServerFn(getMyAdminRoles);
  const me = useQuery({ queryKey: ["my-admin-roles"], queryFn: () => fetchRoles() });

  if (me.data && !me.data.isAdmin) return <PageShell><div className="px-6 pt-8">Admins only</div></PageShell>;

  return (
    <PageShell>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Link to="/admin" aria-label={t("Zurück")} className="rounded-full p-1.5 hover:bg-secondary">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <BriefcaseBusiness className="h-5 w-5" />
        <h1 className="text-lg font-bold">{t("Firmenanträge")}</h1>
      </header>
      <div className="px-4 pb-24">{me.data?.isAdmin && <CompanyReview />}</div>
    </PageShell>
  );
}
