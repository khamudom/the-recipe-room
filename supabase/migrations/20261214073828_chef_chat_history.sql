-- Keep browser-generated IDs so existing conversations can be imported once.
create table public.chat_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  message_count integer not null check (message_count > 0),
  primary key (user_id, id)
);
create index chat_sessions_recent on public.chat_sessions (user_id, updated_at desc, id);

create table public.chat_messages (
  user_id uuid not null,
  session_id text not null,
  position integer not null check (position > 0),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id, position),
  foreign key (user_id, session_id) references public.chat_sessions(user_id, id) on delete cascade
);

alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

revoke all on public.chat_sessions, public.chat_messages from public, anon, authenticated;
grant select, insert, delete on public.chat_sessions to authenticated;
grant update (updated_at, message_count) on public.chat_sessions to authenticated;
grant select, insert on public.chat_messages to authenticated;

create policy own_sessions on public.chat_sessions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy own_messages on public.chat_messages for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- One transaction for the session and its new messages. A stale device
-- cannot overwrite another device's reply or recreate a deleted chat.
create function public.append_chef_messages(
  p_user_id uuid, p_id text, p_expected integer, p_messages jsonb,
  p_imported_at timestamptz default null
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  added integer := jsonb_array_length(p_messages);
  stamp timestamptz := coalesce(p_imported_at, now());
begin
  if added is null or added = 0 then
    raise exception 'Missing messages';
  end if;
  if p_expected = 0 then
    insert into public.chat_sessions (user_id, id, title, created_at, updated_at, message_count)
    values (p_user_id, p_id, left(trim(p_messages->0->>'text'), 100), stamp, stamp, added);
  else
    update public.chat_sessions
      set updated_at = now(), message_count = message_count + added
      where user_id = p_user_id and id = p_id and message_count = p_expected;
    if not found then
      raise exception 'Chat changed. Refresh history.';
    end if;
  end if;
  insert into public.chat_messages (user_id, session_id, position, role, content, created_at)
    select p_user_id, p_id, p_expected + ord,
      case msg->>'sender' when 'ai' then 'assistant' when 'user' then 'user' end,
      msg->>'text', stamp
    from jsonb_array_elements(p_messages) with ordinality as items(msg, ord);
end;
$$;
revoke execute on function public.append_chef_messages(uuid,text,integer,jsonb,timestamptz) from public, anon;
grant execute on function public.append_chef_messages(uuid,text,integer,jsonb,timestamptz) to authenticated;
