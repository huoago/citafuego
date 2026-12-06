'use client';
import { usePathname } from 'next/navigation';
import { useEffect,useRef } from 'react';
import { ANALYTICS_CONSENT_EVENT,analyticsConsent } from '@/lib/analytics/client';
import { trackMerchantEvent } from '@/lib/analytics/merchant-client';
import { merchantPage } from '@/lib/analytics/merchant-paths';

export function MerchantPageView() {
  const path=usePathname();
  const last=useRef<string|null>(null);
  useEffect(()=>{
    function report() {
      const page=path ? merchantPage(path) : null;
      if(!page) {last.current=null;return;}
      if(last.current===page.dimension || analyticsConsent()!=='granted') return;
      last.current=page.dimension;
      trackMerchantEvent('page_view',page.dimension);
    }
    report();
    window.addEventListener(ANALYTICS_CONSENT_EVENT,report);
    return ()=>window.removeEventListener(ANALYTICS_CONSENT_EVENT,report);
  },[path]);
  return null;
}
