import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync,readFileSync } from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');

test('WhatsApp schema remains private by default and the external channel is closed',()=>{
  const s=read('supabase/migrations/076_whatsapp_profile_contact.sql');
  assert.match(s,/whatsapp_public boolean not null default false/);
  assert.match(s,/whatsapp_e164/);
  assert.match(s,/when coalesce\(up\.whatsapp_public,false\).*up\.whatsapp_e164/is);
  assert.match(s,/left join public\.user_private up/);
});

test('WhatsApp API is closed: external transactional contact channels are disabled',()=>{
  const s=read('src/app/api/profile/whatsapp/route.ts');
  assert.match(s,/contact_channel_closed/);
  assert.match(s,/status:410/);
});

test('profile settings no longer expose WhatsApp controls',()=>{
  assert.equal(existsSync('src/app/(app)/perfil/whatsapp/page.tsx'),true);
  const s=read('src/app/(app)/perfil/whatsapp/page.tsx');
  assert.match(s,/redirect\('\/perfil'\)/);
  const profile=read('src/app/(app)/perfil/page.tsx');
  assert.doesNotMatch(profile,/\/perfil\/whatsapp/);
});

test('public profile never emits WhatsApp or chat contact actions',()=>{
  const page=read('src/app/perfil/[handle]/page.tsx');
  assert.doesNotMatch(page,/wa\.me\/|whatsappHref|formatWhatsapp/);
  assert.doesNotMatch(page,/Abrir Chat CitaFuego/);
  assert.match(page,/canales de contacto externos no se publican/);
  assert.match(page,/Nunca envíes dinero ni compartas claves/);
});

test('whatsapp contact stylesheet is no longer loaded on app routes',()=>{
  const app=read('src/app/(app)/layout.tsx');
  assert.doesNotMatch(app,/whatsapp-contact\.css/);
});
