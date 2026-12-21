-- Run against a disposable database as project owner. All writes roll back.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '20s';
do $$
declare
  member_a uuid;
  member_b uuid;
  personal_id uuid;
  public_id uuid;
  group_id uuid;
  step_group_id uuid;
  prefix text := 'visibility-' || gen_random_uuid() || '-';
  before_count bigint;
  after_count bigint;
begin
  select id into strict member_a from auth.users where not coalesce(is_anonymous,false)
    and id <> 'e051f848-6415-4e98-ad42-a4d373cedf07'::uuid limit 1;
  select id into strict member_b from auth.users where id <> member_a and not coalesce(is_anonymous,false) limit 1;
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category)
    values(member_a,prefix||'mine',prefix||'mine',array[prefix],array['Test'],'5','10','2','Dinner') returning id into personal_id;
  -- Catalogue fixture is inserted as database owner (not a member).
  insert into public.recipes(user_id,title,slug,ingredients,instructions,prep_time,cook_time,servings,category,is_public)
    values(member_b,prefix||'public',prefix||'public',array[prefix],array['Test'],'5','10','2','Dinner',true) returning id into public_id;
  insert into public.ingredient_groups(recipe_id,name,sort_order) values(public_id,'Group',0) returning id into group_id;
  insert into public.ingredients(recipe_id,group_id,content,sort_order) values(public_id,group_id,'Water',0);
  insert into public.instruction_groups(recipe_id,name,sort_order) values(public_id,'Method',0) returning id into step_group_id;
  insert into public.instructions(recipe_id,group_id,content,sort_order) values(public_id,step_group_id,'Cook',0);

  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{}',true);
  set local role anon;
  if exists(select from public.recipes where id=personal_id) or not exists(select from public.recipes where id=public_id)
    then raise exception 'Guest visibility incorrect'; end if;
  if has_table_privilege('anon','public.hidden_recipes','select') then raise exception 'Guest can list account exclusions'; end if;
  if not exists(select from public.ingredients where recipe_id=public_id)
    then raise exception 'Public grouped content unavailable'; end if;
  reset role;

  perform set_config('request.jwt.claim.sub',member_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_a,'is_anonymous',false)::text,true);
  set local role authenticated;
  if (select count(*) from public.recipes where id in(personal_id,public_id)) <> 2 then raise exception 'Member cannot see both recipe types'; end if;
  begin
    update public.recipes set is_public=true where id=personal_id;
    raise exception 'Non-publisher published a private recipe';
  exception when insufficient_privilege then null; end;
  delete from public.recipes where id=public_id;
  if found then raise exception 'Member deleted a public recipe'; end if;
  begin
    insert into public.hidden_recipes(recipe_id) values(personal_id);
    raise exception 'Private recipe was hidden instead of deleted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.hidden_recipes(user_id,recipe_id) values(member_b,public_id);
    raise exception 'Member inserted an exclusion for another account';
  exception when insufficient_privilege then null; end;
  select count into before_count from public.category_recipe_counts() where category='Dinner';
  insert into public.hidden_recipes(recipe_id) values(public_id);
  if exists(select from public.recipes where id=public_id)
    or exists(select from public.ingredients where recipe_id=public_id)
    or exists(select from public.instructions where recipe_id=public_id)
    or exists(select from public.search_old_ingredients(prefix) where id=public_id)
    then raise exception 'Hidden recipe still readable'; end if;
  select count into after_count from public.category_recipe_counts() where category='Dinner';
  if after_count <> before_count-1 then raise exception 'Hidden recipe still counted'; end if;
  if (public.visible_recipe_page(prefix,'','newest',1,'all')->>'count')::int <> 1
    then raise exception 'Hidden recipe still counted in personal library'; end if;
  reset role;

  perform set_config('request.jwt.claim.sub',member_b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_b,'is_anonymous',false)::text,true);
  set local role authenticated;
  if exists(select from public.recipes where id=personal_id) or not exists(select from public.recipes where id=public_id)
    or exists(select from public.hidden_recipes where recipe_id=public_id)
    then raise exception 'Cross-account isolation failed'; end if;
  delete from public.hidden_recipes where recipe_id=public_id;
  if found then raise exception 'Member restored another account exclusion'; end if;
  delete from public.recipes where id=public_id;
  if found then raise exception 'Public author permanently deleted catalogue recipe'; end if;
  reset role;

  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{}',true);
  set local role anon;
  if not exists(select from public.recipes where id=public_id)
    then raise exception 'Account hide affected guests'; end if;
  reset role;

  perform set_config('request.jwt.claim.sub',member_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_a,'is_anonymous',false)::text,true);
  set local role authenticated;
  delete from public.hidden_recipes where recipe_id=public_id;
  if not exists(select from public.recipes where id=public_id)
    then raise exception 'Restore failed'; end if;
  delete from public.recipes where id=personal_id;
  if not found then raise exception 'Owner unable to delete private recipe'; end if;
  reset role;
  raise notice 'PASS guest, private owner, second account, hide, search, counts, restore and delete';
end $$;
rollback;
