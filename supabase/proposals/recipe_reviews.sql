-- Historical draft; do not apply. Use supabase/migrations/20261217234452_recipe_reviews.sql instead.
create table public.recipe_reviews (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 2000 and body ~ '[^[:space:]]'),
  shared boolean not null default false,
  created_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);
create index recipe_reviews_author_idx on public.recipe_reviews(user_id);
create index recipe_reviews_recent_idx on public.recipe_reviews(recipe_id, created_at desc, id desc)
  where body is not null;

alter table public.recipe_reviews enable row level security;
revoke all on public.recipe_reviews from public, anon, authenticated;
grant select (id,recipe_id,rating,body,created_at,shared) on public.recipe_reviews to anon, authenticated;
grant select (user_id), insert (recipe_id,rating,body,shared), update (rating,body,shared), delete
  on public.recipe_reviews to authenticated;

-- A private rating stays private if its recipe is later featured.
create policy read_shared_reviews on public.recipe_reviews for select to anon, authenticated
  using (shared and exists (
    select from public.recipes r where r.id = recipe_id and (r.featured or r.by_admin)
  ));
create policy read_own_reviews on public.recipe_reviews for select to authenticated
  using (user_id = (select auth.uid()));
create policy write_review on public.recipe_reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_id and (not shared or r.featured or r.by_admin)
  ));
create policy edit_review on public.recipe_reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_id and (not shared or r.featured or r.by_admin)
  ));
create policy delete_review on public.recipe_reviews for delete to authenticated
  using (user_id = (select auth.uid()));

create view public.recipe_rating_summary with (security_invoker=true) as
  select recipe_id, count(*) as ratings, count(body) as reviews, avg(rating) as average
  from public.recipe_reviews where shared group by recipe_id;
revoke all on public.recipe_rating_summary from public, anon, authenticated;
grant select on public.recipe_rating_summary to anon, authenticated;
