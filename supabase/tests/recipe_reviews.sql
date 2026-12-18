-- Run as the database owner with psql. Test rows never commit.
\set ON_ERROR_STOP on
begin;
set local statement_timeout='15s';
select policyname,cmd,roles from pg_policies where schemaname='public' and tablename='recipe_reviews';
do $$
declare
 a uuid;
 b uuid;
 personal uuid;
 dish uuid;
 own uuid;
 first_review uuid;
 second_review uuid;
begin
 select user_id,id into strict a,personal from public.recipes r
 where user_id is not null and not coalesce(featured,false) and not coalesce(by_admin,false)
 and not exists (select from public.recipe_reviews where recipe_id=r.id) limit 1;
 select id into strict b from auth.users where id<>a limit 1;
 select id into strict dish from public.recipes r where (featured or by_admin)
 and not exists (select from public.recipe_reviews where recipe_id=r.id) limit 1;
 if not exists(select from pg_class where oid='public.recipe_rating_summary'::regclass
   and reloptions @> array['security_invoker=true']) then raise exception 'View bypasses RLS'; end if;
 if has_any_column_privilege('anon','public.recipe_reviews','INSERT,UPDATE')
    or has_table_privilege('anon','public.recipe_reviews','DELETE')
    or has_column_privilege('anon','public.recipe_reviews','user_id','SELECT') then
   raise exception 'Unexpected anonymous privileges'; end if;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if auth.uid() is distinct from a or not row_security_active('public.recipe_reviews') then
   raise exception 'RLS not active'; end if;
 insert into public.recipe_reviews(recipe_id,rating,body) values(personal,4,'private') returning id into own;
 begin
   update public.recipe_reviews set shared=true where id=own;
   raise exception 'Private recipe shared';
 exception when insufficient_privilege then null; end;
 begin
   update public.recipe_reviews set user_id=b where id=own;
   raise exception 'Author reassigned';
 exception when insufficient_privilege then null; end;
 begin
   update public.recipe_reviews set rating=6 where id=own;
   raise exception 'Out of range rating accepted';
 exception when check_violation then null; end;
 begin
   update public.recipe_reviews set body='  ' where id=own;
   raise exception 'Blank review accepted';
 exception when check_violation then null; end;
 insert into public.recipe_reviews(recipe_id,rating,body,shared) values(dish,5,'test',true) returning id into first_review;
 begin
   insert into public.recipe_reviews(recipe_id,rating) values(dish,2);
   raise exception 'Duplicate review allowed';
 exception when unique_violation then null; end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select from public.recipe_reviews where id=own)
   or not exists(select from public.recipe_reviews where id=first_review) then raise exception 'Wrong visibility'; end if;
 begin
   insert into public.recipe_reviews(recipe_id,rating) values(personal,1);
   raise exception 'Reviewed another user’s private recipe';
 exception when insufficient_privilege then null; end;
 update public.recipe_reviews set rating=1 where id in (own,first_review);
 if found then raise exception 'Cross-account edit'; end if;
 delete from public.recipe_reviews where id in (own,first_review);
 if found then raise exception 'Cross-account removal'; end if;
 insert into public.recipe_reviews(recipe_id,rating,shared) values(dish,4,true) returning id into second_review;
 set local role anon;
 perform set_config('request.jwt.claim.sub','',true);
 if auth.uid() is not null or exists(select id from public.recipe_reviews where id=own)
    or not exists(select id from public.recipe_reviews where id=first_review and body='test')
    or not exists(select from public.recipe_rating_summary where recipe_id=dish and ratings=2 and reviews=1 and average=4.5)
    then raise exception 'Guest visibility or counts incorrect'; end if;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',b::text,true);
 update public.recipe_reviews set shared=false,body='hidden' where id=second_review;
 if not found then raise exception 'Owner edit failed'; end if;
 set local role anon;
 perform set_config('request.jwt.claim.sub','',true);
 if exists(select id from public.recipe_reviews where id=second_review)
    or not exists(select from public.recipe_rating_summary where recipe_id=dish and ratings=1 and reviews=1 and average=5)
    then raise exception 'Private review leaked'; end if;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',a::text,true);
 delete from public.recipe_reviews where id=first_review;
 if not found or exists(select from public.recipe_rating_summary where recipe_id=dish)
   then raise exception 'Owner removal or aggregate refresh failed'; end if;
 raise notice 'PASS owner CRUD, cross-account isolation, private recipes, guest permissions, validation, aggregation and deletion';
end $$;
rollback;
