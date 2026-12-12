'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect,useRef,useState } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { compactHomeCopy as copy } from '@/lib/home-feature-copy';
import { localizedSitePath,type SiteTranslation } from '@/lib/site-language';
import { HomeIdeas } from './home-ideas';
import styles from './interactions.module.css';

const items:{title:SiteTranslation;href:string;key:string}[]=[
  {title:{es:'Descargar TikTok',en:'Download TikTok',pt:'Baixar TikTok',zh:'TikTok 下载'},href:'/tools/tiktok',key:'mp4 mp3 fotos tiktok 抖音 下载'},
  {title:{es:'Unir o convertir PDF',en:'Merge or convert PDF',pt:'Juntar ou converter PDF',zh:'合并或转换 PDF'},href:'/tools/pdf',key:'pdf unir convertir word merge split 合并 拆分'},
  {title:{es:'Convertir imágenes',en:'Convert images',pt:'Converter imagens',zh:'图片格式转换'},href:'/tools/imagenes',key:'png webp jpg svg resize compress 图片 压缩'},
  {title:{es:'Convertir audio y video',en:'Convert audio and video',pt:'Converter áudio e vídeo',zh:'音视频转换'},href:'/tools/multimedia',key:'audio mp4 mp3 gif wav ogg encode 视频 音频'},
  {title:{es:'Convertir texto y datos',en:'Convert text and data',pt:'Converter texto e dados',zh:'文本和数据转换'},href:'/tools/texto',key:'csv json yaml xml markdown base64 数据'},
  {title:{es:'Crear un QR',en:'Create a QR code',pt:'Criar QR',zh:'生成二维码'},href:'/tools/generador-qr',key:'qr wifi generador 二维码'},
  {title:{es:'Calcular mi carta astral',en:'Calculate my birth chart',pt:'Calcular meu mapa astral',zh:'计算本命星盘'},href:'/astro/carta-natal',key:'astro carta nacimiento birth chart 星座 星盘'},
  {title:{es:'Horóscopo de hoy',en:'Today’s horoscope',pt:'Horóscopo de hoje',zh:'今日运势'},href:'/astro/horoscopo-hoy',key:'hoy signos 今日 星座'},
  {title:{es:'I Ching',en:'I Ching',pt:'I Ching',zh:'易经与占卜'},href:'/astro/iching',key:'iching oraculo 易经 算卦 占卜'},
  {title:{es:'Diseñar una tarjeta',en:'Design a card',pt:'Criar um cartão',zh:'设计贺卡'},href:'/gifts/canvas',key:'regalo tarjeta canvas greeting 贺卡 礼物'},
  {title:{es:'Conquistar territorio',en:'Claim territory',pt:'Conquistar território',zh:'多人占地盘'},href:'/fitness/territorio',key:'fitness correr gps bicicleta running 骑行 跑步 走路'},
  {title:copy.products,href:'/shop',key:'agenda calendario pdf planner 日程 日历'},
  {title:copy.ai,href:'/ai',key:'video fotos oficina inteligencia ai 图片 免费视频'},
  {title:copy.github,href:'/github-projects',key:'tendencias github semanal mensual proyectos 热门'},
];

const ui={
  es:{search:'Buscar una herramienta',random:'Sorpréndeme',placeholder:'Prueba PDF, TikTok o carta astral',empty:'No hay resultados.',close:'Cerrar búsqueda',open:'Abrir enlace'},
  en:{search:'Find a tool',random:'Surprise me',placeholder:'Try PDF, TikTok or birth chart',empty:'No results.',close:'Close search',open:'Open link'},
  pt:{search:'Buscar uma ferramenta',random:'Surpreenda-me',placeholder:'Experimente PDF, TikTok ou mapa astral',empty:'Sem resultados.',close:'Fechar busca',open:'Abrir link'},
  zh:{search:'快速查找工具',random:'随机探索',placeholder:'试试 PDF、TikTok 或星盘',empty:'没有匹配结果。',close:'关闭搜索',open:'打开链接'},
};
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
    document.addEventListener('keydown',shortcut);
    return()=>document.removeEventListener('keydown',shortcut);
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
