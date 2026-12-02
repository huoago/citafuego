-- CitaFuego V1.1: admin video review loop (approve / reject profile videos).
-- Additive; admin-only SECURITY DEFINER. Mirrors the photo review contract.

create or replace function public.admin_review_profile_video(p_video uuid, p_decision text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_admin uuid:=auth.uid();
  v_video public.profile_videos%rowtype;
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'invalid_decision'; end if;
  select * into v_video from public.profile_videos where id=p_video;
  if not found then raise exception 'not_found'; end if;
  if v_video.status <> 'pending' then raise exception 'already_reviewed'; end if;
  update public.profile_videos
  set status=p_decision, updated_at=now()
  where id=p_video;
  insert into public.moderation_queue(user_id,kind,ref_id,status,note,reviewed_at,reviewed_by)
  values(v_video.user_id,'video',p_video::text,p_decision,coalesce(p_reason,'video review'),now(),v_admin);
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'video_review','profile_video',p_video::text,coalesce(p_reason,'video review'));
  return jsonb_build_object('ok',true,'videoId',p_video,'status',p_decision);
end; $$;
revoke all on function public.admin_review_profile_video(uuid,text,text) from public,anon;
grant execute on function public.admin_review_profile_video(uuid,text,text) to authenticated,service_role;
