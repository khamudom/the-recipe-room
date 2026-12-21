-- A separate editorial catalogue: admin operations must not change ordinary
-- account visibility and must never read or change another account's private recipes.
-- The privileged implementation is deliberately outside the exposed public schema.
create schema recipe_admin;
revoke all on schema recipe_admin from public, anon, authenticated;
grant usage on schema recipe_admin to authenticated;

create function recipe_admin.manage_public_recipes(
  operation text,
  target_id uuid default null,
  search_term text default '',
  category_filter text default '',
  featured_only boolean default false,
  page_number integer default 1,
  recipe_data jsonb default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  existing public.recipes%rowtype;
  incoming public.recipes%rowtype;
  result jsonb;
  group_row record;
  new_group_id uuid;
begin
  -- Same trusted publishing identity as the recipe_visibility migration.
  if (select auth.uid()) is distinct from 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid
    or coalesce((select auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if operation = 'list' then
    with matches as materialized (
      select r.id, r.created_at from public.recipes r
      where r.is_public
        and (coalesce(category_filter, '') = '' or r.category = category_filter)
        and (not coalesce(featured_only, false) or r.featured is true)
        and (coalesce(search_term, '') = ''
          or strpos(lower(r.title), lower(left(search_term, 120))) > 0)
    ), page as (
      select m.id, m.created_at from matches m
      order by m.created_at desc nulls last, m.id
      limit 24 offset (greatest(1, least(coalesce(page_number, 1), 1000000))::bigint - 1) * 24
    )
    select jsonb_build_object(
      'count', (select count(*) from matches),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'slug', r.slug, 'title', r.title, 'category', r.category,
          'image', r.image, 'featured', coalesce(r.featured, false),
          'featuredOrder', r.featured_order,
          'hiddenByMe', exists(select 1 from public.hidden_recipes h
            where h.recipe_id = r.id and h.user_id = (select auth.uid()))
        ) order by p.created_at desc nulls last, p.id)
        from page p join public.recipes r on r.id = p.id
      ), '[]'::jsonb)
    ) into result;
    return result;
  end if;

  if operation = 'read' then
    -- Return only recipe content, never personal notes/reviews/history.
    select to_jsonb(r) || jsonb_build_object(
      'ingredientGroups', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', g.id, 'name', g.name, 'sortOrder', g.sort_order,
          'ingredients', coalesce((
            select jsonb_agg(i.content order by i.sort_order, i.id)
            from public.ingredients i where i.recipe_id = r.id and i.group_id = g.id
          ), '[]'::jsonb)
        ) order by g.sort_order, g.id)
        from public.ingredient_groups g where g.recipe_id = r.id
      ), '[]'::jsonb),
      'instructionGroups', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', g.id, 'name', g.name, 'sortOrder', g.sort_order,
          'instructions', coalesce((
            select jsonb_agg(i.content order by i.sort_order, i.id)
            from public.instructions i where i.recipe_id = r.id and i.group_id = g.id
          ), '[]'::jsonb)
        ) order by g.sort_order, g.id)
        from public.instruction_groups g where g.recipe_id = r.id
      ), '[]'::jsonb)
    ) into result from public.recipes r where r.id = target_id and r.is_public;
    return result;
  end if;

  if operation not in ('create', 'update', 'delete') or operation is null then
    raise exception 'Invalid catalogue operation' using errcode = '22023';
  end if;

  -- Serialize editorial writes and re-check public visibility on the locked row.
  if operation <> 'create' then
    select * into existing from public.recipes r where r.id = target_id and r.is_public for update;
    if not found then
      raise exception 'Public recipe unavailable' using errcode = 'P0002';
    end if;
  end if;

  if operation = 'delete' then
    -- Cascades remove dependent recipe rows. Storage files are not deleted here:
    -- a photo might be shared by another recipe or owned by a different account.
    delete from public.recipes where id = existing.id and is_public;
    return jsonb_build_object('id', existing.id);
  end if;

  if jsonb_typeof(recipe_data->'recipe') is distinct from 'object'
    or jsonb_typeof(recipe_data->'ingredientGroups') is distinct from 'array'
    or jsonb_typeof(recipe_data->'instructionGroups') is distinct from 'array' then
    raise exception 'Invalid recipe payload' using errcode = '22023';
  end if;

  -- Convert using the actual deployed column types (e.g. servings), but explicitly
  -- allowlist the fields that can be written. Never reassign owner, slug or visibility.
  incoming := jsonb_populate_record(existing, recipe_data->'recipe');
  if incoming.title is null or btrim(incoming.title) = ''
    or incoming.category is null or incoming.category not in (
      'Appetizer','Breakfast','Lunch','Dinner','Side Dish','Dessert','Snack','Beverage'
    ) or (incoming.featured_order is not null and incoming.featured_order < 1) then
    raise exception 'Invalid recipe fields' using errcode = '22023';
  end if;

  incoming.ingredients := array(
    select item.content
    from jsonb_array_elements(recipe_data->'ingredientGroups') with ordinality as g(value, position)
    cross join lateral jsonb_array_elements_text(g.value->'ingredients') with ordinality as item(content, position)
    order by g.position, item.position
  );
  incoming.instructions := array(
    select item.content
    from jsonb_array_elements(recipe_data->'instructionGroups') with ordinality as g(value, position)
    cross join lateral jsonb_array_elements_text(g.value->'instructions') with ordinality as item(content, position)
    order by g.position, item.position
  );

  if operation = 'create' then
    insert into public.recipes(
      user_id, title, description, notes, prep_time, cook_time, servings, category,
      image, image_path, instagram_url, source_url, featured, featured_order,
      by_admin, is_public, ingredients, instructions
    ) values (
      (select auth.uid()), incoming.title, incoming.description, incoming.notes,
      incoming.prep_time, incoming.cook_time, incoming.servings, incoming.category,
      incoming.image, incoming.image_path, incoming.instagram_url, incoming.source_url,
      coalesce(incoming.featured, false), case when incoming.featured then incoming.featured_order else null end,
      true, true, incoming.ingredients, incoming.instructions
    ) returning * into existing;
  else
    update public.recipes set
      title = incoming.title, description = incoming.description, notes = incoming.notes,
      prep_time = incoming.prep_time, cook_time = incoming.cook_time, servings = incoming.servings,
      category = incoming.category, image = incoming.image, image_path = incoming.image_path,
      instagram_url = incoming.instagram_url, source_url = incoming.source_url,
      featured = coalesce(incoming.featured, false),
      featured_order = case when incoming.featured then incoming.featured_order else null end,
      ingredients = incoming.ingredients, instructions = incoming.instructions,
      updated_at = now()
    where id = existing.id and is_public;
  end if;

  -- Replace both named group structures in the same transaction as the recipe.
  delete from public.ingredients where recipe_id = existing.id;
  delete from public.ingredient_groups where recipe_id = existing.id;
  for group_row in select value, position from jsonb_array_elements(recipe_data->'ingredientGroups')
    with ordinality as g(value, position)
  loop
    if jsonb_typeof(group_row.value->'ingredients') is distinct from 'array'
      or jsonb_typeof(group_row.value->'name') is distinct from 'string' then
      raise exception 'Invalid ingredient group' using errcode = '22023';
    end if;
    insert into public.ingredient_groups(recipe_id, name, sort_order)
    values(existing.id, group_row.value->>'name', (group_row.position-1)::integer)
    returning id into new_group_id;
    insert into public.ingredients(recipe_id, group_id, content, sort_order)
    select existing.id, new_group_id, item.content, (item.position-1)::integer
    from jsonb_array_elements_text(group_row.value->'ingredients') with ordinality as item(content, position);
  end loop;

  delete from public.instructions where recipe_id = existing.id;
  delete from public.instruction_groups where recipe_id = existing.id;
  for group_row in select value, position from jsonb_array_elements(recipe_data->'instructionGroups')
    with ordinality as g(value, position)
  loop
    if jsonb_typeof(group_row.value->'instructions') is distinct from 'array'
      or jsonb_typeof(group_row.value->'name') is distinct from 'string' then
      raise exception 'Invalid instruction group' using errcode = '22023';
    end if;
    insert into public.instruction_groups(recipe_id, name, sort_order)
    values(existing.id, group_row.value->>'name', (group_row.position-1)::integer)
    returning id into new_group_id;
    insert into public.instructions(recipe_id, group_id, content, sort_order)
    select existing.id, new_group_id, item.content, (item.position-1)::integer
    from jsonb_array_elements_text(group_row.value->'instructions') with ordinality as item(content, position);
  end loop;

  return jsonb_build_object('id', existing.id);
end
$$;

revoke all on function recipe_admin.manage_public_recipes(text,uuid,text,text,boolean,integer,jsonb) from public, anon, authenticated;
grant execute on function recipe_admin.manage_public_recipes(text,uuid,text,text,boolean,integer,jsonb) to authenticated;

-- Exposed wrapper is SECURITY INVOKER. Its underlying private function validates
-- the verified JWT identity for every call, even if invoked outside the application.
create function public.admin_public_recipes(
  operation text,
  target_id uuid default null,
  search_term text default '',
  category_filter text default '',
  featured_only boolean default false,
  page_number integer default 1,
  recipe_data jsonb default null
) returns jsonb
language sql security invoker set search_path = ''
as $$
  select recipe_admin.manage_public_recipes(operation,target_id,search_term,category_filter,featured_only,page_number,recipe_data)
$$;
revoke all on function public.admin_public_recipes(text,uuid,text,text,boolean,integer,jsonb) from public, anon, authenticated;
grant execute on function public.admin_public_recipes(text,uuid,text,text,boolean,integer,jsonb) to authenticated;
