'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { homeFeatureCopy } from '@/lib/home-feature-copy';
import { localizedSitePath } from '@/lib/site-language';

const features = [
  { id: 'astro', icon: 'star', href: '/astro', secondary: '/astro/bazi' },
  { id: 'shop', icon: 'bag', href: '/shop', secondary: '/gifts/temas' },
  { id: 'studio', icon: 'canvas', href: '/gifts/canvas', secondary: '/gifts/album' },
] as const;
const count = features.length + 1;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
function subscribeToMotion(listener: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

export function HomeFeatureCarousel({ children }: { children: ReactNode }) {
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
        timer = window.setInterval(() => setActive(index => (index + 1) % count), 9000);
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
    }}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
    <div className="homeFeatureNav">
      <button type="button" data-carousel-play aria-label={playing ? copy.pause : copy.play}
        onClick={() => setPlayPreference(!playing)}><span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span></button>
      <div className="homeFeatureTabs">
        {[copy.gifts, ...features.map(feature => copy[feature.id][0])].map((label, index) =>
          <button type="button" key={index} aria-pressed={active === index}
            aria-controls={`home-feature-${index}`} onClick={() => select(index)}>{label}</button>)}
      </div>
      <div className="homeFeatureArrows">
        <button type="button" aria-label={copy.previous} onClick={() => select(active - 1)}>‹</button>
        <button type="button" aria-label={copy.next} onClick={() => select(active + 1)}>›</button>
      </div>
    </div>
    <div id="home-feature-0" hidden={active !== 0}>{children}</div>
    {features.map((feature, index) => {
      const [tab, title, description, primary, secondary] = copy[feature.id];
      return <section key={feature.id} id={`home-feature-${index + 1}`} aria-label={tab} hidden={active !== index + 1}
        className={`homeFeaturePanel homeFeature-${feature.id}`}>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
          <div className="marketingActions">
            <Link className="ctaButton" href={localizedSitePath(feature.href, language)}>{primary}</Link>
            <Link className="ghostButton" href={localizedSitePath(feature.secondary, language)}>{secondary}</Link>
          </div>
        </div>
        <div className="homeFeatureIcon" aria-hidden="true"><InterfaceIcon name={feature.icon}/></div>
      </section>;
    })}
  </section>;
}
