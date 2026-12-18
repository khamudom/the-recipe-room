-- Run with psql as the project database owner. All test writes are rolled back.
\set ON_ERROR_STOP on
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

select c.relname, c.relrowsecurity, p.policyname, p.roles, p.cmd, p.qual, p.with_check
from pg_class c join pg_policies p on c.relname=p.tablename
where c.relnamespace='public'::regnamespace and p.schemaname='public'
and c.relname in ('recipe_favorites','recipe_collections','collection_recipes');

do $$
declare
  a uuid;
  b uuid;
  private_id uuid;
  shared_id uuid;
  book uuid;
  second_book uuid;
  label text := 'RLS test ' || gen_random_uuid()::text;
  tbl text;
begin
  foreach tbl in array array['recipe_favorites','recipe_collections','collection_recipes'] loop
    if not (select relrowsecurity from pg_class where oid=('public.'||tbl)::regclass)
      or has_any_column_privilege('anon','public.'||tbl,'SELECT,INSERT,UPDATE')
      or has_table_privilege('anon','public.'||tbl,'DELETE') then
      raise exception 'RLS or anonymous grants failed for %',tbl;
    end if;
  end loop;

  select r.user_id,r.id into strict a,private_id from public.recipes r
    where r.user_id is not null and not coalesce(r.featured,false) and not coalesce(r.by_admin,false)
    limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  select id into strict shared_id from public.recipes r where (r.featured or r.by_admin)
    and not exists (select 1 from public.recipe_favorites f where f.recipe_id=r.id and f.user_id=a) limit 1;

  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  if auth.uid() is distinct from a or not row_security_active('public.recipe_favorites') then
    raise exception 'Expected active RLS for owner';
  end if;
  insert into public.recipe_favorites(user_id,recipe_id) values(a,shared_id);
  insert into public.recipe_collections(user_id,name,description) values(a,label,'temporary') returning id into book;
  insert into public.recipe_collections(user_id,name,description) values(a,label||' 2','') returning id into second_book;
  update public.recipe_collections set name=label||' edit',description='updated' where id=book;
  if not found then raise exception 'Edit failed'; end if;
  insert into public.collection_recipes(user_id,collection_id,recipe_id)
    values(a,book,shared_id),(a,book,private_id),(a,second_book,shared_id);
  if (select count(*) from public.collection_recipes m join public.recipes r on r.id=m.recipe_id
      where m.collection_id in (book,second_book)) <> 3
    or not exists(select 1 from public.recipe_favorites f join public.recipes r on r.id=f.recipe_id
      where f.recipe_id=shared_id and f.user_id=a) then raise exception 'Joined reads failed'; end if;
  begin
    insert into public.recipe_favorites(user_id,recipe_id) values(a,shared_id);
    raise exception 'Duplicate favorite allowed';
  exception when unique_violation then null; end;
  begin
    insert into public.recipe_collections(user_id,name) values(a,upper(label||' edit'));
    raise exception 'Duplicate collection allowed';
  exception when unique_violation then null; end;
  begin
    insert into public.collection_recipes(user_id,collection_id,recipe_id) values(a,book,private_id);
    raise exception 'Duplicate membership allowed';
  exception when unique_violation then null; end;
  raise notice 'PASS owner writes, joined reads, multiple collections and uniqueness';

  perform set_config('request.jwt.claim.sub',b::text,true);
  if auth.uid() is distinct from b or exists(select from public.recipes where id=private_id)
    or exists(select from public.recipe_favorites where user_id=a)
    or exists(select from public.recipe_collections where id=book)
    or exists(select from public.collection_recipes where collection_id=book) then
    raise exception 'Cross-account data visible'; end if;
  update public.recipe_collections set name=label where id=book;
  if found then raise exception 'Cross-account edit'; end if;
  delete from public.recipe_favorites where user_id=a and recipe_id=shared_id;
  if found then raise exception 'Cross-account unfavorite'; end if;
  delete from public.collection_recipes where collection_id=book;
  if found then raise exception 'Cross-account removal'; end if;
  delete from public.recipe_collections where id=book;
  if found then raise exception 'Cross-account delete'; end if;
  begin
    insert into public.recipe_collections(user_id,name) values(a,label);
    raise exception 'Forged owner allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.recipe_favorites(user_id,recipe_id) values(b,private_id);
    raise exception 'Hidden favorite allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.collection_recipes(user_id,collection_id,recipe_id) values(b,book,shared_id);
    raise exception 'Foreign collection allowed';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.collection_recipes(user_id,collection_id,recipe_id) values(b,book,private_id);
    raise exception 'Hidden membership allowed';
  exception when insufficient_privilege then null; end;
  raise notice 'PASS cross-account isolation, private recipe protection and ownership checks';

  perform set_config('request.jwt.claim.sub',a::text,true);
  delete from public.collection_recipes where collection_id=book and recipe_id=private_id;
  if not found then raise exception 'Remove failed'; end if;
  delete from public.recipe_collections where id=book;
  if not found or exists(select from public.collection_recipes where collection_id=book)
    or not exists(select from public.collection_recipes where collection_id=second_book)
    or not exists(select from public.recipes where id=shared_id) then raise exception 'Cascade failed'; end if;
  delete from public.recipe_favorites where user_id=a and recipe_id=shared_id;
  if not found then raise exception 'Unfavorite failed'; end if;
  reset role;
  raise notice 'PASS removal, cascade scope and unfavorite';
end $$;
rollback;
