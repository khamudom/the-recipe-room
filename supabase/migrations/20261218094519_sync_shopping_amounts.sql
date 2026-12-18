-- Existing owner-only select and update policies still apply.
grant update (content) on public.shopping_list_items to authenticated;

create function public.sync_shopping_amounts(dish uuid, changes jsonb)
returns integer
language sql security invoker set search_path = ''
as $$
  with updated as (
    update public.shopping_list_items as item
       set content = change.amount
      from jsonb_to_recordset(changes) as change(id uuid, previous text, amount text)
     where item.user_id = (select auth.uid())
       and item.recipe_id = dish
       and item.id = change.id
       and item.content = change.previous
       and item.content <> change.amount
    returning item.id
  )
  select count(*)::integer from updated
$$;

revoke all on function public.sync_shopping_amounts(uuid, jsonb) from public, anon;
grant execute on function public.sync_shopping_amounts(uuid, jsonb) to authenticated;
