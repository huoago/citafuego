'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSiteLanguage } from '@/components/site-language';
import { homeFeatureCopy } from '@/lib/home-feature-copy';

const features = [
  { id: 'gifts', href: '/gifts/amigo-secreto', secondary: '/gifts/crear?tpl=advent_christmas_24' },
  { id: 'astro', href: '/astro/horoscopo-2027', secondary: '/astro' },
  { id: 'shop', href: '/shop/agenda-digital', secondary: '/shop/calendario-personalizado' },
  { id: 'studio', href: '/gifts/album', secondary: '/gifts/canvas' },
] as const;
const count = features.length;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
function subscribeToMotion(listener: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

export function HomeFeatureCarousel() {
  const language = useSiteLanguage();
  const copy = homeFeatureCopy[language];
  const [active, setActive] = useState(0);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(reducedMotionQuery).matches, () => false);
  const [playPreference, setPlayPreference] = useState<boolean>();
  const playing = playPreference ?? !reducedMotion;
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!playing || hovered) return;
    let timer: number | undefined;
    const restart = () => {
      window.clearInterval(timer);
      if (!document.hidden) {
        timer = window.setInterval(() => setActive(index => (index + 1) % count), 3000);
      }
    };
    restart();
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', restart);
    };
  }, [hovered, playing]);

  function select(index: number) {
    setPlayPreference(false);
    setActive((index + count) % count);
  }

  return <section className="homeFeatureCarousel" aria-label={copy.label} data-home-carousel
    onFocusCapture={event => {
      // The rotation control manages its own state, including on keyboard activation.
      if (!(event.target instanceof HTMLElement) || !event.target.closest('[data-carousel-play]')) setPlayPreference(false);
    }}>
    <div className="homeFeatureStage" aria-live={playing ? 'off' : 'polite'}>
      {features.map((feature, index) => {
        const [tab, title, description, primary, secondary] = copy[feature.id];
        const shown = active === index;
        return <section key={feature.id} id={`home-feature-${index}`} aria-label={tab} aria-hidden={!shown} inert={!shown}
          data-active={shown} className={`homeFeaturePanel homeFeature-${feature.id}`}>
          <div className="homeFeatureCopy" lang={language === 'zh' ? 'zh-Hans' : language}
            onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
            <h2>{title}</h2>
            <p>{description}</p>
            <div className="homeFeatureActions">
              <Link className="homeFeaturePrimary" href={feature.href} prefetch={false}>{primary}</Link>
              <Link className="homeFeatureSecondary" href={feature.secondary} prefetch={false}>{secondary}</Link>
            </div>
          </div>
        </section>;
      })}
    </div>
    <div className="homeFeatureNav" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <button type="button" data-carousel-play aria-label={playing ? copy.pause : copy.play}
        onClick={() => setPlayPreference(!playing)}><span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span></button>
      <div className="homeFeatureTabs">
        {features.map(({ id }, index) =>
          <button type="button" key={id} aria-pressed={active === index}
            aria-controls={`home-feature-${index}`} onClick={() => select(index)}>{copy[id][0]}</button>)}
      </div>
      <div className="homeFeatureArrows">
        <button type="button" aria-label={copy.previous} onClick={() => select(active - 1)}>‹</button>
        <button type="button" aria-label={copy.next} onClick={() => select(active + 1)}>›</button>
      </div>
    </div>
  </section>;
}
