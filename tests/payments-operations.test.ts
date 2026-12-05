import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonFees,estimateFee,eligiblePaymentOffers,type AuthorizedOffer } from '../src/lib/payments/gateway.ts';
import { verifiedYapeObservation } from '../src/lib/mercado-pago/payment-observation.ts';

test('fixed fees and optional IGV are calculated in minor units',()=>{
  assert.deepEqual(comparisonFees.map(fee=>estimateFee(199,fee)),[107,126,6]);
  assert.deepEqual(comparisonFees.map(fee=>estimateFee(50,fee)),[102,120,1]);
  assert.equal(estimateFee(0,comparisonFees[0]),null);
});

test('routing requires approved categories, currency and verified commercial evidence',()=>{
  const offer:AuthorizedOffer={provider:'mercadopago',method:'yape',currency:'PEN',countries:['PE'],categories:['digital-gift'],
    minimumMinor:100,liveApproved:true,credentialsReady:true,verifiedPaymentAndDelivery:true,automatic:true,verifiedFees:comparisonFees[0]};
  const order={country:'PE',currency:'PEN',category:'digital-gift',amountMinor:299} as const;
  assert.deepEqual(eligiblePaymentOffers([offer],order),[{provider:'mercadopago',method:'yape',feeMinor:110}]);
  for (const blocked of [{...offer,automatic:false},{...offer,verifiedFees:null},{...offer,verifiedPaymentAndDelivery:false}])
    assert.deepEqual(eligiblePaymentOffers([blocked],order),[]);
  assert.deepEqual(eligiblePaymentOffers([offer],{...order,category:'profile-boost'}),[]);
  assert.deepEqual(eligiblePaymentOffers([offer],{...order,currency:'USD'}),[]);
  assert.deepEqual(eligiblePaymentOffers([offer],{...order,amountMinor:50}),[]);
});

test('accounting observation uses only an authenticated matching provider payment and preserves unknown amounts',()=>{
  const payload={id:123,collector_id:456,live_mode:true,external_reference:'order',currency_id:'PEN',payment_method_id:'yape',
    transaction_amount:1.99,status:'approved',date_last_updated:'2026-12-05T10:45:00.000-05:00',
    fee_details:[{fee_payer:'collector',amount:1.07},{fee_payer:'payer',amount:.11}],transaction_details:{net_received_amount:.92}};
  const expected={id:'123',collectorId:'456',live:true,references:['order'],amountMinor:199};
  assert.equal(verifiedYapeObservation(payload,expected).p_fee_minor,107);
  assert.equal(verifiedYapeObservation(payload,expected).p_provider_net_minor,92);
  assert.equal(verifiedYapeObservation(payload,expected).p_refunded_minor,null);
  assert.equal(verifiedYapeObservation({...payload,fee_details:[]},expected).p_fee_minor,null);
  for(const changes of [{collector_id:457},{transaction_amount:1},{live_mode:false},{currency_id:'USD'},{external_reference:'other'}])
    assert.throws(()=>verifiedYapeObservation({...payload,...changes},expected));
});
