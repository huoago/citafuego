insert into public.gift_products (id,label,price_minor_pen,price_minor_usd,kind,active) values
  ('STUDIO_CARD','{"es":"Tarjeta de edición única"}',399,0,'download',true),
  ('STUDIO_POSTER','{"es":"Póster de edición única"}',599,0,'download',true),
  ('STUDIO_INVITATION','{"es":"Invitación de edición única"}',599,0,'download',true),
  ('STUDIO_SEEDANCE_VIDEO','{"es":"Video personalizado con Seedance"}',0,0,'download',false),
  ('STUDIO_SUNO_SONG','{"es":"Canción personalizada con Suno"}',0,0,'download',false)
on conflict (id) do nothing;

create table public.shop_studio_editions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  sku text not null check (sku in ('STUDIO_CARD','STUDIO_POSTER','STUDIO_INVITATION','STUDIO_SEEDANCE_VIDEO','STUDIO_SUNO_SONG')),
  state text not null check (state in ('design_ready','music_requested','video_submitting','video_running','finalizing','media_ready','needs_review')),
  brief jsonb not null,
  content_sha256 text unique check (content_sha256 is null or content_sha256 ~ '^[a-f0-9]{64}$'),
  artwork text,
  provider_ref text unique,
  object_path text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, sku),
  foreign key (order_id, sku) references public.shop_entitlements(order_id, sku),
  check (state <> 'design_ready' or (artwork is not null and content_sha256 is not null)),
  check (state <> 'media_ready' or (object_path is not null and content_sha256 is not null and provider_ref is not null))
);
alter table public.shop_studio_editions enable row level security;
revoke all on public.shop_studio_editions from public,anon,authenticated;
grant select,insert,update on public.shop_studio_editions to service_role;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('shop-studio-private','shop-studio-private',false,20971520,array['video/mp4','audio/mpeg'])
on conflict (id) do nothing;

create function public.reserve_shop_studio_edition(
  p_order uuid, p_session text, p_sku text, p_state text, p_brief jsonb,
  p_artwork text default null, p_sha256 text default null
) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if not (
    (p_sku in ('STUDIO_CARD','STUDIO_POSTER','STUDIO_INVITATION') and p_state='design_ready')
    or (p_sku='STUDIO_SUNO_SONG' and p_state='music_requested')
    or (p_sku='STUDIO_SEEDANCE_VIDEO' and p_state='video_submitting')
  ) then raise exception 'invalid_studio_product'; end if;
  -- Match the settlement lock order so a concurrent reversal wins or completes cleanly.
  perform 1 from public.gift_orders o where o.id=p_order and o.status='captured'
    and o.provider='yape' and o.product_id='SHOP_CART'
    and o.buyer_session_hash=public.gift_session_global('shop:' || p_session) for update;
  if not found then return null; end if;
  perform 1 from public.shop_entitlements e where e.order_id=p_order and e.sku=p_sku and e.status='active';
  if not found then return null; end if;
  insert into public.shop_studio_editions (order_id,sku,state,brief,artwork,content_sha256)
    values (p_order,p_sku,p_state,p_brief,p_artwork,p_sha256)
    on conflict (order_id,sku) do nothing returning id into v_id;
  return v_id;
end; $$;
revoke all on function public.reserve_shop_studio_edition(uuid,text,text,text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.reserve_shop_studio_edition(uuid,text,text,text,jsonb,text,text) to service_role;
