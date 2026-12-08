-- Deploy the age-gated server directory client before applying this migration.
revoke execute on function
  public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer),
  public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean),
  public.get_public_profile_showcase(text),
  public.profile_handle_for(uuid),
  public.resolve_profile_handle(text),
  public.public_profile_photo_url(uuid),
  public.can_anon_view_approved_media(text,text)
from public, anon, authenticated;

grant execute on function
  public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer),
  public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean),
  public.get_public_profile_showcase(text),
  public.profile_handle_for(uuid),
  public.resolve_profile_handle(text),
  public.public_profile_photo_url(uuid),
  public.can_anon_view_approved_media(text,text)
to service_role;

drop policy if exists profile_photos_anon_select_approved on storage.objects;
drop policy if exists profile_videos_anon_select_approved on storage.objects;
