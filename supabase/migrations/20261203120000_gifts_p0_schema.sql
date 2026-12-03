-- CitaFuego Gifts V1.0 P0 — independent gift module schema.
-- Isolated from the dating product: gift_* tables, no cross-policies.
-- Privacy: message bodies are NEVER exposed by public RPCs; unlocked-at
-- enforcement happens in SECURITY DEFINER RPCs, never in the client.

-- 1. Templates
create table if not exists public.gift_templates(
  id text primary key,
  kind text not null check (kind in ('advent_calendar','new_year_wall','birthday_box','wish_wall','countdown','time_capsule','love_letter','memory_book','anniversary_box','wedding_wall','graduation_book','farewell_card','team_wall')),
  label jsonb not null default '{}'::jsonb,          -- {es,en,pt,zh}
  description jsonb not null default '{}'::jsonb,
  default_slots int not null default 24,
  min_slots int not null default 1,
  max_slots int not null default 31,
  unlock_rule text not null default 'daily' check (unlock_rule in ('daily','instant','custom')),
  theme_css text not null default 'classic',
  is_premium boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Projects (gifts created by users)
create table if not exists public.gift_projects(
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.gift_templates(id),
  creator_nickname text not null check (char_length(creator_nickname) between 1 and 40),
  language text not null default 'es' check (language in ('es','en','pt','zh')),
  timezone text not null default 'America/Lima',
  slot_count int not null check (slot_count between 1 and 31),
  start_date date not null,
  end_date date,
  share_slug text not null unique check (share_slug ~ '^[a-z0-9-]{8,40}$'),
  creator_token_hash text not null,                  -- sha256 hex of the creator management token (token never stored)
  creator_user_id uuid,                              -- optional Google-bound owner (auth.users)
  settings jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','archived','moderated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_ip_note text
);
create index if not exists gift_projects_slug_idx on public.gift_projects(share_slug);
create index if not exists gift_projects_creator_idx on public.gift_projects(creator_user_id) where creator_user_id is not null;

-- 3. Slots
create table if not exists public.gift_slots(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  position int not null check (position between 1 and 31),
  label text,
  unlock_at timestamptz not null,
  unique(project_id, position)
);
create index if not exists gift_slots_project_idx on public.gift_slots(project_id, position);

-- 4. Messages (one author per slot; concurrency-safe)
create table if not exists public.gift_messages(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  slot_id uuid not null references public.gift_slots(id) on delete cascade,
  author_nickname text not null check (char_length(author_nickname) between 1 and 40),
  anonymous boolean not null default false,
  body text not null check (char_length(body) between 1 and 200),
  sticker text,                                       -- emoji or sticker id from the free set
  author_session_hash text not null,                  -- sha256(session salt + project), no personal data
  created_at timestamptz not null default now(),
  unique(slot_id)
);
create index if not exists gift_messages_project_idx on public.gift_messages(project_id);

-- 5. Creator access tokens (hashed only; attempts limited)
create table if not exists public.gift_access_tokens(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  token_hash text not null unique,
  role text not null default 'creator' check (role in ('creator','recovery')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.gift_creator_attempts(
  project_id uuid primary key references public.gift_projects(id) on delete cascade,
  failed_count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- 6. Shares and clicks (attribution)
create table if not exists public.gift_shares(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','facebook','messenger','instagram','tiktok','telegram','x','native','copy','qr','poster')),
  created_at timestamptz not null default now()
);
create table if not exists public.gift_share_clicks(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  share_id uuid references public.gift_shares(id) on delete set null,
  country text,
  language text,
  created_at timestamptz not null default now()
);

-- 7. Products (gift SKUs; separate from dating BOOST_7D)
create table if not exists public.gift_products(
  id text primary key,
  label jsonb not null default '{}'::jsonb,
  price_minor_usd int not null check (price_minor_usd >= 0),
  price_minor_pen int not null check (price_minor_pen >= 0),
  kind text not null check (kind in ('sticker_pack','wrapping','theme','gold_calendar','keepsake_hd','ai_song','ai_video','group_box')),
  active boolean not null default false,              -- enabled only after payment verification
  created_at timestamptz not null default now()
);

-- 8. Orders and entitlements
create table if not exists public.gift_orders(
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.gift_projects(id) on delete set null,
  product_id text not null references public.gift_products(id),
  buyer_session_hash text,
  buyer_user_id uuid,
  provider text not null default 'paypal' check (provider in ('paypal','mercadopago','yape')),
  amount_minor int not null,
  currency text not null check (currency in ('USD','PEN')),
  status text not null default 'created' check (status in ('created','approved','captured','refunded','failed','disputed')),
  provider_order_id text,
  provider_capture_id text,
  idempotency_key text not null unique,
  payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.gift_entitlements(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.gift_orders(id),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  product_id text not null,
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now()
);

-- 9. Holiday events database
create table if not exists public.holiday_events(
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null default '{}'::jsonb,
  country text not null,                              -- ISO code or 'global'
  region text,
  date_on date not null,
  date_type text not null default 'fixed' check (date_type in ('fixed','floating')),
  timezone text not null default 'America/Lima',
  category text not null check (category in ('legal','cultural','commercial')),
  source text,                                        -- official/trusted source URL
  verified_at timestamptz,
  cultural_note jsonb default '{}'::jsonb,
  template_hints text[] default '{}',
  seo_keywords jsonb default '[]'::jsonb,
  campaign_start date,
  campaign_end date,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now()
);

-- 10. SEO pages registry (programmatic SEO governance)
create table if not exists public.seo_pages(
  slug text primary key,
  kind text not null,
  title jsonb not null default '{}'::jsonb,
  meta_description jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  updated_at timestamptz not null default now()
);

-- 11. Content reports (moderation of gift messages)
create table if not exists public.gift_reports(
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.gift_projects(id) on delete cascade,
  message_id uuid references public.gift_messages(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

-- 12. Growth events (aggregate-only analytics)
create table if not exists public.growth_events(
  id bigint generated always as identity primary key,
  name text not null,
  project_id uuid,
  country text,
  language text,
  channel text,
  session_hash text,
  created_at timestamptz not null default now()
);
create index if not exists growth_events_name_ts_idx on public.growth_events(name, created_at);

-- RLS: no direct table access for anyone except service_role; all access via RPCs
alter table public.gift_templates enable row level security;
alter table public.gift_projects enable row level security;
alter table public.gift_slots enable row level security;
alter table public.gift_messages enable row level security;
alter table public.gift_access_tokens enable row level security;
alter table public.gift_creator_attempts enable row level security;
alter table public.gift_shares enable row level security;
alter table public.gift_share_clicks enable row level security;
alter table public.gift_products enable row level security;
alter table public.gift_orders enable row level security;
alter table public.gift_entitlements enable row level security;
alter table public.holiday_events enable row level security;
alter table public.seo_pages enable row level security;
alter table public.gift_reports enable row level security;
alter table public.growth_events enable row level security;
