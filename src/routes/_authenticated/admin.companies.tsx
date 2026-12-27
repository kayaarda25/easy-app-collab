import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { getMyAdminRoles } from "@/lib/flatch.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/_authenticated/admin/companies")({
  head: () => ({ meta: [{ title: "Firmen — flatch." }] }),
  component: AdminCompanies,
});

function AdminCompanies() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchRoles = useServerFn(getMyAdminRoles);
  const roles = useQuery({ queryKey: ["my-admin-roles"], queryFn: () => fetchRoles() });
  const companies = useQuery({
    queryKey: ["admin-companies"],
    enabled: roles.data?.isAdmin === true,
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const decide = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("companies").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(status === "approved" ? "Firma freigegeben" : "Firma abgelehnt");
    await queryClient.invalidateQueries({ queryKey: ["admin-companies"] });
  };

  if (roles.isLoading) return <PageShell><p className="px-6 pt-8 text-sm">Prüfe Zugriff…</p></PageShell>;
  if (!roles.data?.isAdmin) return <PageShell><p className="px-6 pt-8 text-sm">Nur für flatch-Mitarbeiter.</p></PageShell>;

  return (
    <PageShell>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <button onClick={() => navigate({ to: "/admin" })} className="rounded-full p-1.5 hover:bg-secondary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold">Firmen</h1>
          <p className="text-[11px] text-muted-foreground">Anmeldung bestätigen, bevor Services angeboten werden</p>
        </div>
      </header>
      <section className="grid gap-3 px-4 py-4">
        {(companies.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Keine Firmenanträge.</p> : null}
        {(companies.data ?? []).map((company) => (
          <article key={company.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <h2 className="font-semibold">{company.legal_name}</h2>
                <p className="text-sm text-muted-foreground">
                  {company.contact_name} · {company.email}
                  {company.city ? ` · ${company.city}` : ""}
                </p>
                {company.description ? <p className="mt-2 text-sm">{company.description}</p> : null}
                <p className="mt-2 text-xs font-semibold uppercase">{company.status}</p>
                {company.status === "pending" ? (
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => decide(company.id, "approved")} className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Freigeben</button>
                    <button onClick={() => decide(company.id, "rejected")} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">Ablehnen</button>
                  </div>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </section>
    </PageShell>
  );
}
