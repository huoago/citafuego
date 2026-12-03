-- CitaFuego V3.0 P0 — Secret Santa core RPCs.
-- Pairing uses randomized backtracking (correct for exclusions + optional
-- no-reciprocal), idempotent per event, never exposes the full pairing table.

create or replace function public.gift_session_global(p_session text)
returns text language sql immutable as $$ select encode(digest(coalesce(p_session,'')||'::cf-global','sha256'),'hex'); $$;

-- 1. create event (anonymous; returns one-time admin token)
create or replace function public.santa_create_event(
  p_name text, p_organizer_nickname text, p_description text default null, p_timezone text default 'America/Lima',
  p_draw_date timestamptz default null, p_exchange_date timestamptz default null, p_location text default null,
  p_budget_min numeric default null, p_budget_max numeric default null, p_budget_currency text default 'PEN',
  p_registration_deadline timestamptz default null, p_allow_late_join boolean default true,
  p_wishlist_enabled boolean default true, p_allow_exclusions boolean default true,
  p_no_reciprocal boolean default false, p_shipping_mode boolean default false, p_draw_mode text default 'manual'
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  v_id uuid; v_slug text; v_token text; v_hash text; v_ok boolean:=false;
begin
  if char_length(coalesce(p_name,''))<1 or char_length(p_name)>80 then raise exception 'invalid_name'; end if;
  if char_length(coalesce(p_organizer_nickname,''))<1 or char_length(p_organizer_nickname)>40 then raise exception 'invalid_organizer'; end if;
  if p_budget_currency not in ('PEN','USD','EUR') then raise exception 'invalid_currency'; end if;
  if p_draw_mode not in ('manual','scheduled','live') then raise exception 'invalid_draw_mode'; end if;
  v_id:=gen_random_uuid();
  v_token:=encode(gen_random_bytes(24),'hex');
  v_hash:=public.gift_token_hash(v_token);
  loop
    v_slug:=lower(substr(encode(digest(v_id::text||v_token,'sha256'),'hex'),1,10));
    v_ok:=not exists(select 1 from public.secret_santa_events where share_slug=v_slug);
    exit when v_ok;
  end loop;
  insert into public.secret_santa_events(id,name,organizer_nickname,description,timezone,draw_date,exchange_date,location,budget_min,budget_max,budget_currency,registration_deadline,allow_late_join,wishlist_enabled,allow_exclusions,no_reciprocal,shipping_mode,draw_mode,admin_token_hash,share_slug)
  values(v_id,p_name,p_organizer_nickname,p_description,p_timezone,p_draw_date,p_exchange_date,p_location,p_budget_min,p_budget_max,p_budget_currency,p_registration_deadline,p_allow_late_join,p_wishlist_enabled,p_allow_exclusions,p_no_reciprocal,p_shipping_mode,p_draw_mode,v_hash,v_slug);
  insert into public.growth_events(name) values('santa_created');
  return jsonb_build_object('ok',true,'shareSlug',v_slug,'adminToken',v_token,'shareUrl','/gifts/amigo-secreto/e/'||v_slug);
end; $$;
revoke all on function public.santa_create_event(text,text,text,text,timestamptz,timestamptz,text,numeric,numeric,text,timestamptz,boolean,boolean,boolean,boolean,boolean,text) from public;
grant execute on function public.santa_create_event(text,text,text,text,timestamptz,timestamptz,text,numeric,numeric,text,timestamptz,boolean,boolean,boolean,boolean,boolean,text) to public,anon,authenticated;

-- 2. add participants (batch names); returns per-participant access tokens (once)
create or replace function public.santa_add_participants(p_slug text, p_names jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  n text; v_id uuid; v_token text; v_hash text;
  v_out jsonb:='[]'::jsonb;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if e.status='drawn' and not e.allow_late_join then raise exception 'draw_locked'; end if;
  if jsonb_typeof(p_names)<>'array' or jsonb_array_length(p_names)=0 then raise exception 'invalid_names'; end if;
  for n in select value from jsonb_array_elements_text(p_names) loop
    if char_length(trim(n))>=1 and char_length(trim(n))<=60 then
      v_id:=gen_random_uuid();
      v_token:=encode(gen_random_bytes(18),'hex');
      v_hash:=public.gift_token_hash(v_token);
      insert into public.secret_santa_participants(id,event_id,name,access_token_hash,status)
      values(v_id,e.id,trim(n),v_hash,'joined')
      on conflict(event_id,name,access_token_hash) do nothing;
      v_out:=v_out||jsonb_build_object('name',trim(n),'accessToken',v_token);
    end if;
  end loop;
  return jsonb_build_object('ok',true,'participants',v_out);
end; $$;
revoke all on function public.santa_add_participants(text,jsonb) from public;
grant execute on function public.santa_add_participants(text,jsonb) to public,anon,authenticated;

-- 3. public view: meta + participant count (no names, no assignments)
create or replace function public.santa_get_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'name',e.name,'organizerNickname',e.organizer_nickname,'description',e.description,
    'timezone',e.timezone,'drawDate',e.draw_date,'exchangeDate',e.exchange_date,'location',e.location,
    'budgetMin',e.budget_min,'budgetMax',e.budget_max,'budgetCurrency',e.budget_currency,
    'status',e.status,'drawMode',e.draw_mode,'participantCount',(select count(*)::int from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed')));
end; $$;
revoke all on function public.santa_get_public(text) from public;
grant execute on function public.santa_get_public(text) to public,anon,authenticated;

-- 4. set exclusions (admin only)
create or replace function public.santa_set_exclusions(p_slug text, p_admin_token text, p_exclusions jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype; ex jsonb; v_g uuid; v_x uuid;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  if not e.allow_exclusions then raise exception 'exclusions_disabled'; end if;
  delete from public.secret_santa_exclusions where event_id=e.id;
  if jsonb_typeof(p_exclusions)='array' then
    for ex in select value from jsonb_array_elements(p_exclusions) loop
      select id into v_g from public.secret_santa_participants where event_id=e.id and name=ex->>'from' limit 1;
      select id into v_x from public.secret_santa_participants where event_id=e.id and name=ex->>'to' limit 1;
      if v_g is not null and v_x is not null and v_g<>v_x then
        insert into public.secret_santa_exclusions(event_id,participant_id,excluded_id) values(e.id,v_g,v_x) on conflict do nothing;
      end if;
    end loop;
  end if;
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_set_exclusions(text,text,jsonb) from public;
grant execute on function public.santa_set_exclusions(text,text,jsonb) to public,anon,authenticated;

-- 5. draw — randomized backtracking, idempotent
create or replace function public.santa_draw(p_slug text, p_admin_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int; k int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  found boolean;
  rec_excl boolean;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  if exists(select 1 from public.secret_santa_assignments where event_id=e.id) then
    return jsonb_build_object('ok',true,'alreadyDrawn',true,'status',e.status);
  end if;
  select array_agg(id order by random()) into ids from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed');
  if ids is null or array_length(ids,1)<3 then raise exception 'not_enough_participants'; end if;
  n:=array_length(ids,1);
  rec_excl:=e.no_reciprocal;
  -- backtracking: receiver_idx[i] = receiver index for giver i; nextTry[i] = next candidate to try
  receiver_idx:=array_fill(0,array[n]);
  nextTry:=array_fill(1,array[n]);
  used:=array_fill(false,array[n]);
  i:=1;
  while i>=1 and i<=n loop
    found:=false;
    while nextTry[i]<=n and not found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;                       -- no self
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;  -- exclusion
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;  -- no immediate reciprocal
      found:=true;
    end loop;
    if found then
      receiver_idx[i]:=j; used[j]:=true;
      i:=i+1;
    else
      -- backtrack: clear current receiver, go back one position
      nextTry[i]:=1;
      i:=i-1;
      if i>=1 then
        used[receiver_idx[i]]:=false;
        receiver_idx[i]:=0;
      end if;
    end if;
  end loop;
  if i<1 then raise exception 'no_valid_solution'; end if;
  -- persist assignments
  for i in 1..n loop
    if receiver_idx[i]=0 then raise exception 'no_valid_solution'; end if;
    insert into public.secret_santa_assignments(event_id,giver_id,receiver_id) values(e.id,ids[i],ids[receiver_idx[i]]);
  end loop;
  update public.secret_santa_events set status='drawn', updated_at=now() where id=e.id;
  insert into public.growth_events(name) values('santa_drawn');
  return jsonb_build_object('ok',true,'alreadyDrawn',false,'participants',n);
end; $$;
revoke all on function public.santa_draw(text,text) from public;
grant execute on function public.santa_draw(text,text) to public,anon,authenticated;

-- 6. private result for a participant
create or replace function public.santa_my_result(p_slug text, p_participant_token text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype; r public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then return jsonb_build_object('found',false); end if;
  select * into r from public.secret_santa_participants
    where id=(select receiver_id from public.secret_santa_assignments where event_id=e.id and giver_id=p.id);
  if not found then return jsonb_build_object('found',true,'status',e.status,'drawn',false); end if;
  return jsonb_build_object('found',true,'status',e.status,'drawn',true,
    'receiverName',r.name,
    'budgetMin',e.budget_min,'budgetMax',e.budget_max,'budgetCurrency',e.budget_currency,
    'exchangeDate',e.exchange_date,'description',e.description,
    'receiverWishlist',(select row_to_json(w) from public.gift_wishlists w where w.participant_id=r.id));
end; $$;
revoke all on function public.santa_my_result(text,text) from public;
grant execute on function public.santa_my_result(text,text) to public,anon,authenticated;

-- 7. wishlist upsert (participant own only)
create or replace function public.santa_wishlist_upsert(p_slug text, p_participant_token text, p_likes text default null, p_dislikes text default null, p_interests text default null, p_favorite_colors text default null, p_product_links jsonb default '[]'::jsonb, p_sizes text default null, p_notes text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then raise exception 'invalid_token'; end if;
  insert into public.gift_wishlists(participant_id,likes,dislikes,interests,favorite_colors,product_links,sizes,notes)
  values(p.id,p_likes,p_dislikes,p_interests,p_favorite_colors,coalesce(p_product_links,'[]'::jsonb),p_sizes,p_notes)
  on conflict(participant_id) do update set likes=excluded.likes,dislikes=excluded.dislikes,interests=excluded.interests,favorite_colors=excluded.favorite_colors,product_links=excluded.product_links,sizes=excluded.sizes,notes=excluded.notes,updated_at=now();
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_wishlist_upsert(text,text,text,text,text,text,jsonb,text,text) from public;
grant execute on function public.santa_wishlist_upsert(text,text,text,text,text,text,jsonb,text,text) to public,anon,authenticated;

-- 8. checkin (participant)
create or replace function public.santa_checkin(p_slug text, p_participant_token text, p_state text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then raise exception 'invalid_token'; end if;
  if p_state not in ('confirmed','preparing','ready','attended','exchanged') then raise exception 'invalid_state'; end if;
  insert into public.secret_santa_checkins(event_id,participant_id,state) values(e.id,p.id,p_state)
  on conflict(participant_id) do update set state=excluded.state,updated_at=now();
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_checkin(text,text,text) from public;
grant execute on function public.santa_checkin(text,text,text) to public,anon,authenticated;

-- 9. organizer admin view (participants + checkins + draw status; NOT the pairing table)
create or replace function public.santa_admin_view(p_slug text, p_admin_token text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  return jsonb_build_object('name',e.name,'status',e.status,'drawMode',e.draw_mode,
    'participants',(select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'status',p.status,'checkin',c.state) order by p.joined_at),'[]'::jsonb)
      from public.secret_santa_participants p left join public.secret_santa_checkins c on c.participant_id=p.id where p.event_id=e.id),
    'drawnCount',(select count(*)::int from public.secret_santa_assignments a where a.event_id=e.id));
end; $$;
revoke all on function public.santa_admin_view(text,text) from public;
grant execute on function public.santa_admin_view(text,text) to public,anon,authenticated;
