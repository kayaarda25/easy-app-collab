import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { companyServiceCategories, type Company } from "@/lib/company";
import { loadPendingCompanies, reviewCompany } from "@/lib/company-data";

export const buttonClass = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const categories: Record<string, string> = companyServiceCategories;

export function ErrorNotice({ error }: { error: unknown }) {
  const { t } = useT();
  return error ? <p role="alert" className="text-sm text-destructive">{t("Das hat nicht geklappt. Bitte prüfe deine Angaben und versuche es erneut.")}</p> : null;
}

export function CompanyServicesSummary({company}:{company:Company}) {
  const {t}=useT();
  if(!company.service_categories?.length)return null;
  return <section className="mt-4 space-y-2 text-sm"><h3 className="font-medium">{t("Angebotene Dienstleistungen")}</h3><div className="flex flex-wrap gap-2">{company.service_categories.map(category=><span key={category} className="rounded-full bg-secondary px-3 py-1">{t(categories[category]??category)}</span>)}</div>{company.description&&<p className="whitespace-pre-wrap text-muted-foreground">{company.description}</p>}</section>;
}

export function CompanyReview() {
  const {t}=useT();const qc=useQueryClient();const [page,setPage]=useState(0);
  const pending=useQuery({queryKey:["company-review",page],queryFn:()=>loadPendingCompanies(page)});
  const review=useMutation({mutationFn:(d:{id:string;status:"approved"|"rejected"})=>reviewCompany(d.id,d.status),onSuccess:async(_result,d)=>{toast.success(t(d.status==="approved"?"Firma freigegeben":"Firma abgelehnt"));await qc.invalidateQueries({queryKey:["company-review"]});await qc.invalidateQueries({queryKey:["company"]});}});
  return <><ErrorNotice error={review.error??pending.error}/>{pending.isPending?<p role="status">{t("Anträge werden geladen…")}</p>:pending.data?.length===0?<p className="mt-4 text-sm text-muted-foreground">{t("Keine offenen Firmenanträge.")}</p>:pending.data?.map(c=><article key={c.id} className="mt-4 rounded-xl border border-border p-4"><h3 className="font-semibold">{c.legal_name}</h3><p className="mt-2 text-sm">{c.contact_name} · {c.email}</p><p className="mt-1 text-sm text-muted-foreground">{c.city} {c.country}</p><dl className="mt-3 space-y-2 text-sm">{[["Firmeneigentümer",c.owner_name],["Firmenregistrierungsland",c.registration_country],["Registrierungsnummer",c.registration_number],["Firmenadresse",[c.registered_address,c.postal_code,c.city].filter(Boolean).join(", ")],["Telefon",c.phone]].map(([label,value])=><div key={label}><dt className="text-muted-foreground">{t(label ?? "")}</dt><dd>{value || "—"}</dd></div>)}</dl><CompanyServicesSummary company={c}/>{!c.service_categories?.length&&c.description&&<p className="mt-3 text-sm">{c.description}</p>}<div className="mt-4 flex flex-wrap gap-3"><button className={buttonClass} disabled={review.isPending} onClick={()=>review.mutate({id:c.id,status:"approved"})}>{t("Freigeben")}</button><button className="rounded-full border border-border px-4 py-2 text-sm" disabled={review.isPending} onClick={()=>review.mutate({id:c.id,status:"rejected"})}>{t("Ablehnen")}</button></div></article>)}<Pagination page={page} setPage={setPage} hasMore={(pending.data?.length??0)===20}/></>;
}

export function Pagination({page,setPage,hasMore}:{page:number;setPage:(p:number)=>void;hasMore:boolean}) {
  const {t}=useT();return <div className="mt-5 flex items-center justify-between text-sm"><button disabled={page===0} onClick={()=>setPage(page-1)} className="disabled:opacity-40">{t("Zurück")}</button><span>{t("Seite")} {page+1}</span><button disabled={!hasMore} onClick={()=>setPage(page+1)} className="disabled:opacity-40">{t("Weiter")}</button></div>;
}
