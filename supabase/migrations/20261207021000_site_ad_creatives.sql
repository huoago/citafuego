alter table public.site_ads add column video_url text;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('site-ads-media','site-ads-media',true,20971520,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict(id) do nothing;

create function public.admin_get_ad_creatives()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.admin_has_any_role(array['super_admin','growth','content','finance','analyst'])
    or not public.merchant_role_is_current(array['super_admin','growth','content','finance','analyst']) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(a) order by a.slot_key),'[]'::jsonb) from public.site_ads a);
end; $$;
revoke all on function public.admin_get_ad_creatives() from public,anon;
grant execute on function public.admin_get_ad_creatives() to authenticated;

create function public.admin_save_ad_creative(p_slot text,p_title text,p_body text,p_cta text,p_link text,
  p_image text,p_video text,p_active boolean,p_start timestamptz,p_end timestamptz)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.admin_has_any_role(array['super_admin','growth','content','finance'])
    or not public.merchant_role_is_current(array['super_admin','growth','content','finance']) then raise exception 'forbidden'; end if;
  if p_slot is null or p_slot not in ('home','shop','astro','gifts-hub','gifts-navidad','gifts-tool-amigo-secreto','gifts-tool-sorteador',
      'gifts-tool-adviento','gifts-tool-ruleta','gifts-tool-tarjetas','gifts-tool-cumpleanos')
    or length(p_title)>100 or length(p_body)>700 or length(p_cta)>45
    or (p_start is not null and p_end is not null and p_end<=p_start)
    or ((nullif(btrim(p_cta),'') is null) <> (p_link is null))
    or (p_active and coalesce(nullif(btrim(p_title),''),nullif(btrim(p_body),''),p_image,p_video,p_link) is null)
    or exists(select 1 from unnest(array[p_link,p_image,p_video]) u(value)
      where value is not null and (length(value)>1500 or value !~ '^https://[^/@[:space:]]+([/?#]|$)' or value ~ '[[:space:]]'))
    then raise exception 'invalid_creative';
  end if;
  insert into public.site_ads(slot_key,title,body,cta_text,cta_url,image_url,video_url,active,starts_at,ends_at,updated_by,updated_at)
  values(p_slot,p_title,p_body,p_cta,p_link,p_image,p_video,coalesce(p_active,false),p_start,p_end,auth.uid(),now())
  on conflict(slot_key) do update set title=excluded.title,body=excluded.body,cta_text=excluded.cta_text,cta_url=excluded.cta_url,
    image_url=excluded.image_url,video_url=excluded.video_url,active=excluded.active,starts_at=excluded.starts_at,
    ends_at=excluded.ends_at,updated_by=excluded.updated_by,updated_at=excluded.updated_at;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(auth.uid(),'site_ad_upsert','site_ad',p_slot,jsonb_build_object('title',p_title,'active',coalesce(p_active,false)));
end; $$;
revoke all on function public.admin_save_ad_creative(text,text,text,text,text,text,text,boolean,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_save_ad_creative(text,text,text,text,text,text,text,boolean,timestamptz,timestamptz) to authenticated;
revoke execute on function public.admin_upsert_site_ad(text,text,text,text,text,text,boolean,timestamptz,timestamptz) from authenticated;

create or replace function public.get_site_ad(p_slot_key text)
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce((
    select jsonb_build_object('found',true,'title',a.title,'body',a.body,'ctaText',a.cta_text,
      'ctaUrl',a.cta_url,'imageUrl',a.image_url,'videoUrl',a.video_url)
    from public.site_ads a where a.slot_key=p_slot_key and a.active and (a.starts_at is null or a.starts_at<=now())
      and (a.ends_at is null or a.ends_at>now())
  ),'{"found":false}'::jsonb);
$$;
