-- CitaFuego V3.0 P1 — scheduled Secret Santa draws.
-- The daily ops job calls santa_run_scheduled_draws(); it draws every open
-- 'scheduled' event whose draw_date has passed. Idempotent (skip if drawn).

create or replace function public.santa_draw_scheduled(p_event uuid)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  found boolean;
  rec_excl boolean;
begin
  if not public.is_service_request() and auth.uid() is not null and not public.is_trust_admin(auth.uid()) then
    raise exception 'forbidden';
  end if;
  select * into e from public.secret_santa_events where id=p_event;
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
    found:=false;
    while nextTry[i]<=n and not found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;
      found:=true;
    end loop;
    if found then receiver_idx[i]:=j; used[j]:=true; i:=i+1;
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
revoke all on function public.santa_draw_scheduled(uuid) from public,anon,authenticated;
grant execute on function public.santa_draw_scheduled(uuid) to service_role;

create or replace function public.santa_run_scheduled_draws()
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare r record; v_total int:=0; v_drawn int:=0;
begin
  for r in select id from public.secret_santa_events where status='open' and draw_mode='scheduled' and draw_date<=now() loop
    v_total:=v_total+1;
    if (public.santa_draw_scheduled(r.id)->>'ok')::boolean then v_drawn:=v_drawn+1; end if;
  end loop;
  return jsonb_build_object('ok',true,'due',v_total,'drawn',v_drawn);
end; $$;
revoke all on function public.santa_run_scheduled_draws() from public,anon,authenticated;
grant execute on function public.santa_run_scheduled_draws() to service_role;
