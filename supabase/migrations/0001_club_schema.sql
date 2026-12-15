-- ============================================================================
-- Corey Mylchreest Club — Supabase Schema & Row-Level Security (RLS)
-- Run in Supabase SQL Editor or via `supabase db push`
-- ============================================================================

create extension if not exists pgcrypto;

-- Sequential card numbers starting at CM 000000
create sequence if not exists public.member_card_seq
  minvalue 0
  start with 0
  increment by 1;

-- Optional admin roster table (admins may also be granted via JWT app_metadata.role = 'admin')
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Helper: true when current JWT has app_metadata.role = 'admin' or user is in public.admins
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
    or exists (
      select 1
      from public.admins a
      where a.user_id = auth.uid()
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

create policy "admins_select_self_or_admin"
  on public.admins
  for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ----------------------------------------------------------------------------
-- 1. members
-- ----------------------------------------------------------------------------
create table if not exists public.members (
  id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  email text not null unique,
  display_name text,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  joined_at timestamptz not null default now(),
  card_no text unique default ('CM ' || lpad(nextval('public.member_card_seq')::text, 6, '0'))
);

-- Prevent non-admin users from escalating their own status or forging card numbers
create or replace function public.guard_member_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if new.status is distinct from old.status then
      raise exception 'Only admins may change member status';
    end if;
    if new.card_no is distinct from old.card_no then
      raise exception 'Only admins may change card_no';
    end if;
    if new.joined_at is distinct from old.joined_at then
      raise exception 'Only admins may change joined_at';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_member_self_update on public.members;
create trigger trg_guard_member_self_update
  before update on public.members
  for each row
  execute function public.guard_member_self_update();

-- ----------------------------------------------------------------------------
-- 2. conversations
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_conversations_member_id
  on public.conversations (member_id);

-- ----------------------------------------------------------------------------
-- 3. messages
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender text not null check (sender in ('admin', 'member')),
  body text,
  image_url text,
  audio_url text,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at);

create index if not exists idx_messages_pinned
  on public.messages (conversation_id)
  where pinned = true;

-- ----------------------------------------------------------------------------
-- 4. Row-Level Security (RLS)
--    Members read only their own conversation (and its messages / own profile);
--    admins read and manage all.
-- ----------------------------------------------------------------------------
alter table public.members enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- members policies
drop policy if exists "members_select_own_or_admin" on public.members;
create policy "members_select_own_or_admin"
  on public.members
  for select
  to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "members_insert_self_or_admin" on public.members;
create policy "members_insert_self_or_admin"
  on public.members
  for insert
  to authenticated
  with check (
    (id = (select auth.uid()) and status = 'pending')
    or public.is_admin()
  );

drop policy if exists "members_update_own_or_admin" on public.members;
create policy "members_update_own_or_admin"
  on public.members
  for update
  to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

drop policy if exists "members_delete_admin" on public.members;
create policy "members_delete_admin"
  on public.members
  for delete
  to authenticated
  using (public.is_admin());

-- conversations policies: members read only their own conversation; admins read all
drop policy if exists "conversations_select_own_or_admin" on public.conversations;
create policy "conversations_select_own_or_admin"
  on public.conversations
  for select
  to authenticated
  using (member_id = (select auth.uid()) or public.is_admin());

drop policy if exists "conversations_insert_own_approved_or_admin" on public.conversations;
create policy "conversations_insert_own_approved_or_admin"
  on public.conversations
  for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      member_id = (select auth.uid())
      and exists (
        select 1
        from public.members m
        where m.id = (select auth.uid())
          and m.status = 'approved'
      )
    )
  );

drop policy if exists "conversations_update_admin" on public.conversations;
create policy "conversations_update_admin"
  on public.conversations
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "conversations_delete_admin" on public.conversations;
create policy "conversations_delete_admin"
  on public.conversations
  for delete
  to authenticated
  using (public.is_admin());

-- messages policies: members read only messages in their own conversation; admins read all
drop policy if exists "messages_select_own_conversation_or_admin" on public.messages;
create policy "messages_select_own_conversation_or_admin"
  on public.messages
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and c.member_id = (select auth.uid())
    )
  );

drop policy if exists "messages_insert_member_own_or_admin" on public.messages;
create policy "messages_insert_member_own_or_admin"
  on public.messages
  for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      sender = 'member'
      and pinned = false
      and exists (
        select 1
        from public.conversations c
        join public.members m on m.id = c.member_id
        where c.id = messages.conversation_id
          and c.member_id = (select auth.uid())
          and m.status = 'approved'
      )
    )
  );

drop policy if exists "messages_update_admin" on public.messages;
create policy "messages_update_admin"
  on public.messages
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "messages_delete_admin" on public.messages;
create policy "messages_delete_admin"
  on public.messages
  for delete
  to authenticated
  using (public.is_admin());
