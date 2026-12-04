export const siteLanguages = ['es', 'en', 'pt', 'zh'] as const;
export type SiteLanguage = (typeof siteLanguages)[number];
export type SiteTranslation = Record<SiteLanguage, string>;

const localizedPages: Readonly<Record<string, readonly SiteLanguage[]>> = {
  '/gifts': ['en', 'pt', 'zh'],
  '/events': ['en', 'pt'],
  '/gifts/christmas-advent-calendar': ['en', 'pt'],
  '/gifts/new-year-wishes': ['en', 'pt'],
  '/gifts/birthday-surprise': ['en', 'pt'],
};

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return siteLanguages.some((entry) => entry === value);
}

export function sitePath(pathname: string) {
  const prefix = pathname.split('/')[1];
  const base = pathname.slice(prefix.length + 1).replace(/\/$/, '');
  if (prefix !== 'es' && isSiteLanguage(prefix) && localizedPages[base]?.includes(prefix)) {
    return { base, language: prefix };
  }
  return { base: pathname.replace(/\/$/, '') || '/', language: 'es' as const };
}

export function localizedSitePath(pathname: string, language: SiteLanguage) {
  const { base } = sitePath(pathname);
  return localizedPages[base]?.includes(language) ? '/' + language + base : base;
}
