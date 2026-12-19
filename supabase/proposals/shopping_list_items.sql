-- Historical draft; do not apply. Use supabase/migrations/20261217232911_shopping_list_items.sql instead.
create table public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid references public.recipes(id) on delete set null,
  ingredient_position varchar(32),
  content text not null check (content ~ '[^[:space:]]' and char_length(content) <= 4000),
  bought boolean not null default false,
  created_at timestamptz not null default now(),
  check (recipe_id is null or ingredient_position ~ '^[0-9]+-[0-9]+$' and ingredient_position is not null)
);
create index shopping_list_owner_idx on public.shopping_list_items (user_id, created_at, id);
create index shopping_list_recipe_idx on public.shopping_list_items (recipe_id);
-- Retain repeated ingredients from different sections. Manual items are independent.
create unique index shopping_list_source_idx on public.shopping_list_items
  (user_id, recipe_id, ingredient_position, md5(content)) where recipe_id is not null;

alter table public.shopping_list_items enable row level security;
revoke all on public.shopping_list_items from public, anon, authenticated;
grant select, delete, insert (user_id, recipe_id, ingredient_position, content, bought), update (bought)
  on public.shopping_list_items to authenticated;
create policy read_own_list on public.shopping_list_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy add_to_own_list on public.shopping_list_items for insert to authenticated
  with check (user_id = (select auth.uid()) and (recipe_id is null or exists (
    select from public.recipes r where r.id = shopping_list_items.recipe_id
  )));
create policy check_own_items on public.shopping_list_items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy remove_own_items on public.shopping_list_items for delete to authenticated
  using (user_id = (select auth.uid()));
