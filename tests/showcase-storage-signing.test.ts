import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const read=(path:string)=>readFileSync(join(process.cwd(),path),'utf8');

test('showcase SQL sign helpers return raw paths (no storage.create_signed_url dependency)',()=>{
  const v1=read('supabase/migrations/20261201120000_showcase_directory_v1.sql');
  const phase2=read('supabase/migrations/20261202120000_showcase_phase2_v1.sql');
  // the project storage schema has no SQL create_signed_url; helpers pass paths through
  assert.doesNotMatch(v1,/storage\.create_signed_url\(/);
  assert.match(v1,/select p_path;/);
  assert.match(v1,/select photo\.storage_path/);
  assert.doesNotMatch(phase2,/storage\.create_signed_url\(/);
  assert.match(phase2,/select photo\.storage_path/);
});

test('anon storage policies limit reads to approved/eligible media of public directory-approved profiles',()=>{
  const phase2=read('supabase/migrations/20261202120000_showcase_phase2_v1.sql');
  assert.match(phase2,/profile_photos_anon_select_approved/);
  assert.match(phase2,/profile_videos_anon_select_approved/);
  assert.match(phase2,/ph\.recommendation_status='eligible'/);
  assert.match(phase2,/p\.public_visibility='public'/);
  assert.match(phase2,/p\.directory_status='approved'/);
  assert.match(phase2,/for select to anon/);
});

test('directory signs moderated rows with the server client after checking the age declaration',()=>{
  const server=read('src/lib/showcase/server.ts');
  assert.match(server,/createSignedUrls\(unique, 600\)/);
  assert.match(server,/export async function signMediaPaths/);
  assert.match(server,/'profile-photos'/);
  assert.match(server,/'profile-videos'/);
  const route=read('src/app/api/profiles/public/route.ts');
  assert.match(route,/hasAgeDeclaration/);
  assert.match(route,/getPublicDirectoryRows/);
  assert.match(server,/if \(!\(await hasAgeDeclaration\(\)\)\) return null;\s+return createServiceClient\(\);/);
  assert.match(server,/if \(row\.visible !== true\) return null;/);
  const favorites=read('src/app/favoritos/page.tsx');
  assert.match(favorites,/signMediaPaths/);
});

test('latest directory migration revokes both RPC overloads and anonymous profile media policies',()=>{
  const migration=read('supabase/migrations/20261208142200_age_gate_directory_data_access.sql');
  const revocations=migration.split('grant execute on function')[0];
  assert.equal(revocations.match(/public\.get_public_profiles_page\(/g)?.length,2);
  assert.match(revocations,/public\.get_public_profile_showcase\(text\)/);
  assert.match(revocations,/from public, anon, authenticated/);
  assert.match(migration,/to service_role/);
  assert.match(migration,/drop policy if exists profile_photos_anon_select_approved/);
  assert.match(migration,/drop policy if exists profile_videos_anon_select_approved/);
});

test('email registration is gated by the database feature flag in all backend routes',()=>{
  const register=read('src/app/api/auth/register/route.ts');
  const verify=read('src/app/api/auth/register/verify/route.ts');
  const bind=read('src/app/api/auth/bind/email/route.ts');
  const readiness=read('src/lib/auth/provider-readiness.ts');
  for (const [name,src] of [['register',register],['verify',verify],['bind',bind]] as const){
    assert.match(src,/public_feature_enabled/,name);
    assert.match(src,/EMAIL_REGISTRATION_ENABLED/,name);
  }
  assert.match(register,/email_registration_disabled/);
  assert.match(readiness,/emailRegistration:emailRegistrationEnabled/);
});

test('email OTP verification accepts the production GoTrue code length (6-8 digits)',()=>{
  const verify=read('src/app/api/auth/register/verify/route.ts');
  assert.match(verify,/\^\\d\{6,8\}\$/);
  const form=read('src/components/auth/register-form.tsx');
  assert.match(form,/maxLength=\{8\}/);
  assert.match(form,/pattern="\[0-9\]\{6,8\}"/);
  const route=read('src/app/api/auth/register/route.ts');
  assert.doesNotMatch(route,/código de 6 dígitos/);
});
