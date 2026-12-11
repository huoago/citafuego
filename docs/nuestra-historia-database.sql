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
-- Serialize inserts per owner so concurrent requests cannot bypass the quota.
create or replace function public.guard_private_gift_story_quota() returns trigger
language plpgsql security invoker set search_path = '' as $quota$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.owner_id::text, 2147));
 if (select count(*) from public.private_gift_stories where owner_id = new.owner_id) >= 10 then
  raise exception 'gift_story_limit';
 end if;
 return new;
end;
$quota$;
revoke all on function public.guard_private_gift_story_quota() from public, anon, authenticated;
grant execute on function public.guard_private_gift_story_quota() to service_role;
drop trigger if exists guard_private_gift_story_quota on public.private_gift_stories;
create trigger guard_private_gift_story_quota before insert on public.private_gift_stories for each row execute function public.guard_private_gift_story_quota();
commit;
