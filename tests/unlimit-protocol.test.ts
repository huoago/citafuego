import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { penMinor, readUnlimitRedirect, unlimitEndpoint, validUnlimitSignature, verifyUnlimitPayment } from '../src/lib/unlimit/protocol.ts';

const expected = { paymentId:'12345678', orderId:'2c804700-f44e-4cbc-b038-ee8ce64fdf70', amountMinor:599 };
const response = {
  merchant_order: { id: expected.orderId },
  payment_method: 'BANKCARD',
  payment_data: { id:expected.paymentId, amount:'5.99', currency:'PEN', status:'COMPLETED' },
};

test('only a matching completed Unlimit PEN card payment can be treated as captured',()=>{
  assert.deepEqual(verifyUnlimitPayment(response,expected),{status:'COMPLETED',captured:true});
  for(const status of ['AUTHORIZED','IN_PROGRESS','DECLINED','CANCELLED']) {
    assert.equal(verifyUnlimitPayment({...response,payment_data:{...response.payment_data,status}},expected).captured,false);
  }
  for(const field of [{amount:'5.01'},{currency:'USD'},{id:'999000'},{amount:'5.990'}]) {
    assert.throws(()=>verifyUnlimitPayment({...response,payment_data:{...response.payment_data,...field}},expected));
  }
  assert.throws(()=>verifyUnlimitPayment({...response,merchant_order:{id:'7bcbe2a0-0ba2-49c5-9955-0a47c0a50b88'}},expected));
  assert.throws(()=>verifyUnlimitPayment({...response,payment_method:'PAYPAL'},expected));
  assert.equal(penMinor('7.5'),750);
  assert.equal(penMinor('5'),500);
});

test('callback digest is checked over original bytes with the terminal callback secret',()=>{
  const raw = Buffer.from('{ "status":"COMPLETED", "label":"pago válido" }');
  const secret = 'fixture-secret';
  const digest = createHash('sha512').update(raw).update(secret).digest('hex');
  assert.equal(validUnlimitSignature(raw,digest,secret),true);
  assert.equal(validUnlimitSignature(Buffer.from('{"status":"COMPLETED","label":"pago válido"}'),digest,secret),false);
  assert.equal(validUnlimitSignature(raw,digest,'other fixture'),false);
  assert.equal(validUnlimitSignature(raw,'invalid',secret),false);
});

test('payment redirects cannot move customers to untrusted hosts or mix live and test endpoints',()=>{
  const sandbox=unlimitEndpoint('sandbox');
  assert.equal(readUnlimitRedirect(sandbox+'/MI/payments/redirect?token=fixture',sandbox),sandbox+'/MI/payments/redirect?token=fixture');
  assert.throws(()=>readUnlimitRedirect('https://example.test/MI/payments/redirect',sandbox));
  assert.throws(()=>readUnlimitRedirect(unlimitEndpoint('production')+'/MI/payments/redirect',sandbox));
});
