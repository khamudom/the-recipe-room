-- One optional, private spotlight preference per account. Removing the chosen
-- recipe removes the preference and restores automatic selection.
create table public.cookbook_spotlights (
  user_id uuid primary key references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade
);
create index cookbook_spotlights_recipe_idx on public.cookbook_spotlights(recipe_id);

alter table public.cookbook_spotlights enable row level security;
revoke all on public.cookbook_spotlights from public, anon, authenticated;
grant select, delete on public.cookbook_spotlights to authenticated;
grant insert (user_id, recipe_id), update (user_id, recipe_id)
  on public.cookbook_spotlights to authenticated;

create policy own_cookbook_spotlight on public.cookbook_spotlights
  for all to authenticated
  using (
    user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  )
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (
      select 1 from public.recipes r
      where r.id = cookbook_spotlights.recipe_id
        and r.user_id = (select auth.uid())
    )
  );

-- Surprise me considers every recipe in the caller's cookbook (not just the
-- recent shelf) without sending the entire cookbook to the client.
create function public.random_cookbook_recipe(excluded_recipe_id uuid default null)
returns uuid
language sql volatile security invoker set search_path = ''
as $$
  select r.id
  from public.recipes r
  where r.user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and r.id is distinct from excluded_recipe_id
  order by random()
  limit 1
$$;
revoke all on function public.random_cookbook_recipe(uuid) from public, anon, authenticated;
grant execute on function public.random_cookbook_recipe(uuid) to authenticated;
