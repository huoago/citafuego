'use client';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export const ANALYTICS_CONSENT_KEY = 'cf_analytics_consent';
export const ANALYTICS_CONSENT_EVENT = 'cf-analytics-consent';

export function analyticsConsent(): 'granted' | 'denied' | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = localStorage.getItem(ANALYTICS_CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Never sends names, emails, phones, chat text, precise locations, sexual
 * orientation or private preferences. Callers may only pass coarse product and
 * funnel fields.
 */
export function trackEvent(name: string, params: Record<string, string | number | boolean | null> = {}) {
  if (typeof window === 'undefined') return;
  if (analyticsConsent() !== 'granted') return;
  if (!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) return;
  window.gtag?.('event', name, params);
}
