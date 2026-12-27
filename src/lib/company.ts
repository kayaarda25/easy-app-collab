import { z } from "zod";

export const companyCredentials = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});

export function companySignupInput(email: string, password: string, origin: string) {
  const credentials = companyCredentials.parse({ email, password });
  return { ...credentials, options: { data: { account_kind: "company" }, emailRedirectTo: `${origin}/firmen` } };
}

export const companyDetails = z.object({
  legal_name: z.string().trim().min(2).max(120),
  contact_name: z.string().trim().min(2).max(80),
  owner_name: z.string().trim().min(2).max(120),
  registration_country: z.string().trim().min(2).max(80),
  registration_number: z.string().trim().max(120),
  registered_address: z.string().trim().min(5).max(300),
  postal_code: z.string().trim().min(2).max(20),
  phone: z.string().trim().min(5).max(80),
  city: z.string().trim().max(80),
  country: z.string().trim().max(80),
  description: z.string().trim().max(1000),
});

export function canManageCompany(status: string | null | undefined) {
  return status === "approved";
}

export type Company = {
  id: string; owner_id: string; legal_name: string; contact_name: string; email: string;
  phone: string | null; city: string | null; country: string | null; description: string | null;
  status: "pending" | "approved" | "rejected"; review_note: string | null;
  owner_name: string | null; registration_country: string | null; registration_number: string | null;
  registered_address: string | null; postal_code: string | null;
};
export type CompanyOffer = { id: string; title: string; description: string | null; category: string; price_label: string | null };
export type CompanyBooking = { id: string; offer_id: string; starts_on: string; ends_on: string; status: string; guest_note: string | null };