-- CitaFuego V3.1 — editable ad slots for public tool pages.
-- Ads are managed in the admin backend; empty/inactive slots render the
-- "广告招商" (ad space for rent) placeholder on the public site.

create table if not exists public.site_ads(
  id uuid primary key default gen_random_uuid(),
  slot_key text not null unique,
  title text,
  body text,
  cta_text text,
  cta_url text,
  image_url text,
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.site_ads enable row level security;
create index if not exists site_ads_slot_idx on public.site_ads(slot_key);

-- admin: upsert one ad slot
create or replace function public.admin_upsert_site_ad(
  p_slot_key text, p_title text, p_body text, p_cta_text text, p_cta_url text,
  p_image_url text, p_active boolean, p_starts_at timestamptz default null, p_ends_at timestamptz default null
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_slot_key !~ '^[a-z0-9-]{3,64}$' then raise exception 'invalid_slot_key'; end if;
  insert into public.site_ads(slot_key,title,body,cta_text,cta_url,image_url,active,starts_at,ends_at,updated_by,updated_at)
  values(p_slot_key,p_title,p_body,p_cta_text,p_cta_url,p_image_url,coalesce(p_active,false),p_starts_at,p_ends_at,v_admin,now())
  on conflict(slot_key) do update set title=excluded.title,body=excluded.body,cta_text=excluded.cta_text,cta_url=excluded.cta_url,
    image_url=excluded.image_url,active=excluded.active,starts_at=excluded.starts_at,ends_at=excluded.ends_at,updated_by=excluded.updated_by,updated_at=now();
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'site_ad_upsert','site_ad',p_slot_key,jsonb_build_object('active',coalesce(p_active,false),'title',p_title));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_upsert_site_ad(text,text,text,text,text,text,boolean,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_upsert_site_ad(text,text,text,text,text,text,boolean,timestamptz,timestamptz) to authenticated,service_role;

-- admin: list all slots
create or replace function public.admin_list_site_ads()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('ads',(select coalesce(jsonb_agg(to_jsonb(a) order by a.slot_key),'[]'::jsonb) from public.site_ads a));
end; $$;
revoke all on function public.admin_list_site_ads() from public,anon;
grant execute on function public.admin_list_site_ads() to authenticated,service_role;

-- public: active ad for a slot (or null)
create or replace function public.get_site_ad(p_slot_key text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a public.site_ads%rowtype;
begin
  select * into a from public.site_ads
  where slot_key=p_slot_key and active
    and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now())
  limit 1;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'title',a.title,'body',a.body,'ctaText',a.cta_text,'ctaUrl',a.cta_url,'imageUrl',a.image_url);
end; $$;
revoke all on function public.get_site_ad(text) from public;
grant execute on function public.get_site_ad(text) to public,anon,authenticated;
