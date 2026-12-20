-- Preserve attribution to the original Instagram post or Reel. Existing
-- recipes keep NULL; existing recipe visibility and ownership policies apply.
alter table public.recipes
  add column instagram_url text;

alter table public.recipes
  add constraint recipes_instagram_url_check
  check (
    instagram_url is null or
    instagram_url ~ '^https://www[.]instagram[.]com/(p|reel|tv|share(/(p|reel|tv))?)/[A-Za-z0-9_-]{1,100}/$'
  );
