import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const read=(path:string)=>readFileSync(join(process.cwd(),path),'utf8');

test('public navigation highlights the catalog, astrology, fitness and tools with directory and support available in the menu',()=>{
  const nav=read('src/components/global-site-nav.tsx');
  const accountActions=read('src/components/global-account-actions.tsx');
  const home=read('src/app/page.tsx');
  const controls=read('src/components/public/HomeDirectoryEnhancements.tsx');
  for (const path of ['/shop', '/astro', '/fitness', '/tools']) assert.ok(nav.includes(path));
  assert.ok(!nav.includes("href:'/gifts'"));
  assert.match(read('src/app/shop/page.tsx'), /id="regalos"/);
  assert.match(accountActions,/Explorar/);
  assert.match(accountActions,/Seguridad/);
  assert.match(accountActions,/Ayuda/);
  assert.match(nav,/GlobalAccountActions/);
  assert.match(accountActions,/\+ Crear perfil/);
  assert.match(accountActions,/Mi perfil/);
  assert.match(nav,/href="\/"/);
  assert.match(home,/HomeDirectoryEnhancements/);
  assert.doesNotMatch(home,/HomeDirectoryControls/);
  assert.match(home,/href="#recorrido"/);
  assert.match(home,/Explorar/);
  assert.match(home,/Seguridad/);
  assert.match(controls,/href="\/explorar"/);
  assert.doesNotMatch(controls,/data-preview-query/);
});

test('V11 registration explains only currently usable paths without provider jargon',()=>{
  const register=read('src/app/(auth)/registro/page.tsx');
  const complete=read('src/app/(auth)/registro/completar/page.tsx');
  const switcher=read('src/components/auth/auth-method-switcher.tsx');
  assert.match(register,/registrationIntro\(readiness\)/);
  assert.match(register,/enlace de confirmación/);
  assert.doesNotMatch(register,/Supabase/);
  assert.match(switcher,/Registro con teléfono · paso 1 de 2/);
  assert.match(complete,/Paso 2 de 2/);
});

test('V6 segmented auth follows keyboard tab interaction conventions',()=>{
  const switcher=read('src/components/auth/auth-method-switcher.tsx');
  for(const key of ['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'])assert.match(switcher,new RegExp(key));
  assert.match(switcher,/aria-orientation="horizontal"/);
  assert.match(switcher,/tabIndex=\{activeMethod===item\?0:-1\}/);
});

test('V6 chat list uses human recency and distinguishes a fresh Match',()=>{
  const chat=read('src/app/(app)/chats/page.tsx');
  assert.match(chat,/friendlyTime/);
  assert.match(chat,/Ahora/);
  assert.match(chat,/Ayer/);
  assert.match(chat,/Nuevo Match/);
  assert.match(chat,/dateTime=\{row\.last_message_at\}/);
  assert.doesNotMatch(chat,/toLocaleDateString\('es-PE',\{day:'2-digit',month:'2-digit'\}\)/);
});
