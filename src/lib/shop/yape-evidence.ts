// Pure checks on two independently retrieved records. No payment writes or entitlement grants.
export function matchesYapePhase(phase:string,amount:number,bill:string,right:string,
  payment:Record<string,unknown>,observation:Record<string,unknown>){
  if(!Number.isSafeInteger(amount)||amount<1||payment.live_mode!==true||payment.currency_id!=='PEN'||
    payment.payment_method_id!=='yape'||payment.transaction_amount!==amount/100||
    observation.environment!=='live'||observation.payment_id!==String(payment.id)||
    observation.gross_minor!==amount||observation.payment_status!==payment.status||
    typeof observation.captured_at!=='string'||!Number.isFinite(Date.parse(observation.captured_at)))return false;
  if(phase==='delivery')return bill==='captured'&&right==='active'&&payment.status==='approved'&&
    payment.transaction_amount_refunded===0&&observation.refunded_minor===0&&
    payment.money_release_status==='released'&&observation.release_status==='released';
  return phase==='refund'&&bill==='refunded'&&right==='revoked'&&payment.status==='refunded'&&
    payment.transaction_amount_refunded===amount/100&&observation.refunded_minor===amount;
}
