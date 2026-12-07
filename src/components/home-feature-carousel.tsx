'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSiteLanguage } from '@/components/site-language';
import { InterfaceIcon } from '@/components/interface/icon';
import { homeFeatureCopy } from '@/lib/home-feature-copy';

const features = [
  { id: 'gifts', icon: 'gift', href: '/gifts/amigo-secreto', secondary: '/gifts/crear?tpl=advent_christmas_24' },
  { id: 'astro', icon: 'orbit', href: '/astro/horoscopo-2027', secondary: '/astro' },
  { id: 'shop', icon: 'bag', href: '/shop/agenda-digital', secondary: '/shop/calendario-personalizado' },
  { id: 'studio', icon: 'canvas', href: '/gifts/album', secondary: '/gifts/canvas' },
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
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const playing = !reducedMotion && !hovered && !focused;

  useEffect(() => {
    if (!playing) return;
    let timer: number | undefined;
    const restart = () => {
      window.clearTimeout(timer);
      if (!document.hidden) {
        timer = window.setTimeout(() => setActive(index => (index + 1) % count), 3000);
      }
    };
    restart();
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', restart);
    };
  }, [active, playing]);

  function select(index: number) {
    setActive((index + count) % count);
  }

  return <section className="homeFeatureCarousel" aria-label={copy.label} data-home-carousel
    onPointerEnter={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={event => { if (event.target.matches(':focus-visible')) setFocused(true); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div className="homeFeatureStage" aria-live={playing ? 'off' : 'polite'}>
      {features.map((feature, index) => {
        const [tab, title, description, primary, secondary] = copy[feature.id];
        const shown = active === index;
        return <section key={feature.id} id={`home-feature-${index}`} aria-label={tab} aria-hidden={!shown} inert={!shown}
          data-active={shown} className={`homeFeaturePanel homeFeature-${feature.id}`}>
          <div className="homeFeatureCopy" lang={language === 'zh' ? 'zh-Hans' : language}>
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
    <div className="homeFeatureNav">
      <div className="homeFeatureTabs">
        {features.map(({ id, icon }, index) =>
          <button type="button" key={id} aria-pressed={active === index}
            aria-controls={`home-feature-${index}`} onClick={() => select(index)}><InterfaceIcon name={icon}/>{copy[id][0]}</button>)}
      </div>
      <div className="homeFeatureArrows">
        <button type="button" aria-label={copy.previous} onClick={() => select(active - 1)}><InterfaceIcon name="left"/></button>
        <button type="button" aria-label={copy.next} onClick={() => select(active + 1)}><InterfaceIcon name="right"/></button>
      </div>
    </div>
  </section>;
}
