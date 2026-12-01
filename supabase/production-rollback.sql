-- CitaFuego showcase/commercial rollback (only the objects added by the three
-- showcase/commercial migrations). Run ONLY if you need to remove the new
-- business layer. It never touches pre-existing dating/user tables.
-- Re-running the apply bundle afterwards restores everything (additive).

drop trigger if exists trg_profile_needs_review on public.profiles;
drop trigger if exists trg_photos_needs_review on public.profile_photos;
drop trigger if exists trg_interests_needs_review on public.profile_interests;
drop trigger if exists trg_videos_needs_review on public.profile_videos;
drop function if exists public.trg_profile_needs_review() cascade;
drop function if exists public.trg_media_needs_review() cascade;
drop function if exists public.mark_profile_pending(uuid) cascade;

drop function if exists public.admin_set_directory_status(uuid,text,text) cascade;
drop function if exists public.admin_get_directory_queue(text) cascade;
drop function if exists public.admin_list_pending_videos() cascade;
drop function if exists public.get_module_toggle(text) cascade;
drop function if exists public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean) cascade;
drop function if exists public.get_public_profile_showcase(text) cascade;
drop function if exists public.get_my_profile_favorites() cascade;
drop function if exists public.public_profile_counts_by_city() cascade;
drop function if exists public.public_profile_photo_url(uuid) cascade;
drop function if exists public.is_profile_publicly_visible(uuid) cascade;
drop function if exists public.resolve_profile_handle(text) cascade;
drop function if exists public.profile_handle_for(uuid) cascade;
drop function if exists public.sign_profile_photo(text) cascade;
drop function if exists public.sign_profile_video(text) cascade;
drop function if exists public.toggle_profile_favorite(uuid) cascade;
drop function if exists public.admin_list_moderation_queue(text) cascade;
drop function if exists public.admin_review_moderation_item(uuid,text,text) cascade;

drop table if exists public.profile_favorites cascade;
drop table if exists public.profile_videos cascade;
drop table if exists public.moderation_queue cascade;

alter table public.profiles drop column if exists public_visibility;
alter table public.profiles drop column if exists public_index_enabled;
alter table public.profiles drop column if exists show_age;
alter table public.profiles drop column if exists show_city;
alter table public.profiles drop column if exists show_district;
alter table public.profiles drop column if exists directory_status;
alter table public.profiles drop column if exists directory_reviewed_at;
alter table public.profiles drop column if exists directory_version;

do  begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists profile_videos_owner_insert on storage.objects;
    drop policy if exists profile_videos_owner_select on storage.objects;
  end if;
  if to_regclass('storage.buckets') is not null then
    delete from storage.buckets where id='profile-videos';
  end if;
end ;