-- Personal recipe library. No caller-supplied owner or dynamic SQL.
create function public.my_recipe_page(
  search_term text default '',
  category_filter text default '',
  sort_by text default 'newest',
  page_number integer default 1
) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with matches as materialized (
    select r.id, r.created_at, r.title
    from public.recipes r
    where r.user_id = (select auth.uid())
      and (category_filter = '' or r.category = category_filter)
      and (search_term = ''
        or strpos(lower(r.title), lower(search_term)) > 0
        or exists (select from unnest(r.ingredients) as old(line)
                   where strpos(lower(line), lower(search_term)) > 0)
        or exists (select from public.ingredients i where i.recipe_id = r.id
                   and strpos(lower(i.content), lower(search_term)) > 0))
  ), ranked as (
    select m.id, row_number() over (order by
      case when sort_by = 'title' then lower(m.title) end,
      case when sort_by = 'cooked' then (
        select max(c.cooked_on) from public.recipe_cooks c
        where c.recipe_id = m.id and c.user_id = (select auth.uid())
      ) end desc nulls last,
      case when sort_by = 'rating' then (
        select v.rating from public.recipe_reviews v
        where v.recipe_id = m.id and v.user_id = (select auth.uid())
      ) end desc nulls last,
      m.created_at desc, m.id
    ) as position
    from matches m
  ), page as (
    select * from ranked order by position
    limit 24 offset (greatest(1, page_number)::bigint - 1) * 24
  )
  select jsonb_build_object(
    'count', (select count(*) from matches),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id',r.id,'title',r.title,'slug',r.slug,'category',r.category,
      'description',r.description,'image',r.image
    ) order by p.position) from page p join public.recipes r on r.id = p.id), '[]'::jsonb)
  )
$$;
revoke all on function public.my_recipe_page(text,text,text,integer) from public, anon;
grant execute on function public.my_recipe_page(text,text,text,integer) to authenticated;
