-- Historical draft; do not apply. Use supabase/migrations/20261217082221_favorites_collections.sql instead.
begin;

create table public.recipe_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index recipe_favorites_recipe_idx on public.recipe_favorites(recipe_id);

create table public.recipe_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 64),
  description text not null default '' check (char_length(description) <= 240),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);
create unique index recipe_collections_name_idx on public.recipe_collections(user_id, lower(name));

create table public.collection_recipes (
  user_id uuid not null,
  collection_id uuid not null,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, collection_id, recipe_id),
  foreign key (user_id, collection_id) references public.recipe_collections(user_id, id) on delete cascade
);
create index collection_recipes_recipe_idx on public.collection_recipes(recipe_id);

alter table public.recipe_favorites enable row level security;
alter table public.recipe_collections enable row level security;
alter table public.collection_recipes enable row level security;

revoke all on public.recipe_favorites, public.recipe_collections, public.collection_recipes from public, anon, authenticated;
grant select, delete on public.recipe_favorites, public.recipe_collections, public.collection_recipes to authenticated;
grant insert (user_id, recipe_id) on public.recipe_favorites to authenticated;
grant insert (user_id, name, description), update (name, description) on public.recipe_collections to authenticated;
grant insert (user_id, collection_id, recipe_id) on public.collection_recipes to authenticated;

create policy own_collections on public.recipe_collections for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Recipe subqueries run under the caller's existing recipe visibility policies.
create policy own_favorites on public.recipe_favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.recipes r where r.id = recipe_favorites.recipe_id
  ));
create policy own_memberships on public.collection_recipes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.recipes r where r.id = collection_recipes.recipe_id
  ));

commit;
