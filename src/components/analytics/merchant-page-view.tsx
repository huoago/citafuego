'use client';
import { usePathname } from 'next/navigation';
import { useEffect,useRef } from 'react';
import { ANALYTICS_CONSENT_EVENT,analyticsConsent } from '@/lib/analytics/client';
import { trackMerchantEvent } from '@/lib/analytics/merchant-client';

export function MerchantPageView() {
  const path=usePathname();
  const last=useRef<string|null>(null);
  useEffect(()=>{
    function report() {
      if(!path || last.current===path || analyticsConsent()!=='granted') return;
      last.current=path;
      trackMerchantEvent('page_view',path);
    }
    report();
    window.addEventListener(ANALYTICS_CONSENT_EVENT,report);
    return ()=>window.removeEventListener(ANALYTICS_CONSENT_EVENT,report);
  },[path]);
  return null;
}
