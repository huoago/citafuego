-- Review and apply in staging before production. This script is not automatically deployed.
begin;
create table if not exists public.private_gift_stories (
 id text primary key check (id ~ '^[A-Za-z0-9_-]{32}$'),
 owner_id uuid not null references auth.users(id) on delete cascade,
 envelope jsonb not null check (octet_length(envelope::text) <= 3300000),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '365 days')
);
create index if not exists private_gift_stories_owner_idx on public.private_gift_stories(owner_id);
alter table public.private_gift_stories enable row level security;
revoke all on public.private_gift_stories from public, anon, authenticated;
grant select,insert,delete on public.private_gift_stories to service_role;
-- No direct anonymous/authenticated access. Only server routes authorize writes.
commit;
