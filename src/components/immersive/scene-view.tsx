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

let graphics: 'gpu' | 'software' | 'unavailable' | undefined;
function graphicsMode() {
  if (graphics) return graphics;
  try {
    const gl=document.createElement('canvas').getContext('webgl2');
    if (!gl) return graphics='unavailable';
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const renderer=info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return graphics=/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(renderer) ? 'software' : 'gpu';
  } catch {
    return graphics='unavailable';
  }
}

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
    const host=container.current;
    if(!host)return;
    const stage=host;
    const interactionZone=stage.parentElement ?? stage;
    let live=true, initialized=false, visible=false, requested=false;
    let stopSchedule=()=>{};
    let scene:ReturnType<typeof createScene>|undefined;
    function initialize(){
      if(!live||!visible||initialized)return;
      const mode=graphicsMode();
      if(mode==='unavailable'||(mode==='software'&&!requested))return;
      initialized=true;
      void import('./scene-renderer').then(({createScene})=>{
        if(!live)return;
        scene=createScene(stage,kind,values.current);
        scene.setVisible(visible);
        setReady(true);
      }).catch(()=>{});
    }
    function demand(){
      requested=true;
      initialize();
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      scene?.setVisible(visible);
      stopSchedule();
      if(!visible||initialized)return;
      if(typeof window.requestIdleCallback==='function'){
        const idle=window.requestIdleCallback(initialize);
        stopSchedule=()=>window.cancelIdleCallback(idle);
      }else{
        const timeout=window.setTimeout(initialize,150);
        stopSchedule=()=>window.clearTimeout(timeout);
      }
    },{threshold:.08});
    observer.observe(stage);
    interactionZone.addEventListener('pointerenter',demand);
    interactionZone.addEventListener('pointerdown',demand);
    interactionZone.addEventListener('focusin',demand);
    return()=>{
      live=false;stopSchedule();observer.disconnect();scene?.dispose();
      interactionZone.removeEventListener('pointerenter',demand);
      interactionZone.removeEventListener('pointerdown',demand);
      interactionZone.removeEventListener('focusin',demand);
    };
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
        <Link href={'/astro/signos/'+shown[0]} prefetch={false}>Ver signo <InterfaceIcon name="external"/></Link>
      </div>
    </div>}
    {mode&&<div className={styles.modeControls}>
      <div className={styles.modeButtons} role="group" aria-label={mode==='book'?'Navegar la agenda':'Seleccionar modo'}>
        {controls[mode].map((label,i)=><button key={label} type="button" aria-pressed={i===selection} onClick={()=>setSelection(i)}>{label}</button>)}
      </div>
      <Link href={actionUrls[mode][selection]} prefetch={false}>{actionText[mode]} <InterfaceIcon name="external"/></Link>
    </div>}
  </div>;
}
