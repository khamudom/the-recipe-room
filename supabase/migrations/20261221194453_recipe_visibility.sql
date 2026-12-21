-- Explicit catalogue visibility, independent from featured placement.
-- Backfill records that were already public; all subsequent recipes default private.
alter table public.recipes add column is_public boolean not null default false;
update public.recipes set is_public = true where featured is true or by_admin is true;
alter table public.recipes add constraint featured_recipe_must_be_public
  check (featured is not true or is_public);
create index recipes_public_idx on public.recipes (created_at desc) where is_public;

-- Hide is a reversible account preference, never a delete of a catalogue row.
create table public.hidden_recipes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index hidden_recipes_recipe_idx on public.hidden_recipes (recipe_id);
alter table public.hidden_recipes enable row level security;
revoke all on public.hidden_recipes from public, anon, authenticated;
grant select on public.hidden_recipes to authenticated;
grant insert (recipe_id) on public.hidden_recipes to authenticated;
grant delete on public.hidden_recipes to authenticated;
create policy hidden_own_read on public.hidden_recipes for select to authenticated
  using (user_id = (select auth.uid()) and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false));
create policy hidden_own_insert on public.hidden_recipes for insert to authenticated
  with check (user_id = (select auth.uid())
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)
    and exists (select 1 from public.recipes r where r.id = recipe_id and r.is_public));
create policy hidden_own_delete on public.hidden_recipes for delete to authenticated
  using (user_id = (select auth.uid()) and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false));

-- Replace legacy policies, including any permissive featured/by_admin read rules.
-- The publishing account is the existing configured NEXT_PUBLIC_ADMIN_USER_ID.
-- This is an identity, not a secret; changing publishers requires a trusted migration.
alter table public.recipes enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'recipes'
  loop
    execute format('drop policy %I on public.recipes', p.policyname);
  end loop;
end
$$;
create policy recipes_visible_to_guests on public.recipes for select to anon
  using (is_public);
create policy recipes_visible_to_members on public.recipes for select to authenticated
  using (
    (is_public or (user_id = (select auth.uid())
      and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)))
    and not exists (
      select 1 from public.hidden_recipes h
      where h.user_id = (select auth.uid()) and h.recipe_id = recipes.id
    )
  );
create policy recipes_owner_insert on public.recipes for insert to authenticated
  with check (user_id = (select auth.uid())
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)
    and (
      (not is_public and featured is not true and by_admin is not true)
      or (select auth.uid()) = 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid
    ));
create policy recipes_owner_update on public.recipes for update to authenticated
  using (user_id = (select auth.uid())
    and (not is_public or (select auth.uid()) = 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid)
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false))
  with check (user_id = (select auth.uid())
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)
    and (
      (not is_public and featured is not true and by_admin is not true)
      or (select auth.uid()) = 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid
    ));
-- A catalogue recipe must be explicitly unpublished before permanent removal.
create policy recipes_owner_delete on public.recipes for delete to authenticated
  using (user_id = (select auth.uid()) and not is_public
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false));

-- Grouped content always follows its parent recipe's RLS. Match the item to its
-- actual group as well, so a caller cannot associate a row with someone else's group.
do $$
declare t text; p record; parent_read text; owner_write text;
begin
  foreach t in array array['ingredient_groups','instruction_groups','ingredients','instructions']
  loop
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t
    loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    parent_read := format('exists (select 1 from public.recipes r where r.id = %I.recipe_id)', t);
    owner_write := format('exists (select 1 from public.recipes r where r.id = %I.recipe_id and r.user_id = (select auth.uid())) and not coalesce((select auth.jwt()->>''is_anonymous'')::boolean, false)', t);
    if t = 'ingredients' then
      parent_read := parent_read || ' and exists (select 1 from public.ingredient_groups g where g.id = ingredients.group_id and g.recipe_id = ingredients.recipe_id)';
      owner_write := owner_write || ' and exists (select 1 from public.ingredient_groups g where g.id = ingredients.group_id and g.recipe_id = ingredients.recipe_id)';
    elsif t = 'instructions' then
      parent_read := parent_read || ' and exists (select 1 from public.instruction_groups g where g.id = instructions.group_id and g.recipe_id = instructions.recipe_id)';
      owner_write := owner_write || ' and exists (select 1 from public.instruction_groups g where g.id = instructions.group_id and g.recipe_id = instructions.recipe_id)';
    end if;
    execute format('create policy recipe_content_read on public.%I for select to anon, authenticated using (%s)', t, parent_read);
    execute format('create policy recipe_content_insert on public.%I for insert to authenticated with check (%s)', t, owner_write);
    execute format('create policy recipe_content_update on public.%I for update to authenticated using (%s) with check (%s)', t, owner_write, owner_write);
    execute format('create policy recipe_content_delete on public.%I for delete to authenticated using (%s)', t, owner_write);
  end loop;
end
$$;

-- Invoker queries inherit the exact same visibility and account exclusions.
create or replace function public.search_old_ingredients(search_term text)
returns table(id uuid)
language sql stable security invoker set search_path = ''
as $$
  select r.id from public.recipes r
  where array_to_string(r.ingredients, ' ') ilike '%' || search_term || '%'
$$;
create or replace function public.category_recipe_counts()
returns table(category text, count bigint)
language sql stable security invoker set search_path = ''
as $$
  select r.category::text, count(*) from public.recipes r group by r.category order by r.category
$$;

-- Older baselines may still expose the obsolete search RPC. It must not bypass RLS.
do $$
begin
  if to_regprocedure('public.search_recipes(text)') is not null then
    execute 'alter function public.search_recipes(text) security invoker';
  end if;
end
$$;

-- Shared reviews follow catalogue visibility, not the legacy editorial flags.
drop policy if exists read_shared_reviews on public.recipe_reviews;
drop policy if exists write_review on public.recipe_reviews;
drop policy if exists edit_review on public.recipe_reviews;
create policy read_shared_reviews on public.recipe_reviews for select to anon, authenticated
  using (shared and exists (select 1 from public.recipes r where r.id = recipe_id and r.is_public));
create policy write_review on public.recipe_reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.recipes r where r.id = recipe_id and (not shared or r.is_public)
  ));
create policy edit_review on public.recipe_reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.recipes r where r.id = recipe_id and (not shared or r.is_public)
  ));

-- Visible library with an optional scope filter; spotlight callers use owned.
create function public.visible_recipe_page(
  search_term text default '',
  category_filter text default '',
  sort_by text default 'newest',
  page_number integer default 1,
  visibility_filter text default 'all'
) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with matches as materialized (
    select r.id, r.created_at, r.title
    from public.recipes r
    where (select auth.uid()) is not null
      and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)
      and (visibility_filter = 'all'
        or (visibility_filter = 'mine' and r.user_id = (select auth.uid()) and not r.is_public)
        or (visibility_filter = 'public' and r.is_public)
        or (visibility_filter = 'owned' and r.user_id = (select auth.uid())))
      and (category_filter = '' or r.category = category_filter)
      and (search_term = ''
        or strpos(lower(r.title), lower(search_term)) > 0
        or exists (select from unnest(r.ingredients) as old(line)
                   where strpos(lower(line), lower(search_term)) > 0)
        or exists (select from public.ingredients i where i.recipe_id = r.id
                   and strpos(lower(i.content), lower(search_term)) > 0))
  ), ranked as (
    select m.id, row_number() over (order by
      case when sort_by = 'title' then lower(m.title) end,
      case when sort_by = 'cooked' then (
        select max(c.cooked_on) from public.recipe_cooks c
        where c.recipe_id = m.id and c.user_id = (select auth.uid())
      ) end desc nulls last,
      case when sort_by = 'rating' then (
        select v.rating from public.recipe_reviews v
        where v.recipe_id = m.id and v.user_id = (select auth.uid())
      ) end desc nulls last,
      m.created_at desc, m.id
    ) as position
    from matches m
  ), page as (
    select * from ranked order by position
    limit 24 offset (greatest(1, page_number)::bigint - 1) * 24
  )
  select jsonb_build_object(
    'count', (select count(*) from matches),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id',r.id,'title',r.title,'slug',r.slug,'category',r.category,
      'description',r.description,'image',r.image,'userId',r.user_id,'isPublic',r.is_public
    ) order by p.position) from page p join public.recipes r on r.id = p.id), '[]'::jsonb)
  )
$$;
revoke all on function public.visible_recipe_page(text,text,text,integer,text) from public, anon;
grant execute on function public.visible_recipe_page(text,text,text,integer,text) to authenticated;
