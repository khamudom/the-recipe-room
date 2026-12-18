-- Run with psql as project owner. Uses two existing accounts and rolls back all test rows.
\set ON_ERROR_STOP on
begin;
set local statement_timeout='15s';
select policyname, cmd, roles from pg_policies where schemaname='public' and tablename='shopping_list_items';
do $$
declare
  a uuid;
  b uuid;
  dish uuid;
  item uuid;
  extra uuid;
  sample text := 'Shopping RLS ' || gen_random_uuid();
begin
  if has_any_column_privilege('anon','public.shopping_list_items','SELECT,INSERT,UPDATE')
    or has_table_privilege('anon','public.shopping_list_items','DELETE') then
    raise exception 'Anonymous access allowed';
  end if;
  select user_id,id into strict a,dish from public.recipes where user_id is not null
    and not coalesce(featured,false) and not coalesce(by_admin,false) limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if not row_security_active('public.shopping_list_items') or auth.uid() is distinct from a then
    raise exception 'RLS inactive';
  end if;
  insert into public.shopping_list_items(user_id,content) values(a,sample) returning id into extra;
  insert into public.shopping_list_items(user_id,recipe_id,ingredient_position,content)
    values(a,dish,'0-0',sample) returning id into item;
  begin
    insert into public.shopping_list_items(user_id,recipe_id,ingredient_position,content)
      values(a,dish,'0-0',sample);
    raise exception 'Duplicate accepted';
  exception when unique_violation then null; end;
  update public.shopping_list_items set bought=true where id=item;
  if not exists(select from public.shopping_list_items where id=item and bought) then
    raise exception 'Owner update failed';
  end if;
  begin
    update public.shopping_list_items set user_id=b where id=item;
    raise exception 'Ownership transfer allowed';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if auth.uid() is distinct from b or exists(select from public.shopping_list_items where id in (extra,item)) then
    raise exception 'Cross-account read';
  end if;
  update public.shopping_list_items set bought=false where id=item;
  if found then raise exception 'Cross-account update'; end if;
  delete from public.shopping_list_items where id in (item,extra);
  if found then raise exception 'Cross-account delete'; end if;
  begin
    insert into public.shopping_list_items(user_id,content) values(a,sample);
    raise exception 'Forged owner allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.shopping_list_items(user_id,recipe_id,ingredient_position,content)
      values(b,dish,'0-0',sample);
    raise exception 'Private recipe reference allowed';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  delete from public.shopping_list_items where id in (item,extra);
  if not found or exists(select from public.shopping_list_items where id in (item,extra)) then
    raise exception 'Owner delete failed';
  end if;
  raise notice 'PASS owner CRUD, anonymous restrictions, account isolation, source permissions and duplicates';
end $$;
rollback;
