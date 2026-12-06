export type Receipt = { orderId:string; status:string; amountMinor?:number; items?:string[];
  entitlements?:string[]; editions?:{sku:string;number:string}[] };

const sessionKey='cf-shop-yape-session-v1';

export function shopSession(create = false) {
  try {
    const existing=localStorage.getItem(sessionKey);
    if (existing || !create) return existing;
    const id=crypto.randomUUID();
    localStorage.setItem(sessionKey,id);
    return id;
  } catch { return null; }
}

export async function refreshShopReceipt(orderId:string,session:string,signal?:AbortSignal) {
  const response = await fetch('/api/shop/checkout/status',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({orderId,session}),signal});
  if (!response.ok) throw Error('order_unavailable');
  return {...await response.json() as Omit<Receipt,'orderId'>,orderId};
}

export function waitingForPayment(status:string) { return status==='created' || status==='processing'; }
