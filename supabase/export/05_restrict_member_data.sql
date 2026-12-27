-- flatch: Leserechte fuer Profile, Bewertungen und Dateiablagen einschraenken.
-- Auf dem aktiven FLATCH-Projekt ausfuehren, NACH 04_company_details.sql.
-- Die Unterabfragen laufen mit den Leserechten des Aufrufers, sehen also nur
-- freigegebene Unterkuenfte, eigene Matches und sichtbare Beitraege.

create index if not exists idx_recommendations_user on public.recommendations (user_id);
create index if not exists idx_rec_comments_user on public.recommendation_comments (user_id);

-- Bewertungen: Beteiligte, Mitarbeiter, sichtbare Unterkuenfte/Gastgeber, Matches.
alter policy "Reviews are viewable by authenticated users" on public.reviews
  to authenticated
  using (
    reviewer_id = (select auth.uid())
    or reviewee_id = (select auth.uid())
    or (select public.is_any_admin((select auth.uid())))
    or exists (select 1 from public.properties p where p.id = reviews.property_id)
    or exists (select 1 from public.properties p where p.owner_id = reviews.reviewee_id)
    or exists (select 1 from public.matches m where reviews.reviewee_id in (m.user_a, m.user_b))
  );

-- Profile: eigenes, Mitarbeiter, Matches und Personen mit sichtbaren Inhalten.
alter policy "Authenticated can view profiles" on public.profiles
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_any_admin((select auth.uid())))
    or exists (select 1 from public.matches m where profiles.id in (m.user_a, m.user_b))
    or exists (select 1 from public.properties p where p.owner_id = profiles.id)
    or exists (select 1 from public.recommendations r where r.user_id = profiles.id)
    or exists (select 1 from public.recommendation_comments c where c.user_id = profiles.id)
    or exists (select 1 from public.reviews v where v.reviewer_id = profiles.id)
    or exists (select 1 from public.service_offers s where s.user_id = profiles.id)
  );

-- Dateien: direkter Zugriff nur auf den eigenen Ordner. Der Ordner ist massgeblich,
-- weil owner_id bei den uebernommenen Dateien auf ein Umzugskonto zeigt.
alter policy "Authenticated read avatars" on storage.objects
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Authenticated read property images" on storage.objects
  to authenticated
  using (bucket_id = 'property-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Users can read recommendation media" on storage.objects
  to authenticated
  using (bucket_id = 'recommendation-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
