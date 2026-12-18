begin;
do $$
declare
  a uuid;
  b uuid;
  dish uuid;
  item uuid;
  sample text := 'Test ' || gen_random_uuid();
  changes jsonb;
begin
  if has_function_privilege('anon','public.sync_shopping_amounts(uuid,jsonb)','execute')
    or has_column_privilege('authenticated','public.shopping_list_items','user_id','update')
    or has_column_privilege('authenticated','public.shopping_list_items','recipe_id','update')
  then raise exception 'Unexpected access'; end if;
  select user_id,id into strict a,dish from public.recipes where user_id is not null limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if not row_security_active('public.shopping_list_items') then raise exception 'RLS disabled'; end if;
  insert into public.shopping_list_items(user_id,recipe_id,ingredient_position,content,bought)
    values(a,dish,'0-0',sample,true) returning id into item;
  changes := jsonb_build_array(jsonb_build_object('id',item,'previous',sample,'amount','2 '||sample));
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.sync_shopping_amounts(dish,changes) <> 0 then raise exception 'Wrong owner'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.sync_shopping_amounts(gen_random_uuid(),changes) <> 0 then raise exception 'Wrong recipe'; end if;
  if public.sync_shopping_amounts(dish,changes) <> 1 then raise exception 'Owner update failed'; end if;
  if public.sync_shopping_amounts(dish,changes) <> 0 then raise exception 'Stale change accepted'; end if;
  if not exists(select from public.shopping_list_items where id=item and bought and content='2 '||sample)
  then raise exception 'Row or bought state lost'; end if;
end $$;
rollback;
