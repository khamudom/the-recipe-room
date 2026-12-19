-- Historical draft; do not apply. Use supabase/migrations/20261217180525_recipe_cooks.sql instead.
begin;

create table public.recipe_cooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  cooked_on date not null,
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

-- Multiple cooks of the same recipe, even on the same day, are intentional.
create index recipe_cooks_journal_idx on public.recipe_cooks
  (user_id, cooked_on desc, created_at desc, id desc);
create index recipe_cooks_recipe_idx on public.recipe_cooks
  (recipe_id, user_id, cooked_on desc, created_at desc, id desc);

alter table public.recipe_cooks enable row level security;
revoke all on public.recipe_cooks from public, anon, authenticated;
grant select, delete, insert (user_id, recipe_id, cooked_on, note),
  update (cooked_on, note) on public.recipe_cooks to authenticated;

-- Use existing recipes RLS for visibility. Allow removing one's own stale entries.
create policy read_own_cooks on public.recipe_cooks for select to authenticated
  using (user_id = (select auth.uid()));
create policy delete_own_cooks on public.recipe_cooks for delete to authenticated
  using (user_id = (select auth.uid()));
create policy log_visible_recipe on public.recipe_cooks for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select from public.recipes r where r.id = recipe_cooks.recipe_id));
create policy edit_own_cooks on public.recipe_cooks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
    and exists (select from public.recipes r where r.id = recipe_cooks.recipe_id));

commit;
