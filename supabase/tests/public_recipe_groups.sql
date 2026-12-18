-- Run through psql as project owner. No data is modified.
\set ON_ERROR_STOP on
begin isolation level repeatable read read only;
set local statement_timeout='20s';
select tablename,policyname,cmd,roles from pg_policies
where schemaname='public' and policyname in ('read_public_ingredient_groups',
'read_public_ingredients','read_public_instruction_groups','read_public_instructions');

do $$
declare
  owner_id uuid;
  outsider uuid;
  viewer uuid;
  relation text;
  fk text;
  linked text;
  expected uuid[];
  actual uuid[];
  private_count integer;
begin
  select r.user_id into strict owner_id from public.recipes r
  where not coalesce(r.featured or r.by_admin,false) and user_id is not null limit 1;
  select id into strict outsider from auth.users where id<>owner_id limit 1;
  foreach relation in array array['recipes','ingredient_groups','ingredients','instruction_groups','instructions'] loop
    fk := case when relation='recipes' then 'id' else 'recipe_id' end;
    linked := case relation
      when 'ingredients' then ' and exists(select from public.ingredient_groups g where g.id=t.group_id and g.recipe_id=t.recipe_id)'
      when 'instructions' then ' and exists(select from public.instruction_groups g where g.id=t.group_id and g.recipe_id=t.recipe_id)'
      else '' end;
    execute format('select count(*) from public.%I t join public.recipes r on r.id=t.%I
      where r.user_id=$1 and not coalesce(r.featured or r.by_admin,false)',relation,fk)
      into private_count using owner_id;
    foreach viewer in array array[null::uuid,outsider,owner_id] loop
      -- Build the expected set before switching roles, then compare actual row IDs.
      execute format('select array_agg(t.id order by t.id) from public.%I t join public.recipes r on r.id=t.%I
        where r.user_id=$1 or ((r.featured or r.by_admin) %s)',relation,fk,linked)
        into expected using viewer;
      perform set_config('request.jwt.claim.sub',coalesce(viewer::text,''),true);
      if viewer is null then set local role anon; else set local role authenticated; end if;
      if auth.uid() is distinct from viewer or not row_security_active(('public.'||relation)::regclass) then
        raise exception 'Unexpected RLS or identity on %',relation;
      end if;
      execute format('select array_agg(id order by id) from public.%I',relation) into actual;
      if actual is distinct from expected then raise exception 'Unexpected visible rows on % for %',relation,current_user; end if;
      reset role;
      if viewer is null then raise notice '%: % guest rows, % private rows on test account',relation,coalesce(cardinality(actual),0),private_count; end if;
    end loop;
  end loop;
  raise notice 'PASS exact guest, non-owner and owner visibility on all five tables';
end $$;
set local role anon;
select r.slug, (select count(*) from public.ingredient_groups where recipe_id=r.id) as groups,
(select count(*) from public.instructions where recipe_id=r.id) as steps from public.recipes r
order by groups desc,steps desc limit 2;
rollback;
