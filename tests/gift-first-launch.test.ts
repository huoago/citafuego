import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LAUNCH_SKUS,isLaunchSku} from '../src/lib/shop/launch-catalog.ts';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('paid rollout is isolated and defaults to free',()=>{
  const flags=read('src/lib/features/free-access.ts');
  assert.match(flags,/export const freeAccess = true/);
  assert.match(flags,/shopFreeAccess = process\.env\.NEXT_PUBLIC_CITAFUEGO_SHOP_SALES !== 'true'/);
});
test('launch whitelist excludes unfinished media, games and social promotions',()=>{
  assert.equal(new Set(LAUNCH_SKUS).size,12);
  for(const sku of ['STUDIO_MUSIC','STUDIO_VIDEO','EVENT_PARTY_GAME_PACK','GIFT_TREASURE_HUNT','BOOST']) assert.equal(isLaunchSku(sku),false);
  for(const path of ['src/lib/shop/sales.ts','src/lib/mercado-pago/checkout-pro.ts','src/lib/paypal/shop.ts']) {
    assert.match(read(path),/isLaunchSku/);
    assert.match(read(path),/shopFreeAccess/);
  }
});
test('paid products require the existing owned order for full downloads',()=>{
  assert.match(read('src/app/shop/[slug]/descarga/page.tsx'),/findPurchasedEdition/);
  assert.match(read('src/app/shop/report/[sku]/route.ts'),/findPurchasedEditionRecord/);
  assert.match(read('src/app/shop/report/[sku]/route.ts'),/shopFreeAccess \|\| !isLaunchSku\(sku\)/);
});
