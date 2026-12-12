'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SiteText,useSiteLanguage } from '@/components/site-language';
import { compactHomeCopy as copy } from '@/lib/home-feature-copy';
import { localizedSitePath } from '@/lib/site-language';
import styles from './interactions.module.css';

const mascots=[
  {name:'Brasa',href:'/tools',label:copy.tools,x:11.1,color:'#ffc06d',detail:{es:'Convierte archivos, genera QR y descarga publicaciones de TikTok.',en:'Convert files, create QR codes and download TikTok posts.',pt:'Converta arquivos, crie códigos QR e baixe publicações do TikTok.',zh:'转换文件、生成二维码，也能下载公开 TikTok 内容。'}},
  {name:'Luma',href:'/shop',label:copy.products,x:26.5,color:'#e9e5ff',detail:{es:'Agendas, calendarios e informes digitales.',en:'Digital planners, calendars and reports.',pt:'Agendas, calendários e relatórios digitais.',zh:'探索数字日程本、定制日历和报告。'}},
  {name:'Nox',href:'/ai',label:copy.ai,x:41.8,color:'#cfc9de',detail:{es:'Encuentra herramientas de IA para escribir, crear imágenes y producir video.',en:'Find AI tools for writing, images and video.',pt:'Encontre ferramentas de IA para texto, imagens e vídeo.',zh:'查找写作、图片生成和视频制作的免费 AI 工具。'}},
  {name:'Onda',href:'/tools/pdf',label:{es:'Archivos y PDF',en:'Files and PDF',pt:'Arquivos e PDF',zh:'文件与 PDF'},x:57.5,color:'#83dcff',detail:{es:'Une, divide y convierte PDF en tu navegador.',en:'Merge, split and convert PDFs in your browser.',pt:'Junte, divida e converta PDF no navegador.',zh:'直接在浏览器中合并、拆分和转换 PDF。'}},
  {name:'Cereza',href:'/gifts',label:copy.gifts,x:73,color:'#ffadb7',detail:{es:'Diseña tarjetas, álbumes y sorpresas para compartir.',en:'Design cards, albums and surprises to share.',pt:'Crie cartões, álbuns e surpresas para compartilhar.',zh:'制作可分享的贺卡、相册和数字惊喜。'}},
  {name:'Vela',href:'/astro',label:copy.astro,x:88.5,color:'#dcbaff',detail:{es:'Explora cartas natales, horóscopos e I Ching.',en:'Explore birth charts, horoscopes and I Ching.',pt:'Explore mapas astrais, horóscopos e I Ching.',zh:'查看星盘、运势与易经内容。'}},
] as const;

const openCopy={es:'Abrir módulo',en:'Open section',pt:'Abrir seção',zh:'打开模块'};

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

  return <div className={styles.artSpace}>
    {mascots.map((mascot,index)=>{
      const open=active===index;
      const id='mascot-preview-'+mascot.name.toLowerCase();
      return <div key={mascot.name} className={styles.hotspot} data-mascot={mascot.name} data-highlight={open}
        style={{left:mascot.x+'%',color:mascot.color}}
        onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(index);}}
        onPointerLeave={()=>setHovered(value=>value===index?null:value)}
        onFocus={event=>{if(event.target instanceof HTMLElement&&event.target.matches(':focus-visible'))setFocused(index);}}
        onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(value=>value===index?null:value);}}>
        <button type="button" aria-label={mascot.name+' · '+mascot.label[language]} aria-expanded={open} aria-controls={id}
          onClick={()=>setPinned(value=>value===index?null:index)}><span aria-hidden="true">+</span></button>
        <div className={styles.mascotTip} id={id} hidden={!open}>
          <strong><SiteText copy={mascot.label}/></strong>
          <p><SiteText copy={mascot.detail}/></p>
          <Link href={localizedSitePath(mascot.href,language)} prefetch={false}><SiteText copy={openCopy}/> <span aria-hidden="true">↗</span></Link>
        </div>
      </div>;
    })}
  </div>;
}
