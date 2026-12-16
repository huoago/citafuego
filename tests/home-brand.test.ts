import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const page=readFileSync(join(root,'src/app/page.tsx'),'utf8');
const enhancements=readFileSync(join(root,'src/components/public/HomeDirectoryEnhancements.tsx'),'utf8');
const homeCopy=readFileSync(join(root,'src/lib/home-feature-copy.ts'),'utf8');
const css=readFileSync(join(root,'src/app/home.module.css'),'utf8');
const features=readFileSync(join(root,'src/lib/public-features.ts'),'utf8');
const nav=readFileSync(join(root,'src/components/public/PublicFeatureNav.tsx'),'utf8');
const accountActions=readFileSync(join(root,'src/components/global-account-actions.tsx'),'utf8');

const routes=['explorar','perfiles-destacados','boost','invite','verificacion','stories-info','blog-info','seguridad-privacidad'];

test('homepage prioritizes digital gifts and removes discovery and studio tours',()=>{
  assert.match(page,/data-compact-home/);
  assert.doesNotMatch(page,/HomeDirectoryEnhancements/);
  assert.match(page,/href="\/gifts\/crear"/);
  assert.doesNotMatch(page,/HomeStudioTour/);
  assert.doesNotMatch(page,/PublicDirectoryPreview|StudioCallToAction|StudioStories|FlameCustomizer/);
  assert.doesNotMatch(page,/data-preview-profile|previewProfiles/);
  assert.doesNotMatch(page,/HomeDirectoryControls|publicFeatures\.map/);
  assert.equal(existsSync(join(root,'src/components/public/HomeDirectoryControls.tsx')),false,'legacy hydrated home directory must be removed');
  for(const oldSection of ['chatSection','randomSection','socialSection','albumSection','algorithmSection','premiumSection','privacyBanner','v15HomeHero']) assert.doesNotMatch(page,new RegExp(oldSection));
  assert.match(css,/\.shortcuts\s*\{[^}]*display: grid/);
});

test('homepage directory interactions stay small and server rendered',()=>{
  assert.doesNotMatch(enhancements,/['"]use client['"]/);
  assert.match(enhancements,/href="\/explorar"/);
  assert.doesNotMatch(enhancements,/data-preview-query|navigator\.geolocation|data-reset-preview/);
});

test('top navigation exposes primary decisions while all public feature routes remain available',()=>{
  assert.doesNotMatch(nav,/publicFeatures\.map/);
  assert.match(nav,/Explorar/);
  assert.match(nav,/Seguridad/);
  assert.match(nav,/Comunidad/);
  assert.match(accountActions,/\/iniciar-sesion/);
  assert.match(accountActions,/\/registro/);
  for(const route of routes) {
    assert.match(features,new RegExp(`slug: '/${route}'`));
    assert.equal(existsSync(join(root,`src/app/${route}/page.tsx`)),true,`missing /${route}`);
  }
  assert.doesNotMatch(features,/slug: '\/premium-info'/);
});

test('homepage preserves privacy resources and legacy feature contracts',()=>{
  assert.doesNotMatch(page,/ejemplo ilustrativo/);
  assert.doesNotMatch(`${page}\n${enhancements}`,/Demo · datos de ejemplo/);
  assert.match(homeCopy,/Perfiles personales · 18\+/);
  assert.match(page,/home.legal.map/);
  assert.ok(readFileSync(join(root,'src/lib/gift-home.ts'),'utf8').includes("'/privacidad'"));
  assert.doesNotMatch(`${page}\n${enhancements}`,/Chat P2P|Random, contenido social/);
  assert.match(features,/168 horas de prioridad/);
  assert.match(features,/72 horas por invitación válida/);
  assert.match(features,/Nunca se publica en tu perfil/);
});

test('directory navigation remains responsive without hiding primary information',()=>{
  assert.match(css,/@media \(max-width: 760px\)/);
  assert.match(css,/@media \(max-width: 380px\)/);
  assert.match(css,/grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  const navCss=readFileSync(join(root,'src/components/public/public-feature.module.css'),'utf8');
  assert.match(navCss,/overflow-x:auto/);
});
