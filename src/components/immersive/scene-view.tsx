'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { InterfaceIcon } from '@/components/interface/icon';
import { signs } from '@/lib/immersive/zodiac';
import type { InteractiveScene, SceneValues, createScene } from './scene-renderer';
import styles from './immersive.module.css';

const controls = {
  book: ['Portada','Abrir agenda','Pasar página'],
  converter: ['Imagen','PDF','Texto'],
  studio: ['Tarjeta','Póster','Álbum'],
};
const actionUrls = {
  book:['/shop/agenda-digital','/shop/agenda-digital','/shop/calendario-personalizado'],
  converter:['/tools/imagenes','/tools/pdf','/tools/texto'],
  studio:['/gifts/canvas','/tools/poster','/gifts/album'],
};
const actionText = {book:'Abrir producto',converter:'Usar herramienta',studio:'Abrir editor'};

function Fallback({ kind }: { kind: InteractiveScene }) {
  if (kind === 'wheel' || kind === 'zodiac') {
    return <div className={styles.fallbackWheel}>
      {signs.map((sign,i)=><span key={sign[0]} style={{
        insetInlineStart:(50 + Math.sin(i*Math.PI/6)*41)+'%',
        insetBlockStart:(50 - Math.cos(i*Math.PI/6)*41)+'%',
      }}>{sign[2]}</span>)}<i>✺</i>
    </div>;
  }
  return <div className={styles.fallbackObject} data-object={kind}><i/><i/><i/></div>;
}

export function SceneView({ kind, className }: { kind: InteractiveScene; className?: string }) {
  const container=useRef<HTMLDivElement>(null);
  const [ready,setReady]=useState(false);
  const [selection,setSelection]=useState(kind==='book'?1:0);
  const [hover,setHover]=useState(-1);
  const router=useRouter();
  const values=useRef<SceneValues>({selection,onHover:setHover,onOpen:()=>{}});
  useEffect(() => {
    values.current.selection=selection;
    values.current.onOpen=index=>router.push('/astro/signos/'+signs[index][0]);
  },[router,selection]);

  useEffect(()=>{
    const stage=container.current;
    if(!stage)return;
    let live=true, initialized=false, visible=false;
    let scene:ReturnType<typeof createScene>|undefined;
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      scene?.setVisible(visible);
      if(!visible||initialized)return;
      initialized=true;
      void import('./scene-renderer').then(({createScene})=>{
        if(!live)return;
        scene=createScene(stage,kind,values.current);
        scene.setVisible(visible);
        setReady(true);
      }).catch(()=>{});
    },{threshold:.08});
    observer.observe(stage);
    return()=>{live=false;observer.disconnect();scene?.dispose();};
  },[kind]);

  const mode=kind==='book'||kind==='converter'||kind==='studio'?kind:null;
  const shown=signs[hover>=0?hover:selection];
  return <div className={className} data-scene={kind}>
    <div ref={container} className={styles.stage} data-ready={ready} aria-hidden="true">
      <div className={styles.fallback}><Fallback kind={kind}/></div>
    </div>
    {kind==='zodiac'&&<div className={styles.zodiacControls}>
      <div className={styles.signButtons} role="group" aria-label="Elegir signo zodiacal">
        {signs.map((sign,i)=><button key={sign[0]} type="button" aria-label={sign[1]} title={sign[1]}
          aria-pressed={i===selection} onPointerEnter={()=>setHover(i)} onPointerLeave={()=>setHover(-1)} onClick={()=>setSelection(i)}>{sign[2]}</button>)}
      </div>
      <div className={styles.signInfo} aria-live="polite">
        <span><strong>{shown[1]}</strong><small>{shown[3]} · {shown[4]}</small></span>
        <Link href={'/astro/signos/'+shown[0]}>Ver signo <InterfaceIcon name="external"/></Link>
      </div>
    </div>}
    {mode&&<div className={styles.modeControls}>
      <div className={styles.modeButtons} role="group" aria-label={mode==='book'?'Navegar la agenda':'Seleccionar modo'}>
        {controls[mode].map((label,i)=><button key={label} type="button" aria-pressed={i===selection} onClick={()=>setSelection(i)}>{label}</button>)}
      </div>
      <Link href={actionUrls[mode][selection]}>{actionText[mode]} <InterfaceIcon name="external"/></Link>
    </div>}
  </div>;
}
