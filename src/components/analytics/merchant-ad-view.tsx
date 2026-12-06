'use client';
import { useEffect,useRef } from 'react';
import { ANALYTICS_CONSENT_EVENT,analyticsConsent } from '@/lib/analytics/client';
import { trackMerchantEvent } from '@/lib/analytics/merchant-client';

export function MerchantAdView({slot}: {slot:string}) {
  const marker=useRef<HTMLSpanElement>(null);
  const sent=useRef(false);
  useEffect(()=>{
    const node=marker.current?.parentElement;
    if(!node) return;
    let visible=false;
    const report=()=>{
      if(!visible || sent.current || analyticsConsent()!=='granted') return;
      sent.current=true;trackMerchantEvent('ad_view',slot);
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;report();},{threshold:.5});
    observer.observe(node);
    window.addEventListener(ANALYTICS_CONSENT_EVENT,report);
    return ()=>{observer.disconnect();window.removeEventListener(ANALYTICS_CONSENT_EVENT,report);};
  },[slot]);
  return <span ref={marker} hidden/>;
}

export function MerchantAdLink({slot,href,label}: {slot:string;href:string;label:string}) {
  return <a className="giftAdSlotCta" href={href} target="_blank" rel="noopener noreferrer sponsored"
    onClick={()=>trackMerchantEvent('ad_click',slot)}>{label}</a>;
}
