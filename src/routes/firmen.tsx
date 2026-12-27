import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Company = Database["public"]["Tables"]["companies"]["Row"];
type Offer = Database["public"]["Tables"]["service_offers"]["Row"];
type Booking = Database["public"]["Tables"]["service_bookings"]["Row"];
type Category = Database["public"]["Enums"]["service_category"];

const COMPANY_CATEGORIES: { id: Exclude<Category, "concierge">; label: string }[] = [
  { id: "car_rental", label: "Mietwagen" },
  { id: "transfer", label: "Transfer" },
  { id: "massage", label: "Massage" },
  { id: "wellness", label: "Wellness" },
  { id: "training", label: "Training" },
  { id: "chef", label: "Privatkoch" },
  { id: "cleaning", label: "Reinigung" },
  { id: "childcare", label: "Kinderbetreuung" },
  { id: "tours", label: "Touren" },
  { id: "photography", label: "Foto" },
  { id: "other", label: "Anderes" },
];

const inputClass =
  "w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30";

export const Route = createFileRoute("/firmen")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Firmen-Login — flatch." }, { name: "description", content: "Firmen registrieren und Services verwalten." }],
  }),
  component: CompanyPortalPage,
});

function CompanyPortalPage() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [company, setCompany] = useState<Company | null>(null);

  const loadCompany = async (uid: string) => {
    const { data, error } = await supabase.from("companies").select("*").eq("owner_id", uid).maybeSingle();
    if (error) toast.error(error.message);
    setCompany(data);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id ?? null;
      setUserId(uid);
      if (uid) void loadCompany(uid).finally(() => setReady(true));
      else setReady(true);
    });
  }, []);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-accent/40 via-background to-background px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <Link to="/" className="mb-8 flex items-center justify-center">
          <Logo size={36} withWordmark wordmarkClassName="text-xl" />
        </Link>
        {!userId ? (
          <AuthCard
            onSignedIn={(uid) => {
              setUserId(uid);
              void loadCompany(uid);
            }}
          />
        ) : !company ? (
          <ApplyCard
            userId={userId}
            onCreated={(row) => setCompany(row)}
            onSignOut={() => {
              void supabase.auth.signOut();
              setUserId(null);
            }}
          />
        ) : company.status !== "approved" ? (
          <PendingCard
            company={company}
            onSignOut={() => {
              void supabase.auth.signOut();
              setUserId(null);
              setCompany(null);
            }}
          />
        ) : (
          <Dashboard
            company={company}
            onSignOut={() => {
              void supabase.auth.signOut();
              setUserId(null);
              setCompany(null);
            }}
          />
        )}
      </div>
    </main>
  );
}

function AuthCard({ onSignedIn }: { onSignedIn: (userId: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/firmen" },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Bitte bestätige die E-Mail, danach kannst du die Firma anmelden.");
          setMode("login");
          return;
        }
        onSignedIn(data.session.user.id);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onSignedIn(data.user.id);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Anmeldung fehlgeschlagen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-sm rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      <h1 className="text-2xl font-bold">{mode === "register" ? "Firma registrieren" : "Firmen-Login"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Die Registrierung prüft ein flatch-Mitarbeiter. Danach kannst du Services, Buchungen und den Kalender verwalten.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <input className={inputClass} type="email" required placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inputClass} type="password" required minLength={8} placeholder="Passwort" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "register" ? "Konto erstellen" : "Anmelden"}
        </button>
      </form>
      <button className="mt-4 text-sm font-semibold" onClick={() => setMode(mode === "register" ? "login" : "register")}>
        {mode === "register" ? "Schon registriert? Anmelden" : "Noch kein Konto? Registrieren"}
      </button>
    </section>
  );
}

function ApplyCard({
  userId,
  onCreated,
  onSignOut,
}: {
  userId: string;
  onCreated: (company: Company) => void;
  onSignOut: () => void;
}) {
  const [legalName, setLegalName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    const { data, error } = await supabase
      .from("companies")
      .insert({
        owner_id: userId,
        legal_name: legalName.trim(),
        contact_name: contactName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        city: city.trim() || null,
        country: country.trim() || null,
        description: description.trim() || null,
        status: "pending",
      })
      .select("*")
      .single();
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Antrag gesendet. Wir melden uns nach der Prüfung.");
    onCreated(data);
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-6">
      <h1 className="text-2xl font-bold">Firmenangaben</h1>
      <p className="mt-1 text-sm text-muted-foreground">Diese Angaben sieht ein flatch-Mitarbeiter vor der Freigabe.</p>
      <form onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-2">
        <input className={inputClass} required placeholder="Firmenname" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
        <input className={inputClass} required placeholder="Ansprechperson" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        <input className={`${inputClass} sm:col-span-2`} required type="email" placeholder="Geschäftliche E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inputClass} placeholder="Telefon" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className={inputClass} placeholder="Stadt" value={city} onChange={(e) => setCity(e.target.value)} />
        <input className={`${inputClass} sm:col-span-2`} placeholder="Land" value={country} onChange={(e) => setCountry(e.target.value)} />
        <textarea className={`${inputClass} sm:col-span-2 min-h-28`} placeholder="Was bietet die Firma an?" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button disabled={loading} className="rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2">
          Zur Prüfung senden
        </button>
      </form>
      <button onClick={onSignOut} className="mt-4 text-sm text-muted-foreground">Abmelden</button>
    </section>
  );
}

function PendingCard({ company, onSignOut }: { company: Company; onSignOut: () => void }) {
  const rejected = company.status === "rejected";
  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 text-center">
      <h1 className="text-2xl font-bold">{rejected ? "Antrag abgelehnt" : "Wartet auf Freigabe"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {rejected
          ? company.review_note || "Ein flatch-Mitarbeiter hat den Antrag abgelehnt."
          : `${company.legal_name} ist eingegangen. Sobald ein Mitarbeiter bestätigt, kannst du Services anbieten.`}
      </p>
      <button onClick={onSignOut} className="mt-6 text-sm font-semibold">Abmelden</button>
    </section>
  );
}

function Dashboard({ company, onSignOut }: { company: Company; onSignOut: () => void }) {
  const [tab, setTab] = useState<"services" | "bookings" | "calendar">("services");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [guests, setGuests] = useState<Record<string, string>>({});

  const reload = async () => {
    const [offerRes, bookingRes] = await Promise.all([
      supabase.from("service_offers").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("service_bookings").select("*").eq("company_id", company.id).order("starts_on", { ascending: true }),
    ]);
    if (offerRes.error) toast.error(offerRes.error.message);
    if (bookingRes.error) toast.error(bookingRes.error.message);
    setOffers(offerRes.data ?? []);
    const rows = bookingRes.data ?? [];
    setBookings(rows);
    const ids = Array.from(new Set(rows.map((row) => row.guest_id)));
    if (ids.length === 0) return;
    const { data } = await supabase.from("profiles").select("id, display_name").in("id", ids);
    const next: Record<string, string> = {};
    for (const profile of data ?? []) next[profile.id] = profile.display_name || "Gast";
    setGuests(next);
  };

  useEffect(() => {
    void reload();
  }, [company.id]);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{company.legal_name}</h1>
          <p className="text-sm text-muted-foreground">Freigegeben · Services, Buchungen und Kalender</p>
        </div>
        <button onClick={onSignOut} className="text-sm font-semibold">Abmelden</button>
      </div>
      <div className="mb-4 flex gap-2">
        {(
          [
            ["services", "Services"],
            ["bookings", "Buchungen"],
            ["calendar", "Kalender"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === id ? "bg-primary text-primary-foreground" : "border border-border bg-card"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "services" ? <ServicesPanel company={company} offers={offers} onChange={reload} /> : null}
      {tab === "bookings" ? <BookingsPanel offers={offers} bookings={bookings} guests={guests} onChange={reload} /> : null}
      {tab === "calendar" ? <CalendarPanel offers={offers} bookings={bookings} guests={guests} /> : null}
    </section>
  );
}

function ServicesPanel({ company, offers, onChange }: { company: Company; offers: Offer[]; onChange: () => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Exclude<Category, "concierge">>("massage");
  const [city, setCity] = useState(company.city ?? "");
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    const { error } = await supabase.from("service_offers").insert({
      user_id: company.owner_id,
      company_id: company.id,
      provider_kind: "company",
      category,
      title: title.trim(),
      description: description.trim(),
      city: city.trim() || null,
      country: company.country,
      price_label: price.trim() || null,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setTitle("");
    setDescription("");
    setPrice("");
    toast.success("Service veröffentlicht");
    await onChange();
  };

  return (
    <div className="grid gap-4">
      <form onSubmit={submit} className="grid gap-3 rounded-3xl border border-border bg-card p-5">
        <h2 className="font-semibold">Service anbieten</h2>
        <div className="flex flex-wrap gap-2">
          {COMPANY_CATEGORIES.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setCategory(item.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${category === item.id ? "bg-primary text-primary-foreground" : "border border-border"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input className={inputClass} required minLength={2} placeholder="Name des Services" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className={`${inputClass} min-h-24`} required minLength={8} placeholder="Was ist enthalten?" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Stadt" value={city} onChange={(e) => setCity(e.target.value)} />
          <input className={inputClass} placeholder="Preis, z. B. ab 40 €" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <button disabled={loading} className="rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          Veröffentlichen
        </button>
      </form>
      {offers.length === 0 ? <p className="text-sm text-muted-foreground">Noch kein Service.</p> : null}
      {offers.map((offer) => (
        <article key={offer.id} className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase text-primary">{COMPANY_CATEGORIES.find((item) => item.id === offer.category)?.label ?? offer.category}</p>
          <h3 className="font-semibold">{offer.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{offer.description}</p>
          <p className="mt-2 text-xs text-muted-foreground">{[offer.city, offer.price_label].filter(Boolean).join(" · ")}</p>
        </article>
      ))}
    </div>
  );
}

function BookingsPanel({
  offers,
  bookings,
  guests,
  onChange,
}: {
  offers: Offer[];
  bookings: Booking[];
  guests: Record<string, string>;
  onChange: () => Promise<void>;
}) {
  const offerTitle = (id: string) => offers.find((offer) => offer.id === id)?.title ?? "Service";

  const setStatus = async (id: string, status: Booking["status"]) => {
    const { error } = await supabase.from("service_bookings").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    await onChange();
  };

  if (bookings.length === 0) return <p className="text-sm text-muted-foreground">Noch keine Buchung.</p>;

  return (
    <div className="grid gap-3">
      {bookings.map((booking) => (
        <article key={booking.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">{offerTitle(booking.offer_id)}</h3>
              <p className="text-sm text-muted-foreground">
                {guests[booking.guest_id] ?? "Gast"} · {booking.starts_on} bis {booking.ends_on}
              </p>
              {booking.guest_note ? <p className="mt-1 text-sm">{booking.guest_note}</p> : null}
            </div>
            <span className="text-xs font-semibold uppercase">{booking.status}</span>
          </div>
          {booking.status === "requested" ? (
            <div className="mt-3 flex gap-2">
              <button onClick={() => setStatus(booking.id, "confirmed")} className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Bestätigen</button>
              <button onClick={() => setStatus(booking.id, "declined")} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">Ablehnen</button>
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function CalendarPanel({ offers, bookings, guests }: { offers: Offer[]; bookings: Booking[]; guests: Record<string, string> }) {
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startPad = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: startPad + days }, (_, index) => (index < startPad ? null : index - startPad + 1));

  const byDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const booking of bookings) {
      const start = new Date(booking.starts_on);
      const end = new Date(booking.ends_on);
      for (let day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
        const key = day.toISOString().slice(0, 10);
        map.set(key, [...(map.get(key) ?? []), booking]);
      }
    }
    return map;
  }, [bookings]);

  const label = first.toLocaleDateString("de-CH", { month: "long", year: "numeric" });

  return (
    <div className="rounded-3xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="text-sm font-semibold">Zurück</button>
        <h2 className="font-semibold capitalize">{label}</h2>
        <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="text-sm font-semibold">Weiter</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
        {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((day) => <div key={day}>{day}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          const key = day ? new Date(year, month, day).toISOString().slice(0, 10) : `empty-${index}`;
          const items = day ? byDay.get(key) ?? [] : [];
          return (
            <div key={key} className="min-h-16 rounded-xl border border-border p-1 text-left">
              <p className="text-[11px]">{day ?? ""}</p>
              {items.slice(0, 2).map((item) => (
                <p key={item.id} className="truncate text-[10px] font-semibold text-primary">
                  {offers.find((offer) => offer.id === item.offer_id)?.title ?? guests[item.guest_id] ?? "Buchung"}
                </p>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
