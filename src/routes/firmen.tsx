import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Building2, CheckCircle2, Clock3, ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { companySignupInput, canManageCompany, companyServiceCategories, type Company } from "@/lib/company";
import { loadCompany, saveCompany, loadCompanyOffers, loadCompanyBookings, loadPendingCompanies, reviewCompany, addCompanyOffer } from "@/lib/company-data";

export const Route = createFileRoute("/firmen")({
  head: () => ({ meta: [
    { title: "Für Firmen — flatch." },
    { name: "description", content: "Registriere deine Firma bei flatch. Ein Konto für Website und App, Services nach persönlicher Freigabe." },
    { property: "og:title", content: "Für Firmen — flatch." },
    { property: "og:description", content: "Ein Konto für Website und App. Dein Firmenbereich bei flatch." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CompanyPage,
});

const fieldClass = "w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50";

function CompanyPage() {
  const { t } = useT();
  const qc = useQueryClient();
  const [login, setLogin] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const user = useQuery({ queryKey: ["company-session"], queryFn: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") throw error;
    return data.user;
  }, retry: false });
  const auth = useMutation({ mutationFn: async () => {
    if (login) {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } else {
      const { data, error } = await supabase.auth.signUp(companySignupInput(email, password, window.location.origin));
      if (error) throw error;
      if (!data.session) { setConfirmation(true); return; }
    }
    await qc.invalidateQueries({ queryKey: ["company-session"] });
  } });
  const logout = useMutation({ mutationFn: async () => {
    await qc.cancelQueries(); qc.clear();
    const { error } = await supabase.auth.signOut(); if (error) throw error;
    setPassword(""); setConfirmation(false);
    await qc.invalidateQueries({ queryKey: ["company-session"] });
  } });

  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
      <Link to="/" className="text-2xl font-semibold tracking-tight">flatch.</Link>
      <div className="flex items-center gap-4"><Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16}/>{t("Zur Startseite")}</Link>
      {user.data && <button onClick={() => logout.mutate()} disabled={logout.isPending} className="text-sm">{t("Abmelden")}</button>}</div>
    </div></header>
    <main className="mx-auto max-w-6xl px-6 py-12 md:py-20">
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
        <section><p className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary"><Building2 size={18}/>{t("Für Firmen")}</p>
          <h1 className="max-w-lg font-serif text-5xl leading-tight md:text-6xl">{t("Deine Firma. Teil von flatch.")}</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">{t("Biete deine Services für flatch-Mitglieder an. Mit einem Konto für die Website und die iPhone-App.")}</p>
          <ol className="mt-10 space-y-5">{["Konto erstellen und E-Mail bestätigen", "Firmendaten einreichen", "Nach Freigabe Services verwalten"].map((step, i) => <li key={step} className="flex items-center gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold">{i+1}</span><span>{t(step)}</span></li>)}</ol>
          <div className="mt-10 rounded-2xl border border-border p-5 text-sm leading-relaxed text-muted-foreground"><CheckCircle2 className="mb-3 text-primary" size={22}/>{t("In der iPhone-App meldest du dich mit derselben E-Mail und demselben Passwort an. Dein Firmenbereich bleibt auf dieser Website.")}</div>
        </section>
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          {user.isPending ? <p role="status">{t("Konto wird geladen…")}</p> : user.isError ? <p role="alert">{t("Das Konto konnte nicht geladen werden. Bitte versuche es erneut.")}</p> : user.data ? <CompanyAccount userId={user.data.id} email={user.data.email ?? ""}/> : <>
            <h2 className="text-2xl font-semibold">{t(login ? "Im Firmenkonto anmelden" : "Firmenkonto erstellen")}</h2>
            {confirmation ? <div className="mt-6 space-y-5"><CheckCircle2 className="text-primary"/><p role="status">{t("Bitte bestätige die E-Mail. Danach kannst du dich hier und in der App anmelden.")}</p><button className={buttonClass} onClick={() => {setLogin(true); setConfirmation(false); setPassword(""); auth.reset();}}>{t("Zur Anmeldung")}</button></div> : <>
              <p className="mt-2 text-sm text-muted-foreground">{t("Ein Konto. Dieselben Zugangsdaten überall.")}</p>
              <form className="mt-6 space-y-5" onSubmit={(e) => {e.preventDefault(); auth.mutate();}}>
                <label className="block space-y-2"><span className="text-sm font-medium">{t("E-Mail")}</span><input className={fieldClass} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
                <label className="block space-y-2"><span className="text-sm font-medium">{t("Passwort")}</span><input className={fieldClass} type="password" autoComplete={login ? "current-password" : "new-password"} minLength={login ? undefined : 8} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
                {!login && <p className="text-xs text-muted-foreground">{t("Mindestens 8 Zeichen. Kein separates Firmen-Passwort.")}</p>}
                <ErrorNotice error={auth.error}/>
                <button type="submit" disabled={auth.isPending} className={`${buttonClass} w-full`}>{auth.isPending && <Loader2 className="animate-spin" size={16}/>} {t(login ? "Anmelden" : "Konto erstellen")}</button>
              </form>
              <button className="mt-6 text-sm font-medium text-primary" onClick={()=>{setLogin(!login); auth.reset();}}>{t(login ? "Noch kein Konto? Konto erstellen" : "Bereits ein Konto? Anmelden")}</button>
            </>}
          </>}
        </section>
      </div>
    </main>
    <footer className="border-t border-border px-6 py-8 text-center text-sm text-muted-foreground">{t("Fragen zum Firmenkonto?")} <a className="text-primary" href="mailto:info@flatch.ch">info@flatch.ch</a></footer>
  </div>;
}

function ErrorNotice({ error }: { error: unknown }) {
  const { t } = useT();
  return error ? <p role="alert" className="text-sm text-destructive">{t("Das hat nicht geklappt. Bitte prüfe deine Angaben und versuche es erneut.")}</p> : null;
}

function CompanyAccount({ userId, email }: { userId: string; email: string }) {
  const { t } = useT(); const qc = useQueryClient();
  const company = useQuery({ queryKey: ["company", userId], queryFn: ()=>loadCompany(userId) });
  const staff = useQuery({ queryKey: ["company-staff", userId], queryFn: async ()=>{
    const { data, error } = await supabase.rpc("is_any_admin", { _user_id: userId }); if(error) throw error; return data === true;
  }});
  return <>
    <p className="mb-5 break-all text-sm text-muted-foreground">{email}</p>
    {company.isPending ? <p role="status">{t("Firmendaten werden geladen…")}</p> : company.isError ? <><ErrorNotice error={company.error}/><button className={buttonClass} onClick={()=>qc.invalidateQueries({queryKey:["company",userId]})}>{t("Erneut versuchen")}</button></> : !company.data ? <CompanyApplication userId={userId} email={email}/> : <>
      <h2 className="text-2xl font-semibold">{company.data.legal_name}</h2>
      <CompanyServicesSummary company={company.data}/>
      {canManageCompany(company.data.status) ? <CompanyWorkspace company={company.data}/> : <div className="mt-6 rounded-2xl bg-secondary p-5"><Clock3 className="mb-3 text-primary"/><h3 className="font-semibold">{t(company.data.status === "pending" ? "Deine Firma wird geprüft" : "Deine Firma wurde nicht freigegeben")}</h3><p className="mt-2 text-sm text-muted-foreground">{t("Services, Buchungen und Kalender sind erst nach Freigabe durch einen flatch-Mitarbeiter verfügbar.")}</p>{company.data.review_note && <p className="mt-3 text-sm">{company.data.review_note}</p>}</div>}
    </>}
    {staff.data && <CompanyReview/>}
  </>;
}

function CompanyApplication({userId,email}:{userId:string;email:string}) {
  const {t}=useT();const qc=useQueryClient();
  const [selectedCategories,setSelectedCategories]=useState<string[]>([]);
  const save=useMutation({mutationFn:(details:unknown)=>saveCompany(userId,email,details),onSuccess:async()=>{await qc.invalidateQueries({queryKey:["company",userId]});await qc.invalidateQueries({queryKey:["company-review"]});}});
  function submit(e:FormEvent<HTMLFormElement>) {e.preventDefault();const data=new FormData(e.currentTarget);save.mutate({...Object.fromEntries(data),service_categories:data.getAll("service_categories")});}
  return <><h2 className="text-2xl font-semibold">{t("Firmendaten einreichen")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Unser Team prüft deine Firma vor der Freigabe. Die folgenden Angaben helfen uns auch bei Kundenmeldungen.")}</p>
    <form onSubmit={submit} className="mt-6 space-y-4">{[
      {name:"legal_name",label:"Firmenname",max:120,required:true}, {name:"contact_name",label:"Kontaktperson",max:80,required:true},
      {name:"owner_name",label:"Firmeneigentümer",max:120,required:true}, {name:"registration_country",label:"Firmenregistrierungsland",max:80,required:true},
      {name:"registration_number",label:"Handelsregister- oder Registrierungsnummer (falls vorhanden)",max:120,required:false},
      {name:"registered_address",label:"Registrierte Firmenadresse",max:300,required:true}, {name:"postal_code",label:"Postleitzahl",max:20,required:true},
      {name:"phone",label:"Telefon",max:80,required:true}, {name:"city",label:"Stadt",max:80,required:false}, {name:"country",label:"Land",max:80,required:false},
    ].map(f=><label key={f.name} className="block space-y-2"><span className="text-sm font-medium">{t(f.label)}</span><input name={f.name} required={f.required} minLength={f.required?2:undefined} maxLength={f.max} className={fieldClass}/></label>)}
      <fieldset className="space-y-3"><legend className="text-sm font-medium">{t("Welche Dienstleistungen bietet deine Firma an?")}</legend><p className="text-xs text-muted-foreground">{t("Wähle mindestens eine Kategorie. Mehrere Kategorien sind möglich.")}</p><div className="grid gap-3 sm:grid-cols-2">{Object.entries(companyServiceCategories).map(([key,label])=><label key={key} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm"><input type="checkbox" name="service_categories" value={key} checked={selectedCategories.includes(key)} onChange={e=>setSelectedCategories(previous=>e.target.checked?[...previous,key]:previous.filter(value=>value!==key))} className="h-4 w-4 shrink-0 accent-primary"/><span>{t(label)}</span></label>)}</div></fieldset>
      <label className="block space-y-2"><span className="text-sm font-medium">{t("Beschreibung der angebotenen Dienstleistungen")}</span><textarea name="description" required minLength={10} maxLength={1000} rows={4} placeholder={t("Beschreibe konkret, welche Leistungen du anbietest und für welche Orte oder Kunden sie verfügbar sind.")} className={fieldClass}/><span className="block text-xs text-muted-foreground">{t("Mindestens 10 Zeichen.")}</span></label>
      <ErrorNotice error={save.error}/><button disabled={save.isPending||selectedCategories.length===0} className={buttonClass}>{t("Zur Prüfung einreichen")}</button>
    </form></>;
}
const categories:Record<string,string>=companyServiceCategories;
function CompanyServicesSummary({company}:{company:Company}) {
  const {t}=useT();
  if(!company.service_categories?.length)return null;
  return <section className="mt-4 space-y-2 text-sm"><h3 className="font-medium">{t("Angebotene Dienstleistungen")}</h3><div className="flex flex-wrap gap-2">{company.service_categories.map(category=><span key={category} className="rounded-full bg-secondary px-3 py-1">{t(categories[category]??category)}</span>)}</div>{company.description&&<p className="whitespace-pre-wrap text-muted-foreground">{company.description}</p>}</section>;
}
function CompanyWorkspace({company}:{company:Company}) {
  const {t}=useT();const qc=useQueryClient();const [tab,setTab]=useState("services");const [page,setPage]=useState(0);
  const offers=useQuery({queryKey:["company-offers",company.id,page],queryFn:()=>loadCompanyOffers(company.id,page),enabled:tab==="services"});
  const bookings=useQuery({queryKey:["company-bookings",company.id,page],queryFn:()=>loadCompanyBookings(company.id,page),enabled:tab!=="services"});
  const add=useMutation({mutationFn:(d: {title:string;category:string;price:string})=>addCompanyOffer(company,d.title,d.category,d.price),onSuccess:()=>qc.invalidateQueries({queryKey:["company-offers",company.id]})});
  const rows=tab==="services"?offers:bookings;
  return <><p className="mt-3 flex items-center gap-2 text-sm text-primary"><CheckCircle2 size={16}/>{t("Freigegeben")}</p>
    <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={t("Firmenbereich")}>{[["services","Services"],["bookings","Buchungen"],["calendar","Kalender"]].map(([id,label])=><button role="tab" aria-selected={tab===id} key={id} onClick={()=>{setTab(id);setPage(0);}} className={`rounded-full px-4 py-2 text-sm ${tab===id?"bg-primary text-primary-foreground":"bg-secondary"}`}>{t(label)}</button>)}</div>
    {tab==="services" && <form className="mt-6 space-y-3" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);const form=e.currentTarget;add.mutate({title:String(d.get("title")),category:String(d.get("category")),price:String(d.get("price"))},{onSuccess:()=>form.reset()});}}>
      <label className="block space-y-2"><span className="text-sm">{t("Service-Titel")}</span><input className={fieldClass} name="title" required minLength={2} maxLength={80}/></label>
      <label className="block space-y-2"><span className="text-sm">{t("Kategorie")}</span><select className={fieldClass} name="category">{Object.entries(categories).map(([key,label])=><option value={key} key={key}>{t(label)}</option>)}</select></label>
      <label className="block space-y-2"><span className="text-sm">{t("Preisangabe")}</span><input className={fieldClass} name="price" maxLength={40}/></label>
      <ErrorNotice error={add.error}/><button disabled={add.isPending} className={buttonClass}>{t("Service hinzufügen")}</button>
    </form>}
    <div className="mt-6 space-y-3">{rows.isPending?<p role="status">{t("Daten werden geladen…")}</p>:rows.isError?<ErrorNotice error={rows.error}/>:rows.data?.length===0?<p className="text-sm text-muted-foreground">{t(tab==="services"?"Noch keine Services vorhanden.":"Noch keine Buchungen vorhanden.")}</p>:tab==="services"?offers.data?.map(o=><article className="rounded-xl border border-border p-4" key={o.id}><h3 className="font-medium">{o.title}</h3><p className="mt-1 text-sm text-muted-foreground">{t(categories[o.category]??o.category)}{o.price_label?` · ${o.price_label}`:""}</p></article>):bookings.data?.map(b=><article className="rounded-xl border border-border p-4" key={b.id}><p className="font-medium">{new Date(b.starts_on+"T12:00:00").toLocaleDateString("de-CH")} — {new Date(b.ends_on+"T12:00:00").toLocaleDateString("de-CH")}</p><p className="mt-1 text-sm text-muted-foreground">{t(({requested:"Angefragt",confirmed:"Bestätigt",declined:"Abgelehnt",cancelled:"Storniert"} as Record<string,string>)[b.status]??b.status)}</p>{tab==="bookings"&&b.guest_note&&<p className="mt-2 text-sm">{b.guest_note}</p>}</article>)}</div>
    <Pagination page={page} setPage={setPage} hasMore={(rows.data?.length??0)===20}/>
  </>;
}
function CompanyReview() {
  const {t}=useT();const qc=useQueryClient();const [page,setPage]=useState(0);
  const pending=useQuery({queryKey:["company-review",page],queryFn:()=>loadPendingCompanies(page)});
  const review=useMutation({mutationFn:(d:{id:string;status:"approved"|"rejected"})=>reviewCompany(d.id,d.status),onSuccess:async()=>{await qc.invalidateQueries({queryKey:["company-review"]});await qc.invalidateQueries({queryKey:["company"]});}});
  return <section className="mt-10 border-t border-border pt-6"><h2 className="text-xl font-semibold">{t("Firmenfreigabe · flatch-Team")}</h2><ErrorNotice error={review.error??pending.error}/>{pending.isPending?<p role="status">{t("Anträge werden geladen…")}</p>:pending.data?.length===0?<p className="mt-4 text-sm text-muted-foreground">{t("Keine offenen Firmenanträge.")}</p>:pending.data?.map(c=><article key={c.id} className="mt-4 rounded-xl border border-border p-4"><h3 className="font-semibold">{c.legal_name}</h3><p className="mt-2 text-sm">{c.contact_name} · {c.email}</p><p className="mt-1 text-sm text-muted-foreground">{c.city} {c.country}</p><dl className="mt-3 space-y-2 text-sm">{[["Firmeneigentümer",c.owner_name],["Firmenregistrierungsland",c.registration_country],["Registrierungsnummer",c.registration_number],["Firmenadresse",[c.registered_address,c.postal_code,c.city].filter(Boolean).join(", ")],["Telefon",c.phone]].map(([label,value])=><div key={label}><dt className="text-muted-foreground">{t(label ?? "")}</dt><dd>{value || "—"}</dd></div>)}</dl><CompanyServicesSummary company={c}/>{!c.service_categories?.length&&c.description&&<p className="mt-3 text-sm">{c.description}</p>}<div className="mt-4 flex flex-wrap gap-3"><button className={buttonClass} disabled={review.isPending} onClick={()=>review.mutate({id:c.id,status:"approved"})}>{t("Freigeben")}</button><button className="rounded-full border border-border px-4 py-2 text-sm" disabled={review.isPending} onClick={()=>review.mutate({id:c.id,status:"rejected"})}>{t("Ablehnen")}</button></div></article>)}<Pagination page={page} setPage={setPage} hasMore={(pending.data?.length??0)===20}/></section>;
}
function Pagination({page,setPage,hasMore}:{page:number;setPage:(p:number)=>void;hasMore:boolean}) {
  const {t}=useT();return <div className="mt-5 flex items-center justify-between text-sm"><button disabled={page===0} onClick={()=>setPage(page-1)} className="disabled:opacity-40">{t("Zurück")}</button><span>{t("Seite")} {page+1}</span><button disabled={!hasMore} onClick={()=>setPage(page+1)} className="disabled:opacity-40">{t("Weiter")}</button></div>;
}
