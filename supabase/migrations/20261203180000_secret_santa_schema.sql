-- CitaFuego V3.0 P0 — Secret Santa (Amigo Secreto) module.
-- Anonymous-first: participants join without accounts; organizers use a
-- high-entropy admin token (hashed). Private assignments are per-participant
-- access credentials; the full pairing table is never exposed.

create table if not exists public.secret_santa_events(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  organizer_nickname text not null check (char_length(organizer_nickname) between 1 and 40),
  description text,
  timezone text not null default 'America/Lima',
  draw_date timestamptz,
  exchange_date timestamptz,
  location text,
  budget_min numeric(12,2) check (budget_min >= 0),
  budget_max numeric(12,2) check (budget_max >= 0),
  budget_currency text not null default 'PEN' check (budget_currency in ('PEN','USD','EUR')),
  registration_deadline timestamptz,
  allow_late_join boolean not null default true,
  wishlist_enabled boolean not null default true,
  allow_exclusions boolean not null default true,
  no_reciprocal boolean not null default false,
  shipping_mode boolean not null default false,
  status text not null default 'open' check (status in ('open','drawn','cancelled','completed')),
  draw_mode text not null default 'manual' check (draw_mode in ('manual','scheduled','live')),
  admin_token_hash text not null,
  share_slug text not null unique check (share_slug ~ '^[a-z0-9-]{8,40}$'),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists santa_events_slug_idx on public.secret_santa_events(share_slug);
alter table public.secret_santa_events enable row level security;

create table if not exists public.secret_santa_participants(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  access_token_hash text not null,          -- participant's private credential (hashed)
  status text not null default 'joined' check (status in ('joined','confirmed','withdrawn','removed')),
  address_note text,                         -- only shared with the giver when shipping_mode + consent
  share_address boolean not null default false,
  joined_at timestamptz not null default now(),
  unique(event_id, name, access_token_hash)
);
create index if not exists santa_participants_event_idx on public.secret_santa_participants(event_id);
alter table public.secret_santa_participants enable row level security;

create table if not exists public.secret_santa_exclusions(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  excluded_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  unique(event_id, participant_id, excluded_id),
  check (participant_id <> excluded_id)
);
alter table public.secret_santa_exclusions enable row level security;

create table if not exists public.secret_santa_assignments(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  giver_id uuid not null unique references public.secret_santa_participants(id) on delete cascade,
  receiver_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  check (giver_id <> receiver_id),
  drawn_at timestamptz not null default now()
);
create index if not exists santa_assignments_event_idx on public.secret_santa_assignments(event_id);
alter table public.secret_santa_assignments enable row level security;

create table if not exists public.gift_wishlists(
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  likes text,
  dislikes text,
  interests text,
  favorite_colors text,
  product_links jsonb not null default '[]'::jsonb,
  sizes text,
  notes text,
  updated_at timestamptz not null default now(),
  unique(participant_id)
);
alter table public.gift_wishlists enable row level security;

create table if not exists public.secret_santa_date_votes(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  proposed_date timestamptz not null,
  vote boolean not null default true,
  created_at timestamptz not null default now(),
  unique(event_id, participant_id, proposed_date)
);
alter table public.secret_santa_date_votes enable row level security;

create table if not exists public.secret_santa_checkins(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null unique references public.secret_santa_participants(id) on delete cascade,
  state text not null default 'confirmed' check (state in ('confirmed','preparing','ready','attended','exchanged')),
  updated_at timestamptz not null default now()
);
alter table public.secret_santa_checkins enable row level security;
