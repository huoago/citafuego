import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesYapePhase} from '../src/lib/shop/yape-evidence.ts';
import {operatorCheck} from '../src/lib/shop/operator-check.ts';

// In-memory fixtures only. Never sent to a provider or persisted as an observation.
const payment={live_mode:true,currency_id:'PEN',payment_method_id:'yape',transaction_amount:6.99,id:'test',
  status:'approved',transaction_amount_refunded:0,money_release_status:'released'};
const observation={environment:'live',payment_id:'test',gross_minor:699,payment_status:'approved',
  captured_at:'2026-01-01T00:00:00Z',refunded_minor:0,release_status:'released'};
test('both settlement records must match the captured order',()=>{
  const valid=(p={},o={})=>matchesYapePhase('delivery',699,'captured','active',{...payment,...p},{...observation,...o});
  assert.ok(valid());
  for(const p of [{money_release_status:'pending'},{live_mode:false},{transaction_amount:7},{currency_id:'USD'},
    {status:'pending'},{transaction_amount_refunded:1},{payment_method_id:'card'}])assert.ok(!valid(p));
  for(const o of [{payment_id:'other'},{release_status:'deferred'},{refunded_minor:null},{gross_minor:698},
    {payment_status:'refunded'},{environment:'sandbox'},{captured_at:'invalid'}])assert.ok(!valid({},o));
});
test('refund requires full reversal on both sides plus revocation of the original right',()=>{
  const p={...payment,status:'refunded',transaction_amount_refunded:6.99};
  const o={...observation,payment_status:'refunded',refunded_minor:699};
  assert.ok(matchesYapePhase('refund',699,'refunded','revoked',p,o));
  for(const phase of ['delivery','unknown'])assert.ok(!matchesYapePhase(phase,699,'refunded','revoked',p,o));
  assert.ok(!matchesYapePhase('refund',699,'refunded','active',p,o));
  assert.ok(!matchesYapePhase('refund',699,'captured','revoked',p,o));
  assert.ok(!matchesYapePhase('refund',699,'refunded','revoked',{...p,transaction_amount_refunded:1},o));
  assert.ok(!matchesYapePhase('refund',699,'refunded','revoked',p,{...o,refunded_minor:1}));
});
test('operator check returns flags only and never assumes registration',()=>{
  assert.ok(!Object.values(operatorCheck(null)).some(Boolean));
  const result=operatorCheck({ruc:'20100070970',supportEmail:'support@example.invalid',published:true});
  assert.ok(result.checksum && result.support && !result.published && !result.claims && !result.privacy);
  assert.equal(operatorCheck({ruc:'20100070971'}).checksum,false);
  assert.ok(Object.values(result).every(v=>typeof v==='boolean'));
});
