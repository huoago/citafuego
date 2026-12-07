insert into public.gift_products (id,label,kind,price_minor_pen,price_minor_usd,active)
values
  ('ASTRO_PALM_COMPARISON','{"es":"Informe comparativo de manos","en":"Palm comparison report","pt":"Relatório comparativo das mãos","zh":"手相照片对照报告"}','doc',500,0,true),
  ('ASTRO_FACE_COMPARISON','{"es":"Informe comparativo del rostro","en":"Portrait comparison report","pt":"Relatório comparativo do rosto","zh":"面相照片对照报告"}','doc',500,0,true)
on conflict (id) do nothing;

create table public.shop_issued_reports (
  entitlement_id uuid primary key references public.shop_entitlements(id) on delete cascade,
  snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=120000),
  pdf_base64 text not null check(length(pdf_base64) between 100 and 1200000),
  pdf_sha256 text not null unique check(pdf_sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.shop_issued_reports enable row level security;
revoke all on public.shop_issued_reports from public,anon,authenticated,service_role;
grant select,insert on public.shop_issued_reports to service_role;

create function public.lookup_digital_edition(p_channel text,p_id uuid)
returns jsonb language sql stable security definer set search_path=public as $$
  select case p_channel
    when 'S' then (
      select jsonb_build_object('sku',e.sku,'state',case when e.status='active' and o.status='captured' then 'issued' else 'revoked' end,
        'date',(e.created_at at time zone 'America/Lima')::date,'sha256',case when e.status='active' and o.status='captured' then r.pdf_sha256 end)
      from public.shop_entitlements e
      join public.gift_orders o on o.id=e.order_id
      left join public.shop_issued_reports r on r.entitlement_id=e.id
      where e.id=p_id
    )
    when 'G' then (
      select jsonb_build_object('sku',e.product_id,'state',case when e.status='active' and o.status='captured' then 'issued' else 'revoked' end,
        'date',(e.created_at at time zone 'America/Lima')::date)
      from public.gift_entitlements e join public.gift_orders o on o.id=e.order_id where e.id=p_id
    )
  end;
$$;
revoke all on function public.lookup_digital_edition(text,uuid) from public,anon,authenticated;
grant execute on function public.lookup_digital_edition(text,uuid) to service_role;
