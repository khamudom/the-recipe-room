-- Run with psql as project owner. All fixtures remain inside this transaction.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '30s';
do $$
declare
  a uuid;
  b uuid;
  prefix text := 'library-' || gen_random_uuid() || '-';
  first_id uuid;
  last_id uuid;
  result jsonb;
  needle text;
begin
  if has_function_privilege('anon','public.my_recipe_page(text,text,text,integer)','execute')
     or (select prosecdef from pg_proc where oid='public.my_recipe_page(text,text,text,integer)'::regprocedure)
    then raise exception 'Unexpected permissions'; end if;
  select user_id into strict a from public.recipes where user_id is not null
    group by user_id order by count(*) desc limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category)
    select a, prefix||lpad(n::text,4,'0'),prefix||n,array['old-'||prefix],array['Test'],'5','10','2',
      case when n%2=0 then 'Dinner' else 'Breakfast' end
    from generate_series(1,1001) n;
  select id into strict first_id from public.recipes where title=prefix||'0001';
  select id into strict last_id from public.recipes where title=prefix||'1001';
  insert into public.recipe_cooks(user_id,recipe_id,cooked_on) values(a,last_id,current_date);
  insert into public.recipe_reviews(user_id,recipe_id,rating) values(a,first_id,5);
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  result:=public.my_recipe_page(prefix,'','title',42);
  if (result->>'count')::int<>1001 or jsonb_array_length(result->'items')<>17
    or result#>>'{items,0,title}'<>prefix||'0985' then raise exception 'Last page'; end if;
  result:=public.my_recipe_page('OLD-'||prefix,'Dinner','title',2);
  if (result->>'count')::int<>500 or jsonb_array_length(result->'items')<>24
    or result#>>'{items,0,title}'<>prefix||'0050' then raise exception 'Filtered page'; end if;
  if (public.my_recipe_page(prefix,'','rating',1)#>>'{items,0,id}')::uuid is distinct from first_id
     or (public.my_recipe_page(prefix,'','cooked',1)#>>'{items,0,id}')::uuid is distinct from last_id
    then raise exception 'Activity ordering'; end if;
  select i.content,r.id into needle,first_id from public.ingredients i join public.recipes r on r.id=i.recipe_id
    where r.user_id=a and length(i.content)>2 limit 1;
  if found and not (public.my_recipe_page(needle)->'items' @> jsonb_build_array(jsonb_build_object('id',first_id)))
    then raise exception 'Grouped ingredient search'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if (public.my_recipe_page(prefix)->>'count')::int<>0 then raise exception 'Owner isolation'; end if;
  raise notice 'PASS: access, 1001 rows, filters, pages, sorting and isolation';
end $$;
rollback;
