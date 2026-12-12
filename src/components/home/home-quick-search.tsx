'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect,useRef,useState } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { localizedSitePath } from '@/lib/site-language';
import { HomeIdeas } from './home-ideas';
import { HOME_SEARCH_EVENT, items, ui } from '@/lib/home-interaction-copy';
import styles from './interactions.module.css';

const normalize=(value:string)=>value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');

export function HomeQuickSearch(){
  const language=useSiteLanguage();
  const router=useRouter();
  const text=ui[language];
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const showButton=useRef<HTMLButtonElement>(null);
  const [query,setQuery]=useState('');
  const terms=normalize(query.trim()).split(/\s+/).filter(Boolean);
  const matches=items.filter(item=>{
    const index=normalize(Object.values(item.title).join(' ')+' '+item.key);
    return terms.every(term=>index.includes(term));
  }).slice(0,8);

  useEffect(()=>{
    const shortcut=(event:KeyboardEvent)=>{
      if((!event.metaKey&&!event.ctrlKey)||event.key.toLowerCase()!=='k'||document.querySelector('dialog[open]'))return;
      event.preventDefault();
      dialog.current?.showModal();
      input.current?.focus();
    };
    const openFromHero=()=>{dialog.current?.showModal();input.current?.focus();};
    document.addEventListener('keydown',shortcut);
    window.addEventListener(HOME_SEARCH_EVENT,openFromHero);
    return()=>{document.removeEventListener('keydown',shortcut);window.removeEventListener(HOME_SEARCH_EVENT,openFromHero);};
  },[]);

  return <div className={styles.homeActions}>
    <div className={styles.findActions}>
      <button ref={showButton} type="button" onClick={()=>{dialog.current?.showModal();input.current?.focus();}}>
        <InterfaceIcon name="search"/><span>{text.search}</span><kbd>Ctrl / ⌘ K</kbd>
      </button>
      <button type="button" onClick={()=>{
        const item=items[Math.floor(Math.random()*items.length)];
        router.push(localizedSitePath(item.href,language));
      }}><InterfaceIcon name="shuffle"/>{text.random}</button>
    </div>
    <HomeIdeas/>
    <dialog ref={dialog} aria-labelledby="home-search-heading" className={styles.quickDialog}
      onClose={()=>{setQuery('');showButton.current?.focus();}}
      onKeyDown={event=>{
        const links=Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[data-search-item]'));
        const current=links.findIndex(link=>link===document.activeElement);
        if(event.key==='Enter'&&document.activeElement===input.current&&links[0]){
          event.preventDefault();links[0].click();
        }else if(event.key==='ArrowDown'&&links.length){
          event.preventDefault();links[Math.min(current+1,links.length-1)]?.focus();
        }else if(event.key==='ArrowUp'&&current>=0){
          event.preventDefault();if(current===0)input.current?.focus();else links[current-1]?.focus();
        }
      }}>
      <div className={styles.searchHeader}><h2 id="home-search-heading">{text.search}</h2><button type="button" onClick={()=>dialog.current?.close()} aria-label={text.close}>×</button></div>
      <input type="search" ref={input} value={query} aria-label={text.search} placeholder={text.placeholder} onChange={event=>setQuery(event.target.value)}/>
      {matches.length?<ul>{matches.map(item=><li key={item.href}>
        <Link data-search-item href={localizedSitePath(item.href,language)} prefetch={false} onClick={()=>dialog.current?.close()}>
          {item.title[language]} <span aria-hidden="true">↗</span>
        </Link>
      </li>)}</ul>:<p role="status">{text.empty}</p>}
    </dialog>
  </div>;
}
