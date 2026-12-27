# Project architecture

- Company accounts reuse the existing migrated Supabase client and Auth session; never introduce a second authentication client or a separate company password, because mobile and web share credentials.
- Company application data uses the existing companies, service_offers and service_bookings tables; preserve their RLS and staff-review trigger so company approval is enforced independently of the UI.