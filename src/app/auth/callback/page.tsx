'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// OAuth callback: the Supabase browser client picks up the session from the
// URL fragment (implicit/PKCE) when getSession() is called, then we navigate
// to the intended destination.
export default function OAuthCallbackPage(){
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        await supabase.auth.getSession(); // processes #access_token / #code
      } catch { /* ignore; navigation below still happens */ }
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/descubrir';
      router.replace(safe);
    })();
    return () => { cancelled = true; };
  }, [router]);
  return <main className="legalPage"><p>Cargando tu sesión…</p></main>;
}
