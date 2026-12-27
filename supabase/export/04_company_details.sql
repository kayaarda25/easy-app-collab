-- Applies to the existing user-owned FLATCH project; keeps existing company rows
-- and the on_auth_user_created profile trigger unchanged.
BEGIN;
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS owner_name text CHECK (owner_name IS NULL OR char_length(btrim(owner_name)) BETWEEN 2 AND 120),
  ADD COLUMN IF NOT EXISTS registration_country text CHECK (registration_country IS NULL OR char_length(btrim(registration_country)) BETWEEN 2 AND 80),
  ADD COLUMN IF NOT EXISTS registration_number text CHECK (registration_number IS NULL OR char_length(registration_number) <= 120),
  ADD COLUMN IF NOT EXISTS registered_address text CHECK (registered_address IS NULL OR char_length(btrim(registered_address)) BETWEEN 5 AND 300),
  ADD COLUMN IF NOT EXISTS postal_code text CHECK (postal_code IS NULL OR char_length(btrim(postal_code)) BETWEEN 2 AND 20);
-- Existing SELECT policies restrict company details to their owner and flatch staff.
COMMIT;