import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GIFT_PRODUCTS, giftCheckoutEnabled } from '../src/lib/gifts/catalog.ts';
import { estimateAiPrice } from '../src/lib/gifts/ai-pricing.ts';
import { wrapArtworkText } from '../src/lib/gifts/artwork.ts';
import { PRODUCT_VERSION } from '../src/lib/product-version.ts';
import { SHOP_PRODUCTS } from '../src/lib/shop/catalog.ts';

test('the PEN gift catalog exposes checkout only for products with delivery', () => {
  assert.equal(PRODUCT_VERSION, '0.0.0.4.2');
  assert.deepEqual(GIFT_PRODUCTS.map((product) => product.amountMinor), [500, 500, 500, 699]);
  assert.equal(GIFT_PRODUCTS.reduce((total, product) => total + product.amountMinor, 0), 2199);
  const sql = readFileSync('supabase/migrations/20261203193000_gift_release_safety.sql', 'utf8');
  for (const { sku, amountMinor } of GIFT_PRODUCTS) {
    assert.match(sql, new RegExp(`[(]'${sku}', [0-9]+[)]`));
    assert.equal(SHOP_PRODUCTS.find((product) => product.sku === sku)?.priceMinor, amountMinor);
    assert.equal(giftCheckoutEnabled(sku), ['GIFT_THEME_PREMIUM', 'GIFT_CALENDAR_GOLD', 'GIFT_MEMORY_BOOK_HD'].includes(sku));
  }
  assert.equal(giftCheckoutEnabled('__proto__'), false);
  assert.ok(SHOP_PRODUCTS.every(({ priceMinor }) => priceMinor === 0 || priceMinor >= 500));
  assert.match(sql, /set price_minor_pen = prices.minor, active = false/);
  const open = readFileSync('supabase/migrations/20261203195000_gift_open_skus.sql', 'utf8');
  assert.match(open, /set\s+active = true/);
});

test('AI estimate uses integer cents and a sales margin, and fails closed on missing or invalid rates', () => {
  const cost = { modelMinor: 200, operatingMinor: 35, reserveMinor: 20, fixedFeeMinor: 15, paymentFeeBps: 550, marginBps: 3000 };
  assert.deepEqual(estimateAiPrice(cost), { amountMinor: 419, currency: 'PEN' });
  assert.equal(estimateAiPrice({ ...cost, marginBps: 9500 }), null);
  assert.equal(estimateAiPrice({ ...cost, paymentFeeBps: NaN }), null);
  assert.equal(estimateAiPrice({ ...cost, modelMinor: 0 }), null);
  assert.equal(estimateAiPrice({ ...cost, modelMinor: 2.4 }), null);
});

test('lettering wraps Chinese, Spanish, emoji and long unbroken text without truncation', () => {
  const mock = { measureText: (value: string) => ({ width: Array.from(value).length }) } as CanvasRenderingContext2D;
  assert.deepEqual(wrapArtworkText(mock, 'Niñez feliz\n圣诞快乐名单\n👩‍🎨12345', 4), ['Niñe', 'z', 'feli', 'z', '圣诞快乐', '名单', '👩‍🎨1', '2345']);
});
