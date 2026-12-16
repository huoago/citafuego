import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const tokens = read('src/app/design-tokens.css');
const globals = read('src/app/globals.css');
const shell = read('src/app/site-shell.css');
const layout = read('src/app/layout.tsx');

test('design tokens are a bounded single source of truth', () => {
  const names = [...tokens.matchAll(/^\s*(--token-[a-z0-9-]+)\s*:/gm)].map((match) => match[1]);
  assert.ok(names.length >= 24, `expected a real token layer, got ${names.length} tokens`);
  assert.ok(names.length <= 40, `token layer drifted to ${names.length} entries; converge instead of adding`);
  assert.equal(new Set(names).size, names.length, 'duplicate token definitions');
});

test('design tokens load before all downstream stylesheets', () => {
  const imports = [...layout.matchAll(/import '\.\/([^']+\.css)'/g)].map((match) => match[1]);
  assert.equal(imports[0], 'design-tokens.css');
  assert.ok(imports.indexOf('globals.css') > imports.indexOf('design-tokens.css'));
  assert.ok(imports.indexOf('site-shell.css') > imports.indexOf('design-tokens.css'));
});

test('legacy palettes are aliases of the shared tokens', () => {
  const darkAliases = ['--bg', '--surface', '--surface-2', '--line', '--text', '--muted', '--ember', '--ember-2', '--gold', '--good', '--danger', '--radius'];
  for (const name of darkAliases) {
    assert.match(globals, new RegExp(`${name}:\\s*var\\(--token-`), `${name} must reference a shared token`);
    assert.doesNotMatch(globals, new RegExp(`${name}:\\s*#[0-9a-f]{3,8}`, 'i'), `${name} still has a literal value`);
  }
  const shellAliases = ['--cf-control-radius', '--cf-control-border', '--cf-control-bg', '--cf-control-text', '--cf-focus', '--cf-site-nav-height'];
  for (const name of shellAliases) {
    assert.match(shell, new RegExp(`${name}:var\\(--token-`), `${name} must reference a shared token`);
  }
});

test('18+ public feature pages never render two navigation bars', () => {
  assert.match(shell, /body:has\(\.v15InfoShell\) \[data-global-site-nav\],body:has\(\.v15PublicFeatureHero\) \[data-global-site-nav\]\{display:none\}/);
  const featureNav = read('src/components/public/PublicFeatureNav.tsx');
  assert.match(featureNav, /className=\{styles\.header\}/);
  const safety = read('src/app/safety/page.tsx');
  const how = read('src/app/como-funciona/page.tsx');
  assert.match(safety, /v15InfoShell/);
  assert.match(how, /v15HowShell/);
});

test('the four-item primary navigation stays shared by every route', () => {
  const nav = read('src/components/global-site-nav.tsx');
  const hrefs = [...nav.matchAll(/href:'(\/[^']+)',icon:/g)].map((match) => match[1]);
  assert.ok(hrefs.includes('/tools') && hrefs.includes('/astro') && hrefs.includes('/shop') && hrefs.includes('/gifts') && !hrefs.includes('/estudio'));
  assert.ok(!hrefs.includes('/explorar'), '18+ directory must not re-enter the primary navigation');
  assert.match(layout, /<GlobalSiteNav\/>/);
});


test('public shell colors reference shared tokens instead of duplicating their values', () => {
  // These literals exactly matched shared tokens and were migrated. They must
  // not reappear as hard-coded values in the public navigation layer.
  for (const literal of ['#fff', '#e5e8ec', '#181c24', '#f4f5f7', '#e93867']) {
    const exact = new RegExp(`(?<![0-9a-f])${literal}(?![0-9a-f])`, 'i');
    assert.doesNotMatch(shell, exact, `${literal} must resolve through a shared token`);
  }
  assert.match(shell, /\.globalSiteNav\{[^}]*background:var\(--token-light-bg\)/);
  assert.match(shell, /\.globalSiteNav\{[^}]*border-bottom:1px solid var\(--token-light-border\)/);
  assert.match(shell, /\.globalSiteNav\{[^}]*color:var\(--token-light-text\)\}/);
  // The migration is visually inert: each token still resolves to the old value.
  assert.ok(/--token-light-bg:\s*#fff\s*;/.test(tokens));
  assert.ok(/--token-light-border:\s*#e5e8ec\s*;/.test(tokens));
  assert.ok(/--token-light-text:\s*#181c24\s*;/.test(tokens));
  assert.ok(/--token-light-surface:\s*#f4f5f7\s*;/.test(tokens));
  assert.ok(/--token-brand-strong:\s*#e93867\s*;/.test(tokens));
});
