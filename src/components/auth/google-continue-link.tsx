'use client';

import { useEffect, useState } from 'react';

/**
 * Only renders after the public auth readiness endpoint confirms that Supabase
 * has the Google provider enabled and the server feature flag is on. This keeps
 * a dead OAuth button off public pages while still placing the official entry
 * point where visitors need it.
 */
export function GoogleContinueLink({ mode = 'register', className = 'googleAuthButton' }: { mode?: 'login' | 'register'; className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch('/api/auth/readiness', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data: { google?: boolean } | null) => { if (alive) setReady(Boolean(data?.google)); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (!ready) return null;
  const href = `/auth/google?mode=${mode}${mode === 'register' ? '&next=%2Fonboarding' : ''}`;
  return <a className={className} href={href} rel="nofollow">
    <span className="googleMark" aria-hidden="true">G</span>
    <span>Continuar con Google</span>
  </a>;
}
