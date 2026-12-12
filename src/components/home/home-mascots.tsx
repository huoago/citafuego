'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SiteText,useSiteLanguage } from '@/components/site-language';
import { localizedSitePath } from '@/lib/site-language';
import { mascots, openCopy } from '@/lib/home-interaction-copy';
import styles from './interactions.module.css';

export function HomeMascots(){
  const language=useSiteLanguage();
  const [hovered,setHovered]=useState<number|null>(null);
  const [pinned,setPinned]=useState<number|null>(null);
  const [focused,setFocused]=useState<number|null>(null);
  const active=pinned??focused??hovered;

  useEffect(()=>{
    if(active===null)return;
    function dismiss(event:KeyboardEvent){
      if(event.key!=='Escape')return;
      setHovered(null);setPinned(null);setFocused(null);
    }
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[active]);

  return <div className={styles.mascotLayer}><div className={styles.artSpace}>
    {mascots.map((mascot,index)=>{
      const open=active===index;
      const id='mascot-preview-'+mascot.name.toLowerCase();
      return <div key={mascot.name} className={styles.hotspot} data-mascot={mascot.name} data-highlight={open}
        style={{left:mascot.x+'%',color:mascot.color}}
        onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(index);}}
        onPointerLeave={()=>setHovered(value=>value===index?null:value)}
        onFocus={event=>{if(event.target instanceof HTMLElement&&event.target.matches(':focus-visible'))setFocused(index);}}
        onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(value=>value===index?null:value);}}>
        <button type="button" className={styles.mascotButton} aria-label={mascot.name+' · '+mascot.label[language]} aria-expanded={open} aria-controls={id}
          onClick={()=>setPinned(value=>value===index?null:index)}><span aria-hidden="true">+</span></button>
        <div className={styles.mascotTip} id={id} hidden={!open}>
          <strong><SiteText copy={mascot.label}/></strong>
          <p><SiteText copy={mascot.detail}/></p>
          <Link href={localizedSitePath(mascot.href,language)} prefetch={false}><SiteText copy={openCopy}/> <span aria-hidden="true">↗</span></Link>
        </div>
      </div></div>;
    })}
  </div></div>;
}
