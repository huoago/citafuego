export const ageDeclarationCookie = 'cf_age_declaration';
export const ageDeclarationVersion = 'adult-v1';
export const ageDeclarationLifetime = 30 * 24 * 60 * 60;

const canonicalOrigin = 'https://citafuego.com';

export function ageDeclarationDestination(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/explorar';
  const url = new URL(value, canonicalOrigin);
  if (url.origin !== canonicalOrigin || url.pathname.startsWith('//') || /^\/(?:api|auth)(?:\/|$)/.test(url.pathname)) return '/explorar';
  return url.pathname + url.search + url.hash;
}
