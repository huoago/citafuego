'use client';

import { useEffect } from 'react';

const SESSION_KEY = 'cf_impression_session';

function sessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const value = `s-${crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    sessionStorage.setItem(SESSION_KEY, value);
    return value;
  } catch {
    return `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export function ProfileVisitTracker({ profileId }: { profileId: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch('/api/profile/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ profileId, sessionId: sessionId(), source: 'profile_detail' }),
      }).catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [profileId]);
  return null;
}
