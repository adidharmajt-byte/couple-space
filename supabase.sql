-- Rancangan skema awal Supabase untuk Our Little Space.
-- Jangan gunakan sebelum menambahkan kebijakan RLS yang ketat.
create table if not exists public.couple_spaces (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  anniversary_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  space_id uuid references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

create table if not exists public.moods (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mood text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.pap_posts (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  photo_path text not null,
  note_on_photo text,
  caption text,
  is_capsule boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.couple_spaces enable row level security;
alter table public.couple_members enable row level security;
alter table public.moods enable row level security;
alter table public.pap_posts enable row level security;

-- Policies intentionally omitted: they must verify membership in the same
-- couple space and enforce a maximum of two members. Do not expose tables
-- until those policies and private Storage policies have been implemented.
