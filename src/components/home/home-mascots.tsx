'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from 'react';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { SiteText, useSiteLanguage } from '@/components/site-language';
import { localizedSitePath } from '@/lib/site-language';
import { mascots, openCopy, orbitCopy } from '@/lib/home-interaction-copy';
import styles from './mascot-orbit.module.css';

const props: InterfaceIconName[] = ['qr', 'calendar', 'star', 'file', 'running', 'orbit'];

function placement(index: number) {
  return {
    '--desktop-x': 12 + index * 15.2,
    '--mobile-x': 18 + (index % 3) * 32,
    '--desktop-y': index % 2 === 0 ? 61 : 66,
    '--mobile-y': index < 3 ? 30 : 72,
  };
}

export function HomeMascots() {
  const language = useSiteLanguage();
  const copy = orbitCopy[language];
  const scene = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);

  function cancelHover() {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }

  function close(restoreFocus = false) {
    cancelHover();
    if (restoreFocus && selected !== null) buttons.current[selected]?.focus();
    setSelected(null);
    setPinned(false);
  }

  const dismissOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || selected === null || document.querySelector('dialog[open]')) return;
    const focusIsInside = scene.current?.contains(document.activeElement) ?? false;
    close(focusIsInside);
  });

  useEffect(() => {
    function keydown(event: KeyboardEvent) { dismissOnEscape(event); }
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, []);

  function hover(index: number) {
    cancelHover();
    if (!pinned) hoverTimer.current = setTimeout(() => setSelected(index), selected === null ? 55 : 125);
  }

  useEffect(() => {
    const element = scene.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !scene.current?.contains(event.target)) {
        setPinned(false);
        setSelected(null);
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [pinned]);

  return <div ref={scene} className={styles.scene} data-mascot-orbit
    data-active={selected !== null} data-paused={paused} data-running={visible && !paused}
    onPointerLeave={event => {
      cancelHover();
      if (event.pointerType === 'mouse' && !pinned && !scene.current?.querySelector(':focus-visible')) setSelected(null);
    }}>
    <div className={styles.orbits} aria-hidden="true"><i/><i/><i/></div>
    {mascots.map((mascot, index) => {
      const open = selected === index;
      const id = 'mascot-preview-' + mascot.name.toLowerCase();
      const origin = placement(index);
      const destination = placement(index ^ 1);
      const variables = {
        ...origin,
        '--desktop-heading': destination['--desktop-x'] > origin['--desktop-x'] ? 1 : -1,
        '--mobile-heading': destination['--mobile-x'] > origin['--mobile-x'] ? 1 : -1,
        '--desktop-dx': destination['--desktop-x'] - origin['--desktop-x'],
        '--mobile-dx': destination['--mobile-x'] - origin['--mobile-x'],
        '--desktop-dy': destination['--desktop-y'] - origin['--desktop-y'],
        '--mobile-dy': destination['--mobile-y'] - origin['--mobile-y'],
        '--accent': mascot.color,
        '--twist': index % 2 === 0 ? '-6deg' : '6deg',
        '--spin': index % 2 === 0 ? '360deg' : '-360deg',
        '--phase': `${-((index % 2) * 3.6 + Math.floor(index / 2) * 1.2)}s`,
      } as CSSProperties;

      return <div key={mascot.name} data-mascot={mascot.name} data-highlight={open} style={variables}>
        <div className={styles.actor} data-mascot-actor aria-hidden="true">
          <div className={styles.aura}/>
          <div className={styles.puppet} data-mascot-puppet>
            <Image src={`/images/fuego/${mascot.name.toLowerCase()}.webp`} alt="" width={330} height={440} unoptimized draggable={false}/>
            <i className={`${styles.prop} ${styles.held}`}><InterfaceIcon name={props[index]}/></i>
          </div>
        </div>
        <div className={styles.flight} data-mascot-flight aria-hidden="true">
          <div className={styles.arc}>
            <div className={styles.trail}/>
            <i className={styles.prop}><InterfaceIcon name={props[index]}/></i>
          </div>
        </div>
        <div className={styles.hitArea}>
          <button ref={node => { buttons.current[index] = node; }} type="button" className={styles.mascotButton}
            aria-label={mascot.name + ' · ' + mascot.label[language]}
            aria-expanded={open} aria-controls={id}
            onPointerEnter={event => { if (event.pointerType === 'mouse') hover(index); }}
            onFocus={event => { if (event.target.matches(':focus-visible')) { cancelHover(); setSelected(index); } }}
            onClick={() => {
              cancelHover();
              if (open && pinned) close();
              else { setSelected(index); setPinned(true); }
            }}>
            <span aria-hidden="true">{mascot.name}</span>
          </button>
        </div>
        <div className={styles.preview} id={id} hidden={!open}
          onPointerEnter={cancelHover}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget) && !scene.current?.contains(event.relatedTarget) && !pinned) close();
          }}>
          <div className={styles.previewTop}>
            <span><InterfaceIcon name={props[index]}/>{mascot.name}</span>
            <button type="button" className={styles.close} onClick={() => close(true)} aria-label={copy.close}>×</button>
          </div>
          <h2><SiteText copy={mascot.label}/></h2>
          <p><SiteText copy={mascot.detail}/></p>
          <Link href={localizedSitePath(mascot.href, language)} prefetch={false}>
            <SiteText copy={openCopy}/><InterfaceIcon name="external"/>
          </Link>
        </div>
      </div>;
    })}
    <div className={styles.controls}>
      <span>{copy.invite}</span>
      <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)} aria-label={paused ? copy.play : copy.pause}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={paused ? 'M9 5v14l10-7-10-7Z' : 'M9 5v14m6-14v14'}/>
        </svg>
      </button>
    </div>
  </div>;
}
