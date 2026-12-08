'use client';

import { createContext, useContext, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { isSiteLanguage, localizedSitePath, siteLanguages, sitePath, type SiteLanguage, type SiteTranslation } from '@/lib/site-language';

const preferenceKey = 'citafuego-site-language';
const preferenceChanged = 'citafuego-site-language-change';
const Preference = createContext<SiteLanguage>('es');
const names = { es: 'Español', en: 'English', pt: 'Português', zh: '简体中文' } satisfies SiteTranslation;
const htmlLanguages = { es: 'es-PE', en: 'en', pt: 'pt', zh: 'zh-Hans' } satisfies SiteTranslation;
const label = { es: 'Idioma', en: 'Language', pt: 'Idioma', zh: '语言' } satisfies SiteTranslation;
const fallback = {
  es: 'Algunas páginas solo están disponibles en español.',
  en: 'Some pages are available only in Spanish.',
  pt: 'Algumas páginas estão disponíveis apenas em espanhol.',
  zh: '部分页面正文目前仅提供西班牙语。',
} satisfies SiteTranslation;
let memoryPreference: SiteLanguage | undefined;

function subscribe(listener: () => void) {
  window.addEventListener(preferenceChanged, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(preferenceChanged, listener);
    window.removeEventListener('storage', listener);
  };
}

function readPreference() {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return isSiteLanguage(saved) ? saved : memoryPreference;
  } catch { return memoryPreference; }
}

function savePreference(language: SiteLanguage) {
  memoryPreference = language;
  try { window.localStorage.setItem(preferenceKey, language); } catch { /* Preference stays available in this tab. */ }
  window.dispatchEvent(new Event(preferenceChanged));
}

export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  const path = sitePath(usePathname() ?? '/');
  const preference = useSyncExternalStore(subscribe, readPreference, () => undefined);
  useEffect(() => {
    document.documentElement.lang = htmlLanguages[path.language];
  }, [path.language]);
  return <Preference.Provider value={path.language === 'es' ? preference ?? 'es' : path.language}>{children}</Preference.Provider>;
}

export function useSiteLanguage() {
  return useContext(Preference);
}

export function SiteText({ copy }: { copy: SiteTranslation }) {
  const language = useSiteLanguage();
  return <span lang={htmlLanguages[language]}>{copy[language]}</span>;
}

export function SiteLanguageMenu() {
  const language = useSiteLanguage();
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target)) {
        menu.current.open = false;
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  function choose(next: SiteLanguage) {
    const here = window.location;
    const target = localizedSitePath(here.pathname, next);
    if (menu.current) menu.current.open = false;
    savePreference(next);
    if (target !== here.pathname) {
      const destination = new URL(here.href);
      destination.pathname = target;
      window.location.assign(destination.href);
      return;
    }
    trigger.current?.focus();
  }

  return <details className="globalSiteLanguage" ref={menu} data-site-language={language}
    onToggle={(event) => {
      if (!event.currentTarget.open) return;
      const accountMenu = event.currentTarget.closest('header')?.querySelector<HTMLDetailsElement>('.globalSiteMenu');
      if (accountMenu) accountMenu.open = false;
    }}
    onKeyDown={(event) => {
      if (event.key !== 'Escape' || !menu.current?.open) return;
      event.stopPropagation();
      menu.current.open = false;
      trigger.current?.focus();
    }}>
    <summary ref={trigger} aria-label={label[language] + ' · ' + names[language]} lang={htmlLanguages[language]}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
      </svg>
      <b aria-hidden="true">{language.toUpperCase()}</b>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="m2 4 4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </summary>
    <div className="globalSiteLanguagePanel" aria-label={label[language]}>
      {siteLanguages.map(option => <button key={option} type="button" lang={htmlLanguages[option]}
        aria-pressed={option === language} onClick={() => choose(option)}>
        <span>{names[option]}</span>{option === language && <span aria-hidden="true">✓</span>}
      </button>)}
      {language !== 'es' && sitePath(pathname ?? '/').language === 'es' &&
        <p lang={htmlLanguages[language]}>{fallback[language]}</p>}
    </div>
  </details>;
}

export function SiteNavLink({ href, copy, icon, includeSubpaths }: { href: string; copy: SiteTranslation; icon?: InterfaceIconName; includeSubpaths?: boolean }) {
  const language = useSiteLanguage();
  const path = sitePath(usePathname() ?? '/').base;
  const current = path === href ? 'page' : includeSubpaths && path.startsWith(href + '/') ? 'location' : undefined;
  return <a href={localizedSitePath(href, language)} lang={htmlLanguages[language]} aria-current={current}>
    {icon && <InterfaceIcon name={icon}/>}<span>{copy[language]}</span>
  </a>;
}
