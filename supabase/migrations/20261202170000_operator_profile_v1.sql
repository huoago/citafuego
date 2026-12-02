-- CitaFuego V1.1: operator (legal identity) profile slot.
-- Values are ONLY writable by trust admins; the public read returns nothing
-- until the owner publishes real data. No fabrication possible.

create table if not exists public.operator_profile(
  id smallint primary key default 1 check (id=1),
  legal_name text,
  ruc text,
  address text,
  city text,
  country text not null default 'PE',
  support_email text,
  support_phone text,
  business_hours text,
  privacy_email text,
  claims_email text,
  is_published boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.operator_profile enable row level security;

create or replace function public.admin_upsert_operator_profile(
  p_legal_name text, p_ruc text, p_address text, p_city text, p_country text default 'PE',
  p_support_email text default null, p_support_phone text default null, p_business_hours text default null,
  p_privacy_email text default null, p_claims_email text default null, p_is_published boolean default false
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  insert into public.operator_profile(id,legal_name,ruc,address,city,country,support_email,support_phone,business_hours,privacy_email,claims_email,is_published,updated_by,updated_at)
  values(1,p_legal_name,p_ruc,p_address,p_city,p_country,p_support_email,p_support_phone,p_business_hours,p_privacy_email,p_claims_email,coalesce(p_is_published,false),v_admin,now())
  on conflict(id) do update set
    legal_name=excluded.legal_name, ruc=excluded.ruc, address=excluded.address, city=excluded.city, country=excluded.country,
    support_email=excluded.support_email, support_phone=excluded.support_phone, business_hours=excluded.business_hours,
    privacy_email=excluded.privacy_email, claims_email=excluded.claims_email, is_published=excluded.is_published,
    updated_by=excluded.updated_by, updated_at=now();
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'operator_profile_update','operator_profile','1',jsonb_build_object('published',coalesce(p_is_published,false),'legalName',p_legal_name));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_upsert_operator_profile(text,text,text,text,text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.admin_upsert_operator_profile(text,text,text,text,text,text,text,text,text,text,boolean) to authenticated,service_role;

create or replace function public.get_public_operator_profile()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_row public.operator_profile%rowtype;
begin
  select * into v_row from public.operator_profile where id=1 and is_published;
  if not found then return jsonb_build_object('published',false); end if;
  return jsonb_build_object(
    'published',true,
    'legalName',v_row.legal_name,
    'ruc',v_row.ruc,
    'address',v_row.address,
    'city',v_row.city,
    'country',v_row.country,
    'supportEmail',v_row.support_email,
    'supportPhone',v_row.support_phone,
    'businessHours',v_row.business_hours,
    'privacyEmail',v_row.privacy_email,
    'claimsEmail',v_row.claims_email,
    'updatedAt',v_row.updated_at
  );
end; $$;
revoke all on function public.get_public_operator_profile() from public;
grant execute on function public.get_public_operator_profile() to public,anon,authenticated;

create or replace function public.admin_get_operator_profile()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_row public.operator_profile%rowtype;
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  select * into v_row from public.operator_profile where id=1;
  if not found then return jsonb_build_object('exists',false); end if;
  return jsonb_build_object(
    'exists',true,'legalName',v_row.legal_name,'ruc',v_row.ruc,'address',v_row.address,'city',v_row.city,
    'country',v_row.country,'supportEmail',v_row.support_email,'supportPhone',v_row.support_phone,
    'businessHours',v_row.business_hours,'privacyEmail',v_row.privacy_email,'claimsEmail',v_row.claims_email,
    'isPublished',v_row.is_published,'updatedAt',v_row.updated_at
  );
end; $$;
revoke all on function public.admin_get_operator_profile() from public,anon;
grant execute on function public.admin_get_operator_profile() to authenticated,service_role;
