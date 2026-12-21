-- Run against a disposable database as project owner. All writes roll back.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '15s';
set local lock_timeout = '3s';
do $$
declare
  a uuid;
  b uuid;
  first_id uuid;
  second_id uuid;
  other_id uuid;
  random_id uuid;
  prefix text := 'spotlight-' || gen_random_uuid() || '-';
begin
  select id into strict a from auth.users where not coalesce(is_anonymous,false) limit 1;
  select id into strict b from auth.users where id <> a and not coalesce(is_anonymous,false) limit 1;
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category)
    values(a,prefix||'a',prefix||'a',array['Water'],array['Test'],'5','10','2','Dinner') returning id into first_id;
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category)
    values(a,prefix||'b',prefix||'b',array['Water'],array['Test'],'5','10','2','Dinner') returning id into second_id;
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category,featured,is_public)
    values(b,prefix||'c',prefix||'c',array['Water'],array['Test'],'5','10','2','Dinner',true,true) returning id into other_id;
  delete from public.cookbook_spotlights where user_id in (a,b);

  if has_table_privilege('anon','public.cookbook_spotlights','select')
     or has_function_privilege('anon','public.random_cookbook_recipe(uuid)','execute')
     or (select prosecdef from pg_proc where oid='public.random_cookbook_recipe(uuid)'::regprocedure)
    then raise exception 'Unexpected permissions'; end if;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',false)::text,true);
  set local role authenticated;
  if not row_security_active('public.cookbook_spotlights') then raise exception 'RLS missing'; end if;
  insert into public.cookbook_spotlights values(a,first_id);
  insert into public.cookbook_spotlights values(a,second_id)
    on conflict(user_id) do update set recipe_id=excluded.recipe_id;
  if not exists(select from public.cookbook_spotlights where user_id=a and recipe_id=second_id)
    then raise exception 'Owner cannot pin and replace a recipe'; end if;

  begin
    insert into public.cookbook_spotlights values(b,other_id);
    raise exception 'Can create other account preference';
  exception when insufficient_privilege then null; end;
  begin
    update public.cookbook_spotlights set recipe_id=other_id where user_id=a;
    raise exception 'Can pin another account public recipe';
  exception when insufficient_privilege then null; end;

  random_id := public.random_cookbook_recipe(second_id);
  if random_id is null or random_id=second_id or not exists(
    select from public.recipes where id=random_id and user_id=a
  ) then raise exception 'Random result must be a different owned recipe'; end if;

  perform set_config('request.jwt.claim.sub',b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',false)::text,true);
  if exists(select from public.cookbook_spotlights where user_id=a)
    then raise exception 'Preference leaks to other account'; end if;
  delete from public.cookbook_spotlights where user_id=a;
  if found then raise exception 'Can delete other account preference'; end if;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  if exists(select from public.cookbook_spotlights) or public.random_cookbook_recipe(null) is not null
    then raise exception 'Anonymous authenticated session has access'; end if;
  begin
    insert into public.cookbook_spotlights values(a,first_id) on conflict(user_id) do update set recipe_id=excluded.recipe_id;
    raise exception 'Anonymous authenticated session can write';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',false)::text,true);
  delete from public.cookbook_spotlights where user_id=a;
  if not found then raise exception 'Owner cannot reset preference'; end if;
  insert into public.cookbook_spotlights values(a,first_id);
  reset role;
  delete from public.recipes where id=first_id;
  if exists(select from public.cookbook_spotlights where user_id=a)
    then raise exception 'Deleting pinned recipe did not reset preference'; end if;
  raise notice 'PASS owner isolation, public recipe rejection, surprise, reset, anonymous denial, cascade';
end $$;
rollback;
