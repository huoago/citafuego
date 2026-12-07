import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');

test('Google login is a real Supabase OAuth redirect with a safe next and no extra scopes', () => {
  const route = read('src/app/auth/google/route.ts');
  assert.match(route, /provider:'google'/);
  assert.match(route, /signInWithOAuth/);
  assert.match(route, /getAuthProviderReadiness/);
  assert.match(route, /oauthDestination/);
  assert.doesNotMatch(route, /drive|gmail|contacts|calendar|spreadsheets/i);
  assert.match(route, /auth\/callback/);
  assert.match(route, /callback\.searchParams\.set\('next',next\)/);
});

test('Google button is readiness-gated and placed on key public surfaces', () => {
  const button = read('src/components/auth/google-continue-link.tsx');
  assert.match(button, /\/api\/auth\/readiness/);
  assert.match(button, /Continuar con Google/);
  assert.match(button, /if \(!ready\) return null/);
  for (const surface of [
    'src/app/page.tsx',
    'src/app/invite/page.tsx',
    'src/app/lima/page.tsx',
    'src/app/lima/[distrito]/page.tsx',
    'src/app/boost/page.tsx',
  ]) {
    assert.match(read(surface), /GoogleContinueLink/, surface);
  }
  assert.match(read('src/components/auth/auth-method-switcher.tsx'), /readiness\.google/);
  assert.match(read('src/app/(auth)/registro/page.tsx'), /AuthMethodSwitcher/);
  assert.match(read('src/app/(auth)/iniciar-sesion/page.tsx'), /AuthMethodSwitcher/);
});

test('Google login cannot bypass the adult/legal completion gate', () => {
  assert.match(read('src/app/auth/callback/route.ts'), /from '\.\.\/confirm\/route'/);
  const callback = read('src/app/auth/confirm/route.ts');
  assert.match(callback, /user_private/);
  assert.match(callback, /registro\/completar/);
  assert.match(callback, /profile\?\.status==='active'/);
  assert.match(callback, /onboarding/);
});

test('country, Lima and Callao public pages have unique metadata and internal links', () => {
  const peru = read('src/app/peru/page.tsx');
  const callao = read('src/app/callao/page.tsx');
  assert.match(peru, /Descubre perfiles personales en Perú/);
  assert.match(peru, /path: '\/peru'/);
  assert.match(peru, /LIMA_DISTRICTS/);
  assert.match(peru, /No publicamos una cifra de usuarios activos/);
  assert.match(callao, /Perfiles personales en Callao/);
  assert.match(callao, /La Punta/);
  assert.match(callao, /path: '\/callao'/);
  const next = read('next.config.ts');
  assert.match(next, /source:'\/citas\/lima',destination:'\/lima'/);
  assert.match(next, /source:'\/citas\/lima\/:distrito',destination:'\/lima\/:distrito'/);
});

test('SEO registry and robots keep private commerce pages out and public pages in', () => {
  const seo = read('src/lib/seo.ts');
  for (const path of ['/boost', '/invite', '/peru', '/callao']) assert.match(seo, new RegExp(`'${path}'`));
  assert.match(seo, /'\/me'/);
  assert.match(seo, /'\/invitar'/);
  const robots = read('src/app/robots.ts');
  assert.match(robots, /'\/me\/'/);
  assert.match(robots, /'\/invitar\/'/);
  assert.match(read('next.config.ts'), /'\/me\/:path\*'/);
});

test('GA4 is consent-gated, disabled without a measurement id and never sends private fields', () => {
  const analytics = read('src/components/analytics/google-analytics.tsx');
  const client = read('src/lib/analytics/client.ts');
  assert.match(analytics, /NEXT_PUBLIC_GA_MEASUREMENT_ID/);
  assert.match(analytics, /analyticsConsent\(\) === 'granted'/);
  assert.match(analytics, /Aceptar medición/);
  assert.match(analytics, /Rechazar/);
  assert.match(analytics, /anonymize_ip/);
  assert.match(client, /cf_analytics_consent/);
  assert.match(client, /Never sends names, emails, phones, chat text, precise locations/);
  assert.doesNotMatch(client, /email:|phone:|latitude:|longitude:|message:/);
  assert.match(read('src/app/layout.tsx'), /AnalyticsConsentBanner/);
});

test('Search Console and GA4 admin status does not fabricate rankings or traffic', () => {
  const page = read('src/app/admin/search/page.tsx');
  assert.match(page, /GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL/);
  assert.match(page, /NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION/);
  assert.match(page, /NEXT_PUBLIC_GA_MEASUREMENT_ID/);
  assert.match(page, /No hay credenciales de Search Console ni GA4/);
  assert.match(page, /no puede mostrar impresiones, clics, CTR, posición media/);
  assert.doesNotMatch(page, /posición media:\s*\d|clics:\s*\d|impresiones:\s*\d/i);
});

test('Google Pay remains closed without merchant qualification and no fake button ships', () => {
  const boost = read('src/app/boost/page.tsx');
  assert.doesNotMatch(boost, /Google Pay|googlepay/i);
  assert.match(boost, /Yape/);
  assert.doesNotMatch(boost, /PayPal/);
  assert.match(read('.env.example'), /PAYPAL_LIVE_APPROVED=false/);
});
