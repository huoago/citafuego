-- CitaFuego V3.0 — template versioning (render engine governance).

alter table public.gift_templates add column if not exists template_version text not null default '1.0';

create table if not exists public.gift_template_versions(
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.gift_templates(id) on delete cascade,
  version text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(template_id, version)
);
alter table public.gift_template_versions enable row level security;

-- seed version rows for existing templates
insert into public.gift_template_versions(template_id, version, payload)
select id, template_version, jsonb_build_object('label',label,'themeCss',theme_css,'kind',kind)
from public.gift_templates
on conflict(template_id, version) do nothing;
