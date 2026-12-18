-- Run with psql as project owner. Two users, one private recipe and one public recipe.
\set ON_ERROR_STOP on
begin;
set local statement_timeout='15s';
select policyname,cmd,roles from pg_policies where schemaname='public' and tablename='recipe_views';
do $$
declare
  a uuid;
  b uuid;
  personal uuid;
  dish uuid;
begin
  if has_any_column_privilege('anon','public.recipe_views','SELECT,INSERT,UPDATE')
     or has_table_privilege('anon','public.recipe_views','DELETE') then
    raise exception 'Unexpected anonymous privileges';
  end if;
  select user_id,id into strict a,personal from public.recipes where user_id is not null
    and not coalesce(featured or by_admin,false) limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  select id into strict dish from public.recipes where featured or by_admin limit 1;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if auth.uid() is distinct from a or not row_security_active('public.recipe_views') then
    raise exception 'RLS inactive'; end if;
  insert into public.recipe_views(user_id,recipe_id,viewed_at)
    values(a,personal,now()-interval '2 hours'),(a,dish,now()-interval '1 hour')
    on conflict (user_id,recipe_id) do update set viewed_at=excluded.viewed_at;
  update public.recipe_views set viewed_at=now() where user_id=a and recipe_id=personal;
  if not found or (select count(*) from public.recipe_views where recipe_id in (personal,dish))<>2 or
    (select recipe_id from public.recipe_views where recipe_id in (personal,dish) order by viewed_at desc limit 1)<>personal
    then raise exception 'Owner visibility or ordering failed'; end if;
  begin
    insert into public.recipe_views(user_id,recipe_id) values(a,dish);
    raise exception 'Duplicate view allowed';
  exception when unique_violation then null; end;
  begin
    update public.recipe_views set user_id=b where user_id=a and recipe_id=personal;
    raise exception 'Reassigned owner';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if auth.uid() is distinct from b or exists(select from public.recipe_views where user_id=a) then
    raise exception 'Cross-account read'; end if;
  update public.recipe_views set viewed_at=now() where user_id=a;
  if found then raise exception 'Cross-account update'; end if;
  delete from public.recipe_views where user_id=a;
  if found then raise exception 'Cross-account delete'; end if;
  begin
    insert into public.recipe_views(user_id,recipe_id) values(a,dish);
    raise exception 'Forged owner';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.recipe_views(user_id,recipe_id) values(b,personal);
    raise exception 'Private recipe reference allowed';
  exception when insufficient_privilege then null; end;
  insert into public.recipe_views(user_id,recipe_id) values(b,dish) on conflict do nothing;
  if not exists(select from public.recipe_views where user_id=b and recipe_id=dish) then
    raise exception 'Second account could not view public recipe'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  delete from public.recipe_views where user_id=a and recipe_id in (personal,dish);
  if not found or exists(select from public.recipe_views where recipe_id in (personal,dish)) then
    raise exception 'Owner delete failed or other account visible'; end if;
  raise notice 'PASS anonymous restrictions, owner CRUD, ordering, uniqueness, private recipe protection and account isolation';
end $$;
rollback;
