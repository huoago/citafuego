import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const read=(path:string)=>readFileSync(path,'utf8');
const phase2=read('supabase/migrations/20261202120000_showcase_phase2_v1.sql');

test('phase 2 closes legacy dating modules and keeps the showcase directory on',()=>{
  assert.match(phase2,/\(\s*'SWIPE_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'AI_MATCH_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'CHAT_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'VIDEO_CALLS_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'SHOWCASE_DIRECTORY_ENABLED',true\s*\)/);
  assert.match(phase2,/\(\s*'VIDEO_UPLOAD_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'PAID_BOOST_ENABLED',false\s*\)/);
  assert.match(phase2,/\(\s*'REFERRAL_BOOST_ENABLED',false\s*\)/);
});

test('V1.1+ modules are server-gated and surfaced in the admin flags page',()=>{
  const videos=read('src/app/api/profile/videos/route.ts');
  assert.match(videos,/requireModuleEnabled\('VIDEO_UPLOAD_ENABLED'\)/);
  const create=read('src/app/api/payments/paypal/create-order/route.ts');
  assert.match(create,/requireModuleEnabled\('PAID_BOOST_ENABLED'\)/);
  const capture=read('src/app/api/payments/paypal/capture-order/route.ts');
  assert.match(capture,/requireModuleEnabled\('PAID_BOOST_ENABLED'\)/);
  const admin=read('src/app/admin/features/page.tsx');
  assert.match(admin,/Módulos y feature flags/);
  assert.match(admin,/PAID_BOOST_ENABLED/);
  assert.match(admin,/Google Pay/);
});

test('module gates are deny-by-default on the server',()=>{
  const lib=read('src/lib/features/modules.ts');
  assert.match(lib,/SWIPE_ENABLED: false/);
  assert.match(lib,/CHAT_ENABLED: false/);
  assert.match(lib,/SHOWCASE_DIRECTORY_ENABLED: true/);
  assert.match(lib,/requireModuleEnabled/);
});

test('legacy APIs enforce server-side gates',()=>{
  for(const file of ['src/app/api/interactions/route.ts','src/app/api/chat-read/route.ts','src/app/api/messages/route.ts','src/app/api/random/match/route.ts','src/app/api/rewind/route.ts','src/app/api/discovery/route.ts','src/app/api/recommendations/feedback/route.ts']){
    assert.match(read(file),/requireModuleEnabled/,`${file} missing module gate`);
  }
});

test('legacy app pages redirect when their module is off',()=>{
  assert.match(read('src/app/(app)/descubrir/page.tsx'),/isModuleEnabled\('SWIPE_ENABLED'\)\)\)redirect\('\/explorar'\)/);
  assert.match(read('src/app/(app)/matches/page.tsx'),/isModuleEnabled\('AI_MATCH_ENABLED'\)\)\)redirect\('\/explorar'\)/);
  assert.match(read('src/app/(app)/chats/page.tsx'),/isModuleEnabled\('CHAT_ENABLED'\)\)\)redirect\('\/explorar'\)/);
});

test('external transactional contact channels are closed',()=>{
  const api=read('src/app/api/profile/whatsapp/route.ts');
  assert.match(api,/contact_channel_closed/);
  assert.match(api,/status:410/);
  const profile=read('src/app/perfil/[handle]/page.tsx');
  assert.doesNotMatch(profile,/Abrir Chat CitaFuego|wa\.me\/|whatsappHref/);
});

test('directory publication requires admin review',()=>{
  assert.match(phase2,/directory_status text not null default 'pending'/);
  assert.match(phase2,/admin_set_directory_status/);
  assert.match(phase2,/directory_status='approved'/);
  assert.match(phase2,/trg_profile_needs_review/);
});

test('new profile privacy defaults are closed',()=>{
  assert.match(phase2,/alter column show_age set default false/);
  assert.match(phase2,/alter column show_city set default false/);
  assert.match(phase2,/alter column show_district set default false/);
});

test('directory age bounds only match a published age',()=>{
  const migration=read('supabase/migrations/20261208150500_directory_age_filter_privacy.sql');
  assert.match(migration,/\(p_age_min is null and p_age_max is null\)\s+or \(\s+p\.show_age is true\s+and \(p_age_min is null[^\n]+\n\s+and \(p_age_max is null/);
  assert.match(migration,/case when p\.show_age then [^\n]+ else null end as age/);
  assert.doesNotMatch(migration,/grant execute/i);
});

test('hidden regions cannot leak through city statistics',()=>{
  assert.match(phase2,/and p\.show_city/);
  assert.match(phase2,/case when p\.show_district then p\.district else '' end/);
});

test('homepage uses the showcase brand and keeps the preview honest',()=>{
  const home=read('src/components/public/HomeDirectoryEnhancements.tsx');
  assert.match(home,/homeDirectoryCopy/);
  const copy=read('src/lib/home-feature-copy.ts');
  assert.match(copy,/Descubre personas, historias y estilos de vida/);
  assert.match(copy,/Encuentra perfiles públicos/);
  assert.doesNotMatch(home,/ejemplos ilustrativos/);
  const page=read('src/app/page.tsx');
  assert.match(page,/Tu página personal, visible cuando tú lo decides/);
});

test('directory database errors surface as service errors, never as zero users',()=>{
  const route=read('src/app/api/profiles/public/route.ts');
  assert.match(route,/directory_unavailable/);
  assert.match(route,/status: 503/);
  const page=read('src/app/explorar/page.tsx');
  assert.match(page,/getDirectoryAvailability/);
  assert.match(page,/no está disponible en producción/);
});

test('directory supports grid/list toggle, fullscreen photos, share and videos',()=>{
  const client=read('src/components/showcase/directory-grid-client.tsx');
  assert.match(client,/Cuadrícula/);
  assert.match(client,/Lista/);
  assert.match(client,/directoryLightbox/);
  const share=read('src/components/showcase/share-profile-button.tsx');
  assert.match(share,/navigator\.share/);
  const profile=read('src/app/perfil/[handle]/page.tsx');
  assert.match(profile,/ShareProfileButton/);
  assert.match(profile,/video src=\{video\.url\} controls/);
});

test('legacy dating entries are gone from the public directory page',()=>{
  const page=read('src/app/explorar/page.tsx');
  assert.doesNotMatch(page,/descubrir/i);
});

test('life videos have a private bucket, owner policies and review flow',()=>{
  const v1=read('supabase/migrations/20261201120000_showcase_directory_v1.sql');
  assert.match(v1,/insert into storage\.buckets\(id,name,public,file_size_limit,allowed_mime_types\)/);
  assert.match(v1,/profile_videos_owner_insert/);
  assert.match(v1,/profile_videos_owner_select/);
  const api=read('src/app/api/profile/videos/route.ts');
  assert.match(api,/status: 'pending'/);
  assert.match(api,/db_unavailable/);
  const uploader=read('src/components/showcase/profile-video-uploader.tsx');
  assert.match(uploader,/Quedará en revisión/);
  const phase2=read('supabase/migrations/20261202120000_showcase_phase2_v1.sql');
  assert.match(phase2,/admin_list_pending_videos/);
});

test('signed-in profile visibility also protects identity and approved photos',()=>{
  const sql=read('supabase/migrations/20261208154000_enforce_hidden_social_profile.sql');
  assert.match(sql,/p\.public_visibility in \('public', 'authenticated'\)/);
  assert.match(sql,/if not public\.can_view_social_profile\(p_user,u\) then return/);
  assert.match(sql,/case when p\.id = u or p\.show_city then p\.city else null end/);
  assert.match(sql,/case when p\.id = u or p\.show_district then p\.district else null end/);
  assert.match(sql,/'whatsapp',null::text/);
  assert.match(sql,/photo\.status = 'approved'\s+and public\.can_view_social_profile\(photo\.user_id, \(select auth\.uid\(\)\)\)/);
  assert.match(sql,/alter policy profile_photo_owner_select/);
});
