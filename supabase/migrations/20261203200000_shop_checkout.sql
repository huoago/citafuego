-- CitaFuego Shop — direct-purchase flow (no gift project required).
-- Seeds the 60-SKU catalog into gift_products and adds a shop order + download-entitlement path.

-- Extend the kind constraint to allow shop product kinds.
alter table public.gift_products drop constraint if exists gift_products_kind_check;
alter table public.gift_products add constraint gift_products_kind_check check (
  kind = any(array['sticker_pack','wrapping','theme','gold_calendar','keepsake_hd','ai_song','ai_video','group_box','doc','download','gift']::text[])
);

-- Seed the 56 new SKUs (4 GIFT_ SKUs already exist). active=true only for products whose real
-- generation is implemented; the rest stay catalogued but closed.
insert into public.gift_products(id,label,price_minor_pen,price_minor_usd,kind,active) values
('GIFT_BIRTHDAY_PREMIUM','{"es":"Caja sorpresa de cumpleaños premium"}',399,399,'theme',false),
('GIFT_NEW_YEAR_CAPSULE','{"es":"Cápsula del tiempo de Año Nuevo"}',399,399,'theme',false),
('GIFT_VALENTINE_PREMIUM','{"es":"Caja sorpresa de San Valentín"}',499,499,'theme',false),
('GIFT_MOTHERS_DAY','{"es":"Regalo del Día de la Madre"}',499,499,'gift',false),
('GIFT_FATHERS_DAY','{"es":"Regalo del Día del Padre"}',499,499,'gift',false),
('GIFT_GROUP_WALL_PREMIUM','{"es":"Muro de felicitaciones premium"}',599,599,'theme',false),
('GIFT_TREASURE_HUNT','{"es":"Búsqueda del tesoro digital"}',699,699,'gift',false),
('LOVE_LETTER_PREMIUM','{"es":"Carta de amor premium"}',299,299,'doc',true),
('LOVE_STORY_BOOK','{"es":"Libro de historia de amor"}',699,699,'doc',false),
('LOVE_100_DAY_CHALLENGE','{"es":"Reto de 100 días en pareja"}',499,499,'doc',false),
('LOVE_WISH_BOOK','{"es":"Manual de deseos en pareja"}',399,399,'doc',false),
('LOVE_DATE_CARDS','{"es":"Cartas de citas creativas"}',399,399,'doc',true),
('FAMILY_YEAR_BOOK','{"es":"Libro familiar anual"}',999,999,'doc',false),
('FRIENDSHIP_BOOK','{"es":"Libro de amistad"}',699,699,'doc',false),
('BABY_GROWTH_BOOK','{"es":"Libro de crecimiento del bebé"}',699,699,'doc',false),
('PET_MEMORY_BOOK','{"es":"Libro de recuerdos de mascota"}',699,699,'doc',false),
('EVENT_WEDDING_INVITATION','{"es":"Invitación de boda premium"}',699,699,'doc',true),
('EVENT_BIRTHDAY_INVITATION','{"es":"Invitación de cumpleaños premium"}',399,399,'doc',true),
('EVENT_WEDDING_PLANNER','{"es":"Planificador de boda"}',999,999,'doc',false),
('EVENT_TABLE_CARDS','{"es":"Tarjetas de mesa de boda"}',499,499,'doc',false),
('EVENT_BIRTHDAY_PRINT_PACK','{"es":"Kit de fiesta de cumpleaños"}',599,599,'doc',false),
('EVENT_WEDDING_MEMORY_BOOK','{"es":"Álbum de recuerdos de boda"}',999,999,'doc',false),
('EVENT_GRADUATION_BOOK','{"es":"Álbum de graduación"}',699,699,'doc',false),
('EVENT_FAREWELL_BOOK','{"es":"Álbum de despedida"}',699,699,'doc',false),
('EVENT_PARTY_GAME_PACK','{"es":"Pack de juegos para fiestas"}',499,499,'doc',false),
('EVENT_TEAM_BUILDING_PACK','{"es":"Kit de team building"}',699,699,'doc',false),
('DESIGN_WALLPAPER_PACK','{"es":"Pack de fondos de pantalla"}',299,299,'doc',true),
('DESIGN_CUSTOM_CALENDAR','{"es":"Calendario anual personalizado"}',499,499,'doc',false),
('DESIGN_DIGITAL_PLANNER','{"es":"Agenda digital"}',699,699,'doc',false),
('DESIGN_HABIT_TRACKER','{"es":"Seguimiento de hábitos"}',399,399,'doc',false),
('DESIGN_BUDGET_TEMPLATE','{"es":"Plantilla de presupuesto"}',499,499,'doc',false),
('DESIGN_BUSINESS_CARD','{"es":"Tarjeta de presentación digital"}',399,399,'doc',false),
('DESIGN_SOCIAL_TEMPLATES','{"es":"Plantillas para redes sociales"}',599,599,'doc',false),
('DESIGN_STICKER_PACK','{"es":"Pack de stickers digitales"}',299,299,'doc',false),
('DESIGN_PHOTO_COLLAGE','{"es":"Collage de fotos conmemorativo"}',399,399,'doc',false),
('DESIGN_CERTIFICATE_PACK','{"es":"Pack de certificados"}',499,499,'doc',false),
('ASTRO_YEAR_REPORT','{"es":"Informe astrológico anual"}',699,699,'doc',false),
('ASTRO_BIRTH_CHART','{"es":"Carta astral personal"}',999,999,'doc',false),
('ASTRO_COUPLE_REPORT','{"es":"Informe de compatibilidad de pareja"}',499,499,'doc',false),
('ASTRO_TAROT_REPORT','{"es":"Informe de tarot del amor"}',399,399,'doc',false),
('ASTRO_NUMEROLOGY_REPORT','{"es":"Informe de numerología"}',399,399,'doc',false),
('ASTRO_CHINESE_ZODIAC','{"es":"Informe de horóscopo chino"}',499,499,'doc',false),
('ASTRO_BAZI_REPORT','{"es":"Informe de BaZi y cinco elementos"}',999,999,'doc',false),
('ASTRO_FENG_SHUI_REPORT','{"es":"Informe de Feng Shui del hogar"}',999,999,'doc',false),
('ASTRO_ICHING_BOOK','{"es":"Manual de los 64 hexagramas"}',699,699,'doc',false),
('ASTRO_SELF_DISCOVERY','{"es":"Manual de autoexploración"}',1499,1499,'doc',false),
('EDU_ANIMAL_BOOK','{"es":"Enciclopedia de animales"}',699,699,'doc',false),
('EDU_PLANT_BOOK','{"es":"Enciclopedia de plantas"}',699,699,'doc',false),
('EDU_OCEAN_BOOK','{"es":"Enciclopedia de vida marina"}',699,699,'doc',false),
('EDU_WORLD_TRAVEL_BOOK','{"es":"Guía de viaje por el mundo"}',999,999,'doc',false),
('EDU_FLAG_CAPITAL_CARDS','{"es":"Tarjetas de banderas y capitales"}',499,499,'doc',true),
('EDU_TRAVEL_ENGLISH','{"es":"Inglés para viajar"}',699,699,'doc',false),
('EDU_TRAVEL_SPANISH','{"es":"Español para viajar"}',699,699,'doc',false),
('EDU_FAMILY_GAME_PACK','{"es":"Pack de juegos familiares"}',599,599,'doc',false),
('EDU_GREEN_30_DAYS','{"es":"30 días de vida verde"}',499,499,'doc',true),
('EDU_GARDEN_PLANNER','{"es":"Planificador de huerto urbano"}',499,499,'doc',false)
on conflict(id) do nothing;

-- Shop download entitlements (order -> sku, no project required).
create table if not exists public.shop_entitlements(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique,
  sku text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
alter table public.shop_entitlements enable row level security;

-- Create a shop order without a gift project (mode A: direct purchase).
create or replace function public.create_shop_order(p_sku text, p_idempotency_key text, p_session text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  sku public.gift_products%rowtype;
  ord public.gift_orders%rowtype;
  v_key text:=trim(coalesce(p_idempotency_key,''));
  v_hash text;
begin
  if p_sku !~ '^[A-Z0-9_]{3,64}$' then raise exception 'invalid_sku'; end if;
  if v_key !~ '^[A-Za-z0-9._:-]{8,200}$' then raise exception 'invalid_idempotency_key'; end if;
  select * into sku from public.gift_products where id=p_sku and active;
  if not found then raise exception 'product_unavailable'; end if;
  if sku.price_minor_pen is null or sku.price_minor_pen <= 0 then raise exception 'pen_price_missing'; end if;
  v_hash:=public.gift_session_global(coalesce(p_session,'anon'));
  select * into ord from public.gift_orders where buyer_session_hash=v_hash and idempotency_key=v_key;
  if found then
    return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency,'alreadyExists',true);
  end if;
  insert into public.gift_orders(product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
  values(p_sku,v_hash,'yape',sku.price_minor_pen,'PEN','created',v_key)
  returning * into ord;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status','created','amountMinor',ord.amount_minor,'currency','PEN','alreadyExists',false);
end; $$;
revoke all on function public.create_shop_order(text,text,text) from public,anon;
grant execute on function public.create_shop_order(text,text,text) to public,anon,authenticated;

-- Reconcile a shop Yape payment (no project): grant a download entitlement on capture.
create or replace function public.reconcile_shop_yape_payment(p_order uuid, p_payment_id text, p_status text, p_amount integer, p_refunded integer)
returns text language plpgsql security definer set search_path=public, extensions as $$
declare
  ord public.gift_orders%rowtype;
  sku public.gift_products%rowtype;
  reversal_kind text; next_status text;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_payment_id is null or p_payment_id !~ '^[0-9]{1,24}$' then raise exception 'provider_payment_mismatch'; end if;
  select * into ord from public.gift_orders where id=p_order and provider='yape' for update;
  if not found then return 'not_found'; end if;
  select * into sku from public.gift_products where id=ord.product_id;
  if not found or sku.price_minor_pen is distinct from ord.amount_minor or ord.currency<>'PEN' then raise exception 'order_terms_mismatch'; end if;
  if p_amount is distinct from ord.amount_minor then raise exception 'amount_mismatch'; end if;
  if (ord.provider_order_id is not null and ord.provider_order_id <> p_payment_id) then raise exception 'provider_order_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;

  if p_status in ('refunded','charged_back') or p_refunded >= p_amount then
    reversal_kind := case when p_status='charged_back' then 'chargeback' else 'refund' end;
    next_status := case when reversal_kind='chargeback' then 'disputed' else 'refunded' end;
    update public.shop_entitlements set status='revoked' where order_id=p_order and status='active';
    update public.gift_orders set status=next_status, provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return next_status;
  end if;

  if p_status='approved' then
    if ord.status='captured' then return 'captured'; end if;
    update public.gift_orders set status='captured', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    insert into public.shop_entitlements(order_id,sku) values(p_order,ord.product_id)
      on conflict(order_id) do update set status='active';
    return 'captured';
  end if;

  if ord.status in ('captured','failed') then return ord.status; end if;
  if p_status in ('rejected','cancelled') then
    update public.gift_orders set status='failed', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return 'failed';
  end if;
  update public.gift_orders set status='created', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
  return 'processing';
end; $$;
revoke all on function public.reconcile_shop_yape_payment(uuid,text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.reconcile_shop_yape_payment(uuid,text,text,integer,integer) to service_role;
