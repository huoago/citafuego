import test from 'node:test';
import assert from 'node:assert/strict';
import { giftGrowthLink, GIFT_GROWTH, type GrowthTool } from '../src/lib/gifts/growth.ts';
import { quoteGiftCart } from '../src/lib/gifts/cart.ts';
import { GIFT_PRODUCTS } from '../src/lib/gifts/catalog.ts';

test('attribution links expose only public tool routes and known labels', () => {
  assert.equal(Object.keys(GIFT_GROWTH).length,6);
  for (const tool of Object.keys(GIFT_GROWTH) as GrowthTool[]) {
    for (const channel of GIFT_GROWTH[tool].channels) {
      const url = new URL(giftGrowthLink(tool, channel));
      assert.equal(url.origin,'https://citafuego.com');
      assert.equal(url.pathname,GIFT_GROWTH[tool].path);
      assert.equal(url.searchParams.get('utm_content'),tool);
      assert.equal(url.searchParams.get('utm_campaign'),'gifts_free_tools');
    }
  }
});

test('combined PEN quote uses trusted amounts and rejects unknown or repeated items', () => {
  const codes = GIFT_PRODUCTS.map(({sku})=>sku);
  assert.equal(quoteGiftCart(codes.slice(0,2))?.amountMinor,150);
  assert.equal(quoteGiftCart(codes.slice(0,3))?.amountMinor,250);
  assert.equal(quoteGiftCart([codes[1],codes[3]])?.amountMinor,799);
  assert.equal(quoteGiftCart(codes)?.amountMinor,949);
  assert.equal(quoteGiftCart(codes)?.payable,false);
  assert.equal(quoteGiftCart([codes[0],codes[0]]),null);
  assert.equal(quoteGiftCart(['invalid']),null);
});
