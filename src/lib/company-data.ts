import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { companyDetails, type Company, type CompanyOffer, type CompanyBooking } from "./company";

// Reuse the app's migrated connection and session, never create a second auth client.
const client: SupabaseClient = supabase;
export async function loadCompany(userId: string) {
  const { data, error } = await client.from("companies").select("*").eq("owner_id", userId).maybeSingle();
  if (error) throw error;
  return data as Company | null;
}
export async function saveCompany(userId: string, email: string, details: unknown) {
  const { error } = await client.from("companies").insert({ ...companyDetails.parse(details), owner_id: userId, email, status: "pending" });
  if (error) throw error;
}
export async function loadCompanyOffers(companyId: string, page: number) {
  const { data, error } = await client.from("service_offers").select("id,title,description,category,price_label").eq("company_id", companyId).order("created_at", { ascending: false }).order("id").range(page * 20, page * 20 + 19);
  if (error) throw error;
  return data as CompanyOffer[];
}
export async function loadCompanyBookings(companyId: string, page: number) {
  const { data, error } = await client.from("service_bookings").select("id,offer_id,starts_on,ends_on,status,guest_note").eq("company_id", companyId).order("starts_on", { ascending: false }).order("id").range(page * 20, page * 20 + 19);
  if (error) throw error;
  return data as CompanyBooking[];
}
export async function loadPendingCompanies(page: number) {
  const { data, error } = await client.from("companies").select("*").eq("status", "pending").order("created_at").order("id").range(page * 20, page * 20 + 19);
  if (error) throw error;
  return data as Company[];
}
export async function countPendingCompanies() {
  const { count, error } = await client.from("companies").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (error) throw error;
  return count ?? 0;
}
export async function reviewCompany(id: string, status: "approved" | "rejected") {
  // RLS and the existing companies_protect_status trigger verify staff permission.
  const { data, error } = await client.from("companies").update({ status }).eq("id", id).select("id").single();
  if (error) throw error;
  return data;
}
export async function addCompanyOffer(company: Company, title: string, category: string, price: string) {
  if (company.status !== "approved") throw new Error("Die Firma ist noch nicht freigegeben.");
  const { error } = await client.from("service_offers").insert({ company_id: company.id, user_id: company.owner_id, provider_kind: "company", title: title.trim(), category, price_label: price.trim() || null });
  if (error) throw error;
}
