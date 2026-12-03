-- Keep all four SKUs inactive. Historical orders and entitlements are untouched.
update public.gift_products as product
set price_minor_pen = prices.minor, active = false
from (values
  ('GIFT_THEME_PREMIUM', 199),
  ('GIFT_CALENDAR_GOLD', 299),
  ('GIFT_SECRET_SANTA_PREMIUM', 299),
  ('GIFT_MEMORY_BOOK_HD', 699)
) as prices(sku, minor)
where product.id = prices.sku;

create or replace function public.reconcile_gift_yape_payment(p_order uuid, p_payment_id text, p_status text, p_amount integer, p_refunded integer)
returns text language plpgsql security definer set search_path=public as $$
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
  if not found or ord.currency is distinct from 'PEN' then raise exception 'order_terms_mismatch'; end if;
  -- Reconcile against the immutable order amount after catalog repricing.
  if p_amount is distinct from ord.amount_minor then raise exception 'amount_mismatch'; end if;
  if (ord.provider_order_id is not null and ord.provider_order_id <> p_payment_id) then raise exception 'provider_order_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;

  if p_status in ('refunded','charged_back') or p_refunded >= p_amount then
    reversal_kind := case when p_status='charged_back' then 'chargeback' else 'refund' end;
    next_status := case when reversal_kind='chargeback' then 'disputed' else 'refunded' end;
    update public.gift_entitlements set status='revoked' where order_id=p_order and status='active';
    update public.gift_orders set status=next_status, provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return next_status;
  end if;

  if p_status='approved' then
    if ord.status='captured' then return 'captured'; end if;
    update public.gift_orders set status='captured', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    perform public.grant_gift_entitlement(p_order);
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

create or replace function public.santa_add_participants(p_slug text, p_names jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  n text; v_id uuid; v_token text; v_hash text;
  v_out jsonb:='[]'::jsonb;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug for update;
  if not found then raise exception 'event_not_found'; end if;
  if e.status <> 'open' or (e.registration_deadline is not null and e.registration_deadline <= now()) then raise exception 'draw_locked'; end if;
  if jsonb_typeof(p_names) is distinct from 'array' then raise exception 'invalid_names'; end if;
  if jsonb_array_length(p_names) not between 1 and 40 then raise exception 'invalid_names'; end if;
  if (select count(*) from public.secret_santa_participants where event_id=e.id) + jsonb_array_length(p_names)>120 then raise exception 'event_full'; end if;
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

create or replace function public.santa_get_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'name',e.name,'organizerNickname',e.organizer_nickname,'description',e.description,
    'timezone',e.timezone,'drawDate',e.draw_date,'exchangeDate',e.exchange_date,'location',e.location,
    'budgetMin',e.budget_min,'budgetMax',e.budget_max,'budgetCurrency',e.budget_currency,
    'status',e.status,'canJoin',e.status='open' and (e.registration_deadline is null or e.registration_deadline > now()) and
    (select count(*) from public.secret_santa_participants where event_id=e.id)<120,'drawMode',e.draw_mode,'participantCount',(select count(*)::int from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed')));
end; $$;

create or replace function public.santa_draw(p_slug text, p_admin_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int; k int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  candidate_found boolean;
  rec_excl boolean;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug for update;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  if exists(select 1 from public.secret_santa_assignments where event_id=e.id) then
    return jsonb_build_object('ok',true,'alreadyDrawn',true,'status',e.status);
  end if;
  if e.status <> 'open' then raise exception 'draw_locked'; end if;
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
    candidate_found:=false;
    while nextTry[i]<=n and not candidate_found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;                       -- no self
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;  -- exclusion
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;  -- no immediate reciprocal
      candidate_found:=true;
    end loop;
    if candidate_found then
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

create or replace function public.santa_draw_scheduled(p_event uuid)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  candidate_found boolean;
  rec_excl boolean;
begin
  if not public.is_service_request() and auth.uid() is not null and not public.is_trust_admin(auth.uid()) then
    raise exception 'forbidden';
  end if;
  select * into e from public.secret_santa_events where id=p_event for update;
  if not found then raise exception 'event_not_found'; end if;
  if e.status<>'open' or e.draw_mode<>'scheduled' or e.draw_date is null or e.draw_date>now() then
    return jsonb_build_object('ok',false,'reason','not_due');
  end if;
  if exists(select 1 from public.secret_santa_assignments where event_id=e.id) then
    return jsonb_build_object('ok',true,'alreadyDrawn',true);
  end if;
  select array_agg(id order by random()) into ids from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed');
  if ids is null or array_length(ids,1)<3 then return jsonb_build_object('ok',false,'reason','not_enough_participants'); end if;
  n:=array_length(ids,1);
  rec_excl:=e.no_reciprocal;
  receiver_idx:=array_fill(0,array[n]);
  nextTry:=array_fill(1,array[n]);
  used:=array_fill(false,array[n]);
  i:=1;
  while i>=1 and i<=n loop
    candidate_found:=false;
    while nextTry[i]<=n and not candidate_found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;
      candidate_found:=true;
    end loop;
    if candidate_found then receiver_idx[i]:=j; used[j]:=true; i:=i+1;
    else nextTry[i]:=1; i:=i-1;
      if i>=1 then used[receiver_idx[i]]:=false; receiver_idx[i]:=0; end if;
    end if;
  end loop;
  if i<1 then
    update public.secret_santa_events set updated_at=now() where id=e.id;
    return jsonb_build_object('ok',false,'reason','no_valid_solution');
  end if;
  for i in 1..n loop
    if receiver_idx[i]=0 then update public.secret_santa_events set updated_at=now() where id=e.id; return jsonb_build_object('ok',false,'reason','no_valid_solution'); end if;
    insert into public.secret_santa_assignments(event_id,giver_id,receiver_id) values(e.id,ids[i],ids[receiver_idx[i]]);
  end loop;
  update public.secret_santa_events set status='drawn', updated_at=now() where id=e.id;
  insert into public.growth_events(name) values('santa_drawn_scheduled');
  return jsonb_build_object('ok',true,'participants',n);
end; $$;

create or replace function public.santa_set_exclusions(p_slug text, p_admin_token text, p_exclusions jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype; ex jsonb; v_g uuid; v_x uuid;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug for update;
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

-- An invited person joins with a browser-generated resume credential. The
-- event row serializes self-join, bulk adds and both draw paths.
create or replace function public.santa_join_event(p_slug text, p_name text, p_participant_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  existing public.secret_santa_participants%rowtype;
  participant_name text := btrim(coalesce(p_name, ''));
  token_hash text;
begin
  if char_length(participant_name) not between 1 and 60 then raise exception 'invalid_name'; end if;
  if coalesce(p_participant_token, '') !~ '^[0-9a-f]{48}$' then raise exception 'invalid_token'; end if;
  select * into e from public.secret_santa_events where share_slug=p_slug for update;
  if not found then raise exception 'event_not_found'; end if;
  token_hash := public.gift_token_hash(p_participant_token);
  select * into existing from public.secret_santa_participants where event_id=e.id and access_token_hash=token_hash;
  if found then
    if existing.status not in ('joined', 'confirmed') then raise exception 'registration_closed'; end if;
    return jsonb_build_object('ok', true, 'alreadyJoined', true);
  end if;
  if e.status <> 'open' or (e.registration_deadline is not null and e.registration_deadline <= now()) then
    raise exception 'registration_closed';
  end if;
  if (select count(*) from public.secret_santa_participants where event_id=e.id) >= 120 then raise exception 'event_full'; end if;
  insert into public.secret_santa_participants(event_id, name, access_token_hash, status)
  values (e.id, participant_name, token_hash, 'joined');
  return jsonb_build_object('ok', true, 'alreadyJoined', false);
end; $$;
revoke all on function public.santa_join_event(text,text,text) from public,anon,authenticated;
grant execute on function public.santa_join_event(text,text,text) to anon,authenticated,service_role;
