-- Historical draft; do not apply. Use supabase/migrations/20261218002704_recipe_views.sql instead.
create table public.recipe_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index recipe_views_recent_idx on public.recipe_views (user_id, viewed_at desc, recipe_id);
create index recipe_views_recipe_idx on public.recipe_views (recipe_id);

alter table public.recipe_views enable row level security;
revoke all on public.recipe_views from public, anon, authenticated;
grant select, insert, delete, update (viewed_at) on public.recipe_views to authenticated;

create policy read_own_views on public.recipe_views for select to authenticated
  using (user_id = (select auth.uid()));
create policy add_own_view on public.recipe_views for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_views.recipe_id
  ));
create policy refresh_own_view on public.recipe_views for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_views.recipe_id
  ));
create policy remove_own_views on public.recipe_views for delete to authenticated
  using (user_id = (select auth.uid()));
