'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ANALYTICS_CONSENT_EVENT, ANALYTICS_CONSENT_KEY, analyticsConsent } from '@/lib/analytics/client';

const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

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
  useEffect(() => {
    if (!measurementId) return;
    if (analyticsConsent() === 'granted') loadGtag();
    const onChange = () => { if (analyticsConsent() === 'granted') loadGtag(); };
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, onChange);
  }, []);
  return null;
}

export function AnalyticsConsentBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!measurementId) return;
    const frame = requestAnimationFrame(() => setVisible(analyticsConsent() === null));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!visible || !measurementId) return null;

  function choose(value: 'granted' | 'denied') {
    try { localStorage.setItem(ANALYTICS_CONSENT_KEY, value); } catch { /* no storage */ }
    setVisible(false);
    window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
  }

  return <aside className="analyticsConsent" role="dialog" aria-label="Preferencias de medición" aria-live="polite">
    <div><strong>¿Podemos medir el uso de forma agregada?</strong><p>Usamos Google Analytics 4 solo si aceptas. No enviamos tu nombre, correo, chats, ubicación exacta ni preferencias íntimas. Puedes rechazar y seguir usando CitaFuego.</p></div>
    <div className="analyticsConsentActions"><button type="button" className="ctaButton" onClick={() => choose('granted')}>Aceptar medición</button><button type="button" className="ghostButton" onClick={() => choose('denied')}>Rechazar</button><Link href="/cookies">Cookies</Link></div>
  </aside>;
}
