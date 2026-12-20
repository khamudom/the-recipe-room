-- Preserve the source of website recipe imports without changing existing
-- Instagram attribution or recipe ownership/visibility policies.
alter table public.recipes
  add column source_url text;

alter table public.recipes
  add constraint recipes_source_url_check
  check (
    source_url is null or (
      char_length(source_url) <= 2048 and
      source_url ~ '^https://([a-z0-9-]+[.])+[a-z][a-z0-9-]*/[^[:space:]]*$'
    )
  );
