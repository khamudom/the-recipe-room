-- Run as the project owner on a disposable database after the admin migration.
-- Requires the configured admin and one ordinary registered fixture account.
-- Test mutations are rolled back. Do not run against production.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '25s';
do $$
declare
  admin_id uuid := 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid;
  member_id uuid;
  public_id uuid;
  private_id uuid;
  created_id uuid;
  op text;
  prefix text := 'catalogue-test-' || gen_random_uuid() || '-';
  payload jsonb;
  result jsonb;
begin
  if not exists(select from auth.users where id = admin_id and not coalesce(is_anonymous,false)) then
    raise exception 'Missing configured admin fixture';
  end if;
  select id into strict member_id from auth.users where id <> admin_id and not coalesce(is_anonymous,false) limit 1;

  insert into public.recipes(user_id,title,slug,category,servings,prep_time,cook_time,ingredients,instructions,is_public)
    values(member_id,prefix||'public',prefix||'public','Dinner','2','5','10',array['water'],array['cook'],true)
    returning id into public_id;
  insert into public.recipes(user_id,title,slug,category,servings,prep_time,cook_time,ingredients,instructions,is_public)
    values(member_id,prefix||'private',prefix||'private','Dinner','2','5','10',array['secret'],array['cook'],false)
    returning id into private_id;
  insert into public.hidden_recipes(user_id,recipe_id) values(admin_id,public_id);

  payload := jsonb_build_object(
    'recipe',jsonb_build_object('title',prefix||'updated','description','Changed','category','Dinner','servings','3','prep_time','5','cook_time','10',
      'featured',true,'featured_order',2,'user_id',admin_id,'slug','forged-slug','is_public',false),
    'ingredientGroups',jsonb_build_array(jsonb_build_object('name','Soup','ingredients',jsonb_build_array('2 tomatoes','salt'))),
    'instructionGroups',jsonb_build_array(jsonb_build_object('name','Method','instructions',jsonb_build_array('Simmer','Serve')))
  );

  if has_function_privilege('anon','public.admin_public_recipes(text,uuid,text,text,boolean,integer,jsonb)','execute') then
    raise exception 'Guest has catalogue function privilege';
  end if;
  if (select prosecdef from pg_proc where oid = 'public.admin_public_recipes(text,uuid,text,text,boolean,integer,jsonb)'::regprocedure) then
    raise exception 'Exposed catalogue wrapper is privileged';
  end if;

  perform set_config('request.jwt.claim.sub',member_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_id,'is_anonymous',false)::text,true);
  set local role authenticated;
  foreach op in array array['list','read','create','update','delete'] loop
    begin
      perform public.admin_public_recipes(operation=>op,target_id=>public_id,recipe_data=>payload);
      raise exception 'Member was allowed catalogue operation %',op;
    exception when insufficient_privilege then null; end;
  end loop;
  reset role;

  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'is_anonymous',true)::text,true);
  set local role authenticated;
  begin
    perform public.admin_public_recipes('list');
    raise exception 'Anonymous authenticated account was allowed catalogue access';
  exception when insufficient_privilege then null; end;
  reset role;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'is_anonymous',false)::text,true);
  set local role authenticated;
  -- Ordinary cookbook RLS still hides the admin's excluded public row.
  if exists(select from public.recipes where id=public_id) then raise exception 'Personal hide was bypassed'; end if;
  result := public.admin_public_recipes(operation=>'list',search_term=>prefix);
  if (result->>'count')::int <> 1 or (result->'items'->0->>'hiddenByMe')::boolean is not true then
    raise exception 'Expected only the hidden public record in the admin catalogue';
  end if;
  if public.admin_public_recipes('read',private_id) is not null then raise exception 'Admin read private record'; end if;
  if public.admin_public_recipes('read',public_id)->>'title' <> prefix||'public' then raise exception 'Admin cannot read hidden public record'; end if;
  foreach op in array array['update','delete'] loop
    begin
      perform public.admin_public_recipes(operation=>op,target_id=>private_id,recipe_data=>payload);
      raise exception 'Admin was allowed to change private record';
    exception when no_data_found then null; end;
  end loop;

  perform public.admin_public_recipes(operation=>'update',target_id=>public_id,recipe_data=>payload);
  result := public.admin_public_recipes('read',public_id);
  if result->>'user_id' <> member_id::text or result->>'slug' <> prefix||'public'
    or (result->>'is_public')::boolean is not true or result->>'title' <> prefix||'updated'
    or result->'ingredientGroups'->0->'ingredients'->>0 <> '2 tomatoes'
    or result->'instructions'->>0 <> 'Simmer'
    or (result->>'featured_order')::int <> 2 then
    raise exception 'Admin edit did not preserve identity or update groups, visibility and featured placement';
  end if;
  if exists(select from public.recipes where id=public_id) then raise exception 'Admin edit restored personal hidden record'; end if;

  payload := jsonb_set(payload, '{recipe,title}', to_jsonb(prefix||'created'));
  result := public.admin_public_recipes(operation=>'create',recipe_data=>payload);
  created_id := (result->>'id')::uuid;
  if created_id is null or not exists(select from public.recipes where id=created_id and user_id=admin_id and is_public and slug <> 'forged-slug') then
    raise exception 'Catalogue create did not force public administrator ownership';
  end if;

  -- A member's private recipe and shopping/organizer privacy remain independent.
  perform public.admin_public_recipes('delete',public_id);
  reset role;
  if exists(select from public.recipes where id=public_id)
    or exists(select from public.hidden_recipes where recipe_id=public_id)
    or exists(select from public.ingredients where recipe_id=public_id) then
    raise exception 'Global delete failed or cascade incomplete';
  end if;
  if not exists(select from public.recipes where id=private_id and not is_public and user_id=member_id) then
    raise exception 'Private recipe was changed by catalogue operation';
  end if;

  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{}',true);
  set local role anon;
  if not exists(select from public.recipes where id=created_id and is_public)
    or exists(select from public.recipes where id=public_id or id=private_id) then
    raise exception 'Guest catalogue visibility incorrect after management';
  end if;
  reset role;
  raise notice 'PASS admin list/read/create/edit/delete, private isolation, preserved account hide, guest visibility and cascades';
end $$;
rollback;
