-- CitaFuego Gifts — ops daily snapshots (written by the scheduled job only).
create table if not exists public.ops_daily_snapshots(
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.ops_daily_snapshots enable row level security;
create index if not exists ops_daily_snapshots_kind_ts_idx on public.ops_daily_snapshots(kind, created_at desc);
