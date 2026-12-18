-- Run as database owner with psql. Requires a private recipe, another user and a shared recipe.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '15s';
set local lock_timeout = '3s';

select policyname,roles,cmd,qual,with_check from pg_policies
where schemaname='public' and tablename='recipe_cooks';

do $$
declare
  a uuid;
  b uuid;
  private_recipe uuid;
  shared_recipe uuid;
  first_entry uuid;
  second_entry uuid;
  other_entry uuid;
begin
  if has_any_column_privilege('anon','public.recipe_cooks','SELECT,INSERT,UPDATE')
    or has_table_privilege('anon','public.recipe_cooks','DELETE') then
    raise exception 'Anonymous access allowed';
  end if;
  select r.user_id,r.id into strict a,private_recipe from public.recipes r
    where r.user_id is not null and not coalesce(r.featured,false) and not coalesce(r.by_admin,false) limit 1;
  select id into strict b from auth.users where id<>a limit 1;
  select id into strict shared_recipe from public.recipes where featured or by_admin limit 1;

  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  if auth.uid() is distinct from a or not row_security_active('public.recipe_cooks') then
    raise exception 'Expected active RLS';
  end if;
  insert into public.recipe_cooks(user_id,recipe_id,cooked_on,note)
    values(a,private_recipe,current_date,'test') returning id into first_entry;
  insert into public.recipe_cooks(user_id,recipe_id,cooked_on,note)
    values(a,private_recipe,current_date,'repeat') returning id into second_entry;
  update public.recipe_cooks set cooked_on=current_date-1,note='edited' where id=first_entry;
  if not exists(select from public.recipe_cooks where id=first_entry and note='edited' and cooked_on=current_date-1)
    or (select count(*) from public.recipe_cooks c join public.recipes r on c.recipe_id=r.id
      where c.id in (first_entry,second_entry))<>2 then raise exception 'Owner read or edit failed'; end if;
  begin
    update public.recipe_cooks set user_id=b where id=first_entry;
    raise exception 'Owner reassignment allowed';
  exception when insufficient_privilege then null; end;
  begin
    update public.recipe_cooks set recipe_id=shared_recipe where id=first_entry;
    raise exception 'Recipe reassignment allowed';
  exception when insufficient_privilege then null; end;
  raise notice 'PASS owner reads, repeat cooks, date and note edits, immutable keys';

  perform set_config('request.jwt.claim.sub',b::text,true);
  if auth.uid() is distinct from b or exists(select from public.recipes where id=private_recipe)
    or exists(select from public.recipe_cooks where user_id=a) then raise exception 'Cross-account read'; end if;
  update public.recipe_cooks set note='forbidden' where id=first_entry;
  if found then raise exception 'Cross-account update'; end if;
  delete from public.recipe_cooks where id=first_entry;
  if found then raise exception 'Cross-account delete'; end if;
  begin
    insert into public.recipe_cooks(user_id,recipe_id,cooked_on) values(a,shared_recipe,current_date);
    raise exception 'Forged owner allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.recipe_cooks(user_id,recipe_id,cooked_on) values(b,private_recipe,current_date);
    raise exception 'Private recipe exposed';
  exception when insufficient_privilege then null; end;
  insert into public.recipe_cooks(user_id,recipe_id,cooked_on) values(b,shared_recipe,current_date) returning id into other_entry;
  delete from public.recipe_cooks where id=other_entry;
  if not found then raise exception 'Owner delete failed'; end if;
  reset role;
  raise notice 'PASS anonymous grants, user isolation, recipe visibility, ownership and delete';
end $$;
rollback;
