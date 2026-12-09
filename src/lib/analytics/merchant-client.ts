'use client';
import { analyticsConsent } from './client';

export function trackMerchantEvent(metric:'page_view'|'ad_view'|'ad_click'|'entry'|'cart',value:string) {
  if(analyticsConsent()!=='granted') return;
  void fetch('/api/analytics/merchant',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({metric,value}),keepalive:true}).catch(()=>{});
}
