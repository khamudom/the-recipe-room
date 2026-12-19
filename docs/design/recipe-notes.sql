-- Historical draft; do not apply. Use supabase/migrations/20261217193441_recipe_notes.sql instead.
begin;

create table public.recipe_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now()
);

create index recipe_notes_journal_idx on public.recipe_notes (user_id, created_at desc, id desc);
create index recipe_notes_recipe_idx on public.recipe_notes (recipe_id, user_id, created_at desc, id desc);

alter table public.recipe_notes enable row level security;
revoke all on public.recipe_notes from public, anon, authenticated;
grant select, delete, insert (user_id, recipe_id, body), update (body)
  on public.recipe_notes to authenticated;

-- Only the author can read or remove notes. Existing recipe policies determine
-- which recipes can receive new notes or edits.
create policy read_own_notes on public.recipe_notes for select to authenticated
  using (user_id = (select auth.uid()));
create policy remove_own_notes on public.recipe_notes for delete to authenticated
  using (user_id = (select auth.uid()));
create policy add_own_notes on public.recipe_notes for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_notes.recipe_id
  ));
create policy edit_own_notes on public.recipe_notes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select from public.recipes r where r.id = recipe_notes.recipe_id
  ));

commit;
