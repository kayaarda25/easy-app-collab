-- Apply to the existing user-owned FLATCH database, not the backup without companies.
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS service_categories text[]
  CHECK (service_categories IS NULL OR (
    cardinality(service_categories) BETWEEN 1 AND 11
    AND array_position(service_categories, NULL) IS NULL
    AND service_categories <@ ARRAY['car_rental','transfer','massage','wellness','training','chef','cleaning','childcare','tours','photography','other']::text[]
  ));
-- Existing company access policies continue to protect these application details.