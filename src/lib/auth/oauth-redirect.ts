const destinationOrigin = 'https://citafuego.com';

export type OAuthMode = 'login' | 'register';

export function oauthDestination(value: string | null, mode: OAuthMode): string {
  const fallback = mode === 'register' ? '/onboarding' : '/descubrir';
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  try {
    const url = new URL(value, destinationOrigin);
    if (url.origin !== destinationOrigin || url.pathname.startsWith('//') || url.pathname.startsWith('/auth/')) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

export function oauthErrorDestination(mode: OAuthMode, error: string, next: string): string {
  const query = new URLSearchParams({ error, next });
  return (mode === 'register' ? '/registro?' : '/iniciar-sesion?') + query;
}
