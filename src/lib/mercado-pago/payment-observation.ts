import { z } from 'zod';

const paymentId = z.union([z.number().int().safe().positive().transform(String),z.string().regex(/^\d{1,24}$/)]);
const instant = z.string().datetime({offset:true});
const amount = z.number().finite().min(0).max(1_000_000);
const fields = z.object({
  id:paymentId, collector_id:paymentId, live_mode:z.boolean(), external_reference:z.string(),
  currency_id:z.literal('PEN'),payment_method_id:z.literal('yape'),transaction_amount:amount.positive(),
  status:z.enum(['approved','pending','in_process','authorized','in_mediation','rejected','cancelled','refunded','charged_back']),
  date_last_updated:instant,
});

export function verifiedYapeObservation(raw:unknown,expected:{id:string;collectorId:string;live:boolean;references:string[];amountMinor:number}) {
  const payment=fields.parse(raw);
  const minor=(v:number)=>Math.round(v*100);
  const details=raw as Record<string,unknown>;
  if (payment.id!==expected.id || payment.collector_id!==expected.collectorId || payment.live_mode!==expected.live
    || !expected.references.includes(payment.external_reference) || minor(payment.transaction_amount)!==expected.amountMinor) throw Error('payment_mismatch');
  const optionalMinor=(value:unknown)=>{const result=amount.safeParse(value);return result.success?minor(result.data):null;};
  const feeParts=z.array(z.object({fee_payer:z.string(),amount})).safeParse(details.fee_details);
  const net=details.transaction_details as {net_received_amount?:unknown}|undefined;
  const refunded=optionalMinor(details.transaction_amount_refunded);
  const release=z.enum(['released','pending','deferred','cancelled']).safeParse(details.money_release_status);
  return {
    p_payment_id:payment.id,p_amount:expected.amountMinor,p_environment:expected.live?'live':'sandbox',
    p_payment_status:payment.status,p_provider_updated_at:payment.date_last_updated,
    p_captured_at:instant.safeParse(details.date_approved).data??null,
    p_refunded_minor:refunded!==null && refunded<=expected.amountMinor ? refunded : null,
    p_fee_minor:feeParts.success && feeParts.data.length>0 ? feeParts.data.reduce((sum,p)=>sum+(p.fee_payer==='collector'?minor(p.amount):0),0) : null,
    p_provider_net_minor:optionalMinor(net?.net_received_amount),
    p_release_status:release.success?release.data:null,p_release_at:instant.safeParse(details.money_release_date).data??null,
  };
}
