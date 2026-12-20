-- Run as database owner with psql after applying add_recipe_notes.
-- Uses existing private and public recipes; all writes are rolled back.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '15s';
set local lock_timeout = '3s';

do $$
declare
  private_id uuid;
  public_id uuid;
  author_id uuid;
  reader_id uuid;
begin
  select id,user_id into strict private_id,author_id from public.recipes
    where user_id is not null and not coalesce(featured,false) and not coalesce(by_admin,false) limit 1;
  select id into strict public_id from public.recipes where featured or by_admin limit 1;
  select id into strict reader_id from auth.users where id <> author_id limit 1;
  update public.recipes set notes='public recipe tip' where id=public_id;

  perform set_config('request.jwt.claim.sub',author_id::text,true);
  set local role authenticated;
  if not row_security_active('public.recipes') then raise exception 'Expected recipe RLS'; end if;
  update public.recipes set notes='private recipe tip' where id=private_id;
  if not exists(select from public.recipes where id=private_id and notes='private recipe tip') then
    raise exception 'Owner cannot update recipe notes';
  end if;
  begin
    update public.recipes set notes=repeat('x',8001) where id=private_id;
    raise exception 'Oversize notes allowed';
  exception when check_violation then null; end;
  perform set_config('request.jwt.claim.sub',reader_id::text,true);
  if exists(select from public.recipes where id=private_id) then raise exception 'Private recipe notes exposed'; end if;
  update public.recipes set notes='forbidden' where id=private_id;
  if found then raise exception 'Non-owner can update notes'; end if;
  if not exists(select from public.recipes where id=public_id and notes='public recipe tip') then
    raise exception 'Public recipe notes unavailable';
  end if;
  reset role;
  perform set_config('request.jwt.claim.sub','',true);
  set local role anon;
  if exists(select from public.recipes where id=private_id)
    or not exists(select from public.recipes where id=public_id and notes='public recipe tip') then
    raise exception 'Guest recipe note visibility incorrect';
  end if;
  reset role;
  raise notice 'PASS recipe notes follow existing visibility and ownership, with length validation';
end $$;
rollback;
