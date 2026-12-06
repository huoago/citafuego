import { test } from 'node:test';
import assert from 'node:assert/strict';
import { merchantAd,merchantPage } from '../src/lib/analytics/merchant-paths.ts';
import { asLimaInput,asLimaTimestamp,readPenInput } from '../src/lib/shop/prices.ts';
import { safeAdUrl } from '../src/lib/gifts/ad-slots.ts';

test('merchant page counts use canonical public paths and the associated product SKU',()=>{
  assert.deepEqual(merchantPage('/zh/shop/informe-zi-wei/'),{dimension:'/shop/informe-zi-wei',section:'shop',sku:'ASTRO_ZI_WEI_REPORT'});
  assert.deepEqual(merchantPage('/'),{dimension:'/',section:'home',sku:''});
  for (const privatePath of ['/shop/informe-zi-wei/descarga','/shop/informe-zi-wei?orden=secret','/admin/analytics','/gifts/s/example','/perfil/person']) {
    assert.equal(merchantPage(privatePath),null);
  }
  assert.equal(merchantAd('home')?.dimension,'home');
  assert.equal(merchantAd('separate-impression-id'),null);
});

test('promotion inputs use centimos and compare accurate Lima wall times',()=>{
  assert.equal(readPenInput('7,50'),750);
  assert.equal(readPenInput('5'),500);
  assert.equal(readPenInput('5.001'),null);
  assert.equal(asLimaTimestamp('2026-12-07T14:30'),'2026-12-07T19:30:00.000Z');
  assert.equal(asLimaInput('2026-12-07T00:10:00Z'),'2026-12-06T19:10');
  assert.throws(()=>asLimaTimestamp('2026-02-30T12:00'));
});

test('advertisements accept HTTPS media and links without embedded credentials',()=>{
  assert.equal(safeAdUrl('https://example.com/video.mp4'),'https://example.com/video.mp4');
  assert.equal(safeAdUrl('https://foo:password@example.com/image.jpg'),null);
  assert.equal(safeAdUrl('http://example.com'),null);
  assert.equal(safeAdUrl('javascript:alert(1)'),null);
});
