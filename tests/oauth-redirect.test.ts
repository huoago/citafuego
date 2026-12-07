import assert from 'node:assert/strict';
import test from 'node:test';
import { oauthDestination, oauthErrorDestination } from '../src/lib/auth/oauth-redirect.ts';

test('OAuth keeps internal return destinations and separates login from registration', () => {
  assert.equal(oauthDestination('/shop/orders?view=paid#orders', 'login'), '/shop/orders?view=paid#orders');
  assert.equal(oauthDestination('/admin', 'login'), '/admin');
  assert.equal(oauthDestination(null, 'login'), '/descubrir');
  assert.equal(oauthDestination(null, 'register'), '/onboarding');
});

test('OAuth rejects external destinations and repeated OAuth callbacks', () => {
  for (const candidate of ['https://example.net', '//example.net', '/\\example.net', '/auth/callback', '/.//example.net']) {
    assert.equal(oauthDestination(candidate, 'register'), '/onboarding', candidate);
  }
  assert.equal(oauthErrorDestination('register', 'google_session_failed', '/onboarding'),
    '/registro?error=google_session_failed&next=%2Fonboarding');
});
