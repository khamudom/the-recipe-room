-- Hide inserts must not re-enter recipes RLS. The member recipe policy already
-- reads hidden_recipes, so checking recipes from the insert policy recurses.
create function public.catalogue_recipe_exists(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.recipes r
    where r.id = target_id and r.is_public
  );
$$;
revoke all on function public.catalogue_recipe_exists(uuid) from public, anon;
grant execute on function public.catalogue_recipe_exists(uuid) to authenticated;

drop policy hidden_own_insert on public.hidden_recipes;
create policy hidden_own_insert on public.hidden_recipes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false)
    and public.catalogue_recipe_exists(recipe_id)
  );
