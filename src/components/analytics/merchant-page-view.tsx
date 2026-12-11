'use client';
import { usePathname } from 'next/navigation';
import { useEffect,useRef } from 'react';
import { ANALYTICS_CONSENT_EVENT,analyticsConsent } from '@/lib/analytics/client';
import { trackMerchantEvent } from '@/lib/analytics/merchant-client';
import { merchantPage } from '@/lib/analytics/merchant-paths';

function reportEntry() {
  if (sessionStorage.getItem('cf-merchant-entry')) return;
  const referrer=document.referrer ? new URL(document.referrer) : null;
  const domain=referrer?.hostname.toLowerCase();
  const source=!domain||domain===location.hostname ? 'direct'
    : /(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.com|duckduckgo\.com|baidu\.com)$/.test(domain) ? 'search'
    : /(^|\.)(facebook\.com|instagram\.com|tiktok\.com|linkedin\.com|reddit\.com|x\.com|twitter\.com)$/.test(domain) ? 'social'
    : 'referral';
  sessionStorage.setItem('cf-merchant-entry','1');
  trackMerchantEvent('entry',source);
}

export function MerchantPageView() {
  const path=usePathname();
  const last=useRef<string|null>(null);
  useEffect(()=>{
    function report() {
      const page=path && path!=='/tools/restaurar-fotos' && !path.startsWith('/gifts/historia') ? merchantPage(path) : null;
      if(!page) {last.current=null;return;}
      if(last.current===page.dimension || analyticsConsent()!=='granted') return;
      last.current=page.dimension;
      trackMerchantEvent('page_view',page.dimension);
      try { reportEntry(); } catch {}
    }
    report();
    window.addEventListener(ANALYTICS_CONSENT_EVENT,report);
    return ()=>window.removeEventListener(ANALYTICS_CONSENT_EVENT,report);
  },[path]);
  return null;
}
