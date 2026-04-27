-- ─────────────────────────────────────────────────────────────────────────────
-- AG Edits Studio — Initial Schema
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- ─── Profiles ─────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz default now() not null
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── User Roles ────────────────────────────────────────────────────────────────
create type public.user_role as enum ('admin', 'editor');

create table if not exists public.user_roles (
  id       uuid primary key default uuid_generate_v4(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  role     user_role not null default 'editor',
  unique (user_id)
);

-- has_role() helper used by RLS policies
create or replace function public.has_role(_user_id uuid, _role text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id
      and role = _role::user_role
  );
$$;

-- ─── Conversations ─────────────────────────────────────────────────────────────
create table if not exists public.conversations (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  feature    text not null,
  title      text not null,
  created_at timestamptz default now() not null
);

create index if not exists conversations_user_id_idx on public.conversations (user_id);

-- ─── Messages ─────────────────────────────────────────────────────────────────
create table if not exists public.messages (
  id                uuid primary key default uuid_generate_v4(),
  conversation_id   uuid not null references public.conversations(id) on delete cascade,
  role              text not null check (role in ('user', 'assistant', 'system')),
  content           text not null default '',
  images            text[],
  created_at        timestamptz default now() not null
);

create index if not exists messages_conversation_id_idx on public.messages (conversation_id);

-- ─── Saved Items ───────────────────────────────────────────────────────────────
create table if not exists public.saved_items (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  type       text not null,
  title      text not null,
  content    text not null default '',
  tags       text[] default '{}',
  created_at timestamptz default now() not null
);

create index if not exists saved_items_user_id_idx on public.saved_items (user_id);

-- ─── Activity Log ──────────────────────────────────────────────────────────────
create table if not exists public.activity_log (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  action     text not null,
  feature    text not null,
  metadata   jsonb default '{}',
  created_at timestamptz default now() not null
);

create index if not exists activity_log_user_id_idx on public.activity_log (user_id);

-- ─── Maktub Projects ──────────────────────────────────────────────────────────
create type public.maktub_status as enum ('uploading', 'processing', 'ready', 'error');

create table if not exists public.maktub_projects (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null,
  audio_url  text,
  duration   integer,
  status     maktub_status not null default 'uploading',
  created_at timestamptz default now() not null
);

create index if not exists maktub_projects_user_id_idx on public.maktub_projects (user_id);

-- ─── Maktub Captions ──────────────────────────────────────────────────────────
create table if not exists public.maktub_captions (
  id            uuid primary key default uuid_generate_v4(),
  project_id    uuid not null references public.maktub_projects(id) on delete cascade,
  start_time    float not null,
  end_time      float not null,
  text_fusha    text not null default '',
  text_lebanese text not null default '',
  text_arabizi  text not null default '',
  text_english  text not null default ''
);

create index if not exists maktub_captions_project_id_idx on public.maktub_captions (project_id);

-- ─── Storage Buckets ──────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'maktub-audio',
  'maktub-audio',
  true,
  104857600, -- 100 MB
  array['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/webm', 'audio/aac']
)
on conflict (id) do nothing;

-- ─────────────────────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────────────────────

-- Profiles
alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.has_role(auth.uid(), 'admin'));

-- User Roles
alter table public.user_roles enable row level security;

create policy "Users can view own role"
  on public.user_roles for select
  using (auth.uid() = user_id);

create policy "Admins can view all roles"
  on public.user_roles for select
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can manage roles"
  on public.user_roles for all
  using (public.has_role(auth.uid(), 'admin'));

-- Conversations
alter table public.conversations enable row level security;

create policy "Users can manage own conversations"
  on public.conversations for all
  using (auth.uid() = user_id);

-- Messages
alter table public.messages enable row level security;

create policy "Users can manage messages in own conversations"
  on public.messages for all
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and c.user_id = auth.uid()
    )
  );

-- Saved Items
alter table public.saved_items enable row level security;

create policy "Users can manage own saved items"
  on public.saved_items for all
  using (auth.uid() = user_id);

-- Activity Log
alter table public.activity_log enable row level security;

create policy "Users can view own activity"
  on public.activity_log for select
  using (auth.uid() = user_id);

create policy "Users can insert own activity"
  on public.activity_log for insert
  with check (auth.uid() = user_id);

create policy "Admins can view all activity"
  on public.activity_log for select
  using (public.has_role(auth.uid(), 'admin'));

-- Maktub Projects
alter table public.maktub_projects enable row level security;

create policy "Users can manage own maktub projects"
  on public.maktub_projects for all
  using (auth.uid() = user_id);

-- Maktub Captions
alter table public.maktub_captions enable row level security;

create policy "Users can manage captions for own projects"
  on public.maktub_captions for all
  using (
    exists (
      select 1 from public.maktub_projects p
      where p.id = maktub_captions.project_id
        and p.user_id = auth.uid()
    )
  );

-- Storage: maktub-audio
create policy "Users can upload own audio"
  on storage.objects for insert
  with check (
    bucket_id = 'maktub-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can view own audio"
  on storage.objects for select
  using (
    bucket_id = 'maktub-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own audio"
  on storage.objects for delete
  using (
    bucket_id = 'maktub-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- Realtime
-- ─────────────────────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.maktub_projects;
alter publication supabase_realtime add table public.maktub_captions;
