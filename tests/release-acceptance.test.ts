import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { matchesAcceptance, liveOfferApproved, type Acceptance } from '../src/lib/shop/release.ts';
import { LAUNCH_SKUS } from '../src/lib/shop/launch-catalog.ts';

const fixture = (s:string) => createHash('sha256').update('test-only:' + s).digest('hex');
const row: Acceptance = {channel:'yape',sku:'ASTRO_YEAR_REPORT',amountMinor:699,currency:'PEN',
  rights:fixture('rights'), liveSettlement:fixture('settlement'), verifiedDownload:fixture('delivery'),
  refundAndRevocation:fixture('refund')};

test('a receipt cannot replace a download, rights or revocation review',()=>{
  const valid = (record:Acceptance) => matchesAcceptance(record,'yape',row.sku,699);
  assert.ok(valid(row));
  for(const field of ['rights','liveSettlement','verifiedDownload','refundAndRevocation']) {
    assert.equal(valid({...row,[field]:''}),false);
  }
  assert.equal(valid({...row, verifiedDownload:row.liveSettlement}),false);
  assert.equal(valid({...row, currency:'USD'}),false);
  assert.equal(matchesAcceptance(row,'paypal',row.sku,699),false);
  assert.equal(matchesAcceptance(row,'yape',row.sku,700),false);
  assert.equal(matchesAcceptance(row,'yape','ASTRO_COUPLE_REPORT',699),false);
});
test('no live offers from CI or preview even for curated items',()=>{
  for (const sku of LAUNCH_SKUS) for (const channel of ['paypal','yape','mercadopago'] as const)
    assert.equal(liveOfferApproved(channel,sku,699),false);
});
