import test from 'node:test';
import assert from 'node:assert/strict';
import { generateStudioArtwork } from '../src/lib/shop/studio-art.ts';
import { DESIGN_EDITIONS } from '../src/lib/shop/studio-products.ts';

test('identical dedications still produce different artwork, with no order number in the SVG', () => {
  const brief = { recipient: 'Alicia', message: '¡Feliz cumpleaños!', style: 'calido' as const };
  const hashes = new Set<string>();
  for (const product of DESIGN_EDITIONS) {
    for (let i = 0; i < 80; i++) {
      const { artwork, sha256 } = generateStudioArtwork(product.sku, brief);
      assert.match(artwork, /Alicia/);
      assert.match(artwork, /¡Feliz cumpleaños!/);
      assert.equal(hashes.has(sha256), false);
      hashes.add(sha256);
    }
  }
  assert.equal(hashes.size, 240);
});

test('a customer message remains text inside the final SVG', () => {
  const { artwork } = generateStudioArtwork('STUDIO_CARD', {
    recipient: '</text><script>', message: 'Marta & José', style: 'botanico',
  }, Buffer.alloc(48, 11));
  assert.doesNotMatch(artwork, /<script>/);
  assert.match(artwork, /&lt;\/text&gt;&lt;script&gt;/);
  assert.match(artwork, /Marta &amp; José/);
});
