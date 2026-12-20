-- Supplemental content belongs to the recipe and follows its existing visibility.
-- The private recipe_notes journal table and its RLS policies are unchanged.
alter table public.recipes
  add column notes text,
  add constraint recipes_notes_length_check
    check (notes is null or char_length(notes) <= 8000);
