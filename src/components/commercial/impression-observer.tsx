'use client';

import { useEffect } from 'react';

const SESSION_KEY = 'cf_impression_session';

function sessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing && /^[A-Za-z0-9._:-]{8,128}$/.test(existing)) return existing;
    const value = `s-${crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    sessionStorage.setItem(SESSION_KEY, value);
    return value;
  } catch {
    return `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

type Seen = { startedAt: number; sent: boolean; ratio: number };

/**
 * Only counts a profile after at least 50% of the card has been visible for one
 * continuous second. The server deduplicates one event per profile/session and
 * rejects self, staff, test and blocked targets.
 */
export function ImpressionObserver({ source = 'discover', selector = '[data-impression-profile]' }: { source?: 'discover' | 'swipe' | 'nearby' | 'profile_card' | 'search'; selector?: string }) {
  useEffect(() => {
    const sid = sessionId();
    const seen = new Map<string, Seen>();
    const observed = new Set<string>();

    function attach(node: Element) {
      const id = node.getAttribute('data-impression-profile');
      if (!id || observed.has(id)) return;
      observed.add(id);
      const state: Seen = { startedAt: 0, sent: false, ratio: 0 };
      seen.set(id, state);
      const observer = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        state.ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
        if (state.ratio >= 0.5 && state.startedAt === 0) state.startedAt = Date.now();
        if (state.ratio < 0.5) state.startedAt = 0;
      }, { threshold: [0, 0.5, 0.75, 1] });
      observer.observe(node);
      (node as Element & { __cfImpressionObserver?: IntersectionObserver }).__cfImpressionObserver = observer;
    }

    function scan() {
      document.querySelectorAll(selector).forEach(attach);
    }

    scan();
    const mutation = new MutationObserver(scan);
    mutation.observe(document.body, { childList: true, subtree: true });
    const timer = window.setInterval(() => {
      const now = Date.now();
      for (const [id, state] of seen) {
        if (state.sent || state.ratio < 0.5 || state.startedAt === 0 || now - state.startedAt < 1000) continue;
        state.sent = true;
        void fetch('/api/impressions', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          cache: 'no-store',
          keepalive: true,
          body: JSON.stringify({ targetUserId: id, sessionId: sid, visibleRatio: Math.max(0.5, Math.min(1, state.ratio)), durationMs: Math.min(300000, now - state.startedAt), source }),
        }).catch(() => undefined);
      }
    }, 300);

    return () => {
      mutation.disconnect();
      window.clearInterval(timer);
      document.querySelectorAll(selector).forEach((node) => {
        (node as Element & { __cfImpressionObserver?: IntersectionObserver }).__cfImpressionObserver?.disconnect();
      });
    };
  }, [selector, source]);

  return null;
}
