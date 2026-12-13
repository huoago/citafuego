'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isToolWidget } from '@/lib/local-tools/widgets';
import { localConversionPaths } from '@/lib/local-tools/paths';
import { ANALYTICS_CONSENT_EVENT, ANALYTICS_CONSENT_KEY, analyticsConsent } from '@/lib/analytics/client';

const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

function isPrivatePage(path: string | null) {
  return path === '/gifts/historia' || path?.startsWith('/gifts/historia/') || path === '/admin' || path?.startsWith('/admin/') ||
    localConversionPaths.has(path ?? '') || isToolWidget(path ?? '');
}

function loadGtag() {
  if (!measurementId || document.getElementById('cf-ga4')) return;
  const script = document.createElement('script');
  script.id = 'cf-ga4';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) { window.dataLayer?.push(args); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true,
  });
}

export function GoogleAnalytics() {
  const pathname = usePathname();
  const privatePage = isPrivatePage(pathname);
  useEffect(() => {
    if (!measurementId) return;
    Object.assign(window, { [`ga-disable-${measurementId}`]: privatePage });
    if (privatePage) return;
    if (analyticsConsent() === 'granted') loadGtag();
    const onChange = () => { if (analyticsConsent() === 'granted') loadGtag(); };
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, onChange);
  }, [privatePage]);
  return null;
}

export function AnalyticsConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(analyticsConsent() === null));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!visible || isPrivatePage(pathname)) return null;

  function choose(value: 'granted' | 'denied') {
    try { localStorage.setItem(ANALYTICS_CONSENT_KEY, value); } catch { /* no storage */ }
    setVisible(false);
    window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
  }

  return <aside className="analyticsConsent" role="dialog" aria-label="Preferencias de medición" aria-live="polite">
    <div><strong>¿Podemos medir el uso de forma agregada?</strong><p>Solo si aceptas, contamos las visitas a páginas públicas y usamos Google Analytics 4 cuando está disponible. La medición usa páginas y categorías de productos. Puedes rechazar y seguir usando CitaFuego.</p></div>
    <div className="analyticsConsentActions"><button type="button" className="ctaButton" onClick={() => choose('granted')}>Aceptar medición</button><button type="button" className="ghostButton" onClick={() => choose('denied')}>Rechazar</button><Link href="/cookies">Cookies</Link></div>
  </aside>;
}
