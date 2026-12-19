-- Historical draft; do not apply. Use supabase/migrations/20261218001658_public_recipe_groups.sql instead.
-- Keep existing owner policies and all write privileges unchanged.
create policy read_public_ingredient_groups on public.ingredient_groups
  for select to anon, authenticated using (exists (
    select from public.recipes r where r.id = ingredient_groups.recipe_id
    and (r.featured or r.by_admin)
  ));

create policy read_public_instruction_groups on public.instruction_groups
  for select to anon, authenticated using (exists (
    select from public.recipes r where r.id = instruction_groups.recipe_id
    and (r.featured or r.by_admin)
  ));

create policy read_public_ingredients on public.ingredients
  for select to anon, authenticated using (exists (
    select from public.recipes r
    join public.ingredient_groups g on g.recipe_id = r.id
    where r.id = ingredients.recipe_id and g.id = ingredients.group_id
    and (r.featured or r.by_admin)
  ));

create policy read_public_instructions on public.instructions
  for select to anon, authenticated using (exists (
    select from public.recipes r
    join public.instruction_groups g on g.recipe_id = r.id
    where r.id = instructions.recipe_id and g.id = instructions.group_id
    and (r.featured or r.by_admin)
  ));
