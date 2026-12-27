create index if not exists idx_recommendations_user on public.recommendations (user_id);
create index if not exists idx_rec_comments_user on public.recommendation_comments (user_id);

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
  );

alter policy "Authenticated read avatars" on storage.objects
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Authenticated read property images" on storage.objects
  to authenticated
  using (bucket_id = 'property-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Users can read recommendation media" on storage.objects
  to authenticated
  using (bucket_id = 'recommendation-media' and (storage.foldername(name))[1] = (select auth.uid())::text);