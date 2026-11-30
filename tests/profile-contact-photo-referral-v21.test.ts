import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync,readFileSync } from 'node:fs';

const read=(path:string)=>readFileSync(path,'utf8');
const migration='supabase/migrations/20260903060000_profile_contact_photo_referral_fixes.sql';
const commercialMigration='supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql';

test('WhatsApp owner can persist only the new contact fields behind existing RLS',()=>{
  const sql=read(migration);
  assert.match(sql,/grant update \(whatsapp_e164, whatsapp_public\) on public\.user_private to authenticated/);
  const api=read('src/app/api/profile/whatsapp/route.ts');
  assert.match(api,/\.select\('whatsapp_e164,whatsapp_public'\)/);
  assert.match(api,/saved:true/);
});

test('profile photos have an authenticated owner-scoped delete path and visible control',()=>{
  const sql=read(migration);
  assert.match(sql,/remove_own_profile_photo/);
  assert.match(sql,/where id=p_photo and user_id=v_user/);
  assert.match(sql,/status='removed'/);
  const api=read('src/app/api/profile/photos/route.ts');
  assert.match(api,/export async function DELETE/);
  assert.match(api,/remove_own_profile_photo/);
  assert.match(api,/storage\.from\('profile-photos'\)\.remove/);
  assert.match(read('src/components/profile/photo-manager.tsx'),/>Eliminar</);
});

test('community guidelines exposes a safe back control',()=>{
  assert.equal(existsSync('src/components/navigation/back-button.tsx'),true);
  const page=read('src/app/community-guidelines/page.tsx');
  assert.match(page,/BackButton/);
  assert.match(page,/label="Volver"/);
});

test('social profile is media-first and makes explicitly shared contact prominent',()=>{
  const page=read('src/app/(app)/perfil/[userId]/page.tsx');
  assert.match(page,/DirectoryProfileGallery/);
  assert.match(page,/pkProfileHero/);
  assert.match(page,/pkContact/);
  assert.match(page,/bundle\.whatsapp\?/);
  assert.match(page,/Número publicado voluntariamente por esta persona/);
  assert.match(page,/no comparte WhatsApp públicamente/);
  assert.doesNotMatch(page,/auth\.users|phone_e164|email/i);
});

test('one confirmed referral enters a 24-hour review and earns a 72-hour queued reward',()=>{
  const sql=read(commercialMigration);
  assert.match(sql,/referral_duration_hours','72'/);
  assert.match(sql,/referral_hold_hours','24'/);
  assert.match(sql,/referral_monthly_cap','5'/);
  assert.match(sql,/status text not null default 'pending'/);
  assert.match(sql,/make_interval\(hours=>v_hold,days=>v_max_days\)/);
  assert.match(sql,/grant_boost_entitlement\(r\.inviter_user_id,'referral'/);
  assert.match(sql,/status='paused'/);
  assert.match(read('src/proxy.ts'),/cf_ref/);
  assert.match(read('src/app/api/onboarding/activate/route.ts'),/claim_referral_code/);
  assert.equal(existsSync('src/app/(app)/invitar/page.tsx'),true);
  assert.equal(existsSync('src/app/invite/page.tsx'),true);
});

test('personal profile shows the account unique referral dashboard and link directly',()=>{
  const page=read('src/app/(app)/perfil/page.tsx');
  assert.match(page,/get_my_referral_dashboard/);
  assert.match(page,/ReferralShare/);
  assert.match(page,/referralData\?\.link/);
  assert.match(page,/3 días de impulso/);
  assert.match(page,/invitaciones válidas/);
  assert.match(page,/referralData\?\.monthlyCap/);
});

test('referral reward wording requires a valid registration and real platform use',()=>{
  const invite=read('src/app/(app)/invitar/page.tsx');
  assert.match(invite,/registro válido/);
  assert.match(invite,/crea una cuenta nueva de adulto/);
  assert.match(invite,/Esperamos 24 horas de observación/);
  assert.match(invite,/auto-invitaciones/);
  assert.match(invite,/límite mensual/i);
});
