'use client';

import {useEffect,useRef,useState,type PointerEvent} from 'react';
import Image from 'next/image';
import type {createLiquidScene} from './liquid-renderer';
import styles from './liquid-home.module.css';
import {directedProgress,mountDirectedMedia,type DirectedMedia} from '../brand-media/directed-media';

const labels=['Metal líquido','Llama CitaFuego','Formación de la llama','Astrología y herramientas','Tu espacio personal'];
const boundaries=[0,.17,.34,.54,.86];
const ease=(value:number,start:number,end:number)=>{
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
};

type Controller={seek:(value:number)=>void;toggle:()=>void;reset:()=>void;enable3d:()=>void};

function acceleratedGraphics(){
  const context=document.createElement('canvas').getContext('webgl2');
  if(!context)return false;
  const debug=context.getExtension('WEBGL_debug_renderer_info');
  const name=debug?String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
  context.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(name);
}

export function LiquidStage({media}:{media?:DirectedMedia}){
  const stage=useRef<HTMLDivElement>(null);
  const graphics=useRef<HTMLDivElement>(null);
  const rendered=useRef<HTMLDivElement>(null);
  const progress=useRef<HTMLInputElement>(null);
  const commands=useRef<Controller|null>(null);
  const tilt=useRef({x:0,y:0});
  const [ready,setReady]=useState(false);
  const [phase,setPhase]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [engine,setEngine]=useState(false);
  const [loading,setLoading]=useState(false);
  const [mediaReady,setMediaReady]=useState(false);

  useEffect(()=>{
    const host=stage.current;
    const surface=graphics.current;
    if(!host||!surface)return;
    const alternate=media&&rendered.current ? mountDirectedMedia(rendered.current,media,setMediaReady) : null;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const desktop=matchMedia('(min-width: 800px)');
    const state={progress:reduced.matches?1:0,explosion:0};
    let displayed=-1,frame=0,last=0,sceneTime=0,visible=false,alive=true,requested=false;
    let initialized=false,graphicsChecked=false,interacted=false,resumeWhenVisible=false,firstFrame=true;
    let painted: {progress:number;explosion:number;x:number;y:number;width:number;height:number}|undefined;
    let pendingPlay=false;
    let animation:{pause:()=>unknown;play:()=>unknown;restart:()=>unknown;progress:(n:number)=>unknown;kill:()=>void}|undefined;
    let scroll:{kill:()=>void}|undefined;
    let scene:ReturnType<typeof createLiquidScene>|undefined;

    function paint(){
      const value=state.progress;
      if(media)alternate?.seek(directedProgress(media,value,state.explosion));
      const next=value>=boundaries[4]?4:value>=boundaries[3]?3:value>=boundaries[2]?2:value>=boundaries[1]?1:0;
      if(next!==displayed){displayed=next;setPhase(next);}
      if(progress.current)progress.current.value=String(Math.round(value*100));
      const gather=ease(value,0,.38), grow=ease(value,.23,.58), orbit=ease(value,.43,.68);
      const assemble=ease(value,.54,.96);
      host!.style.setProperty('--gather',String(gather));
      host!.style.setProperty('--grow',String(grow));
      host!.style.setProperty('--orbit',String(orbit));
      host!.style.setProperty('--assemble',String(assemble));
      host!.style.setProperty('--explode',String(state.explosion));
    }

    function enable3d(){
      if(!desktop.matches||reduced.matches||requested)return;
      requested=true;setLoading(true);
      void import('./liquid-renderer').then(({createLiquidScene})=>{
        if(!alive)return;
        scene=createLiquidScene(surface!);
        firstFrame=true;painted=undefined;
        if(visible){cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(render);}
      }).catch(()=>{requested=false;}).finally(()=>{if(alive)setLoading(false);});
    }

    function render(now:number){
      if(!alive||!visible||!scene)return;
      frame=requestAnimationFrame(render);
      if(scene&&now-last>=32){
        const elapsed=Math.min(.05,Math.max(0,(now-last)*.001));
        last=now;
        if(playingState&&!reduced.matches)sceneTime+=elapsed;
        const next={progress:state.progress,explosion:state.explosion,...tilt.current,width:surface!.clientWidth,height:surface!.clientHeight};
        if(next.width<1||next.height<1)return;
        const changed=!painted||Object.entries(next).some(([k,v])=>v!==painted![k as keyof typeof next]);
        if(!playingState&&!changed&&!firstFrame)return;
        scene.draw({time:sceneTime,progress:next.progress,explosion:next.explosion,x:next.x,y:next.y});
        painted=next;
        if(firstFrame){firstFrame=false;setEngine(true);}
      }
    }

    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      cancelAnimationFrame(frame);
      if(visible){
        last=performance.now();frame=requestAnimationFrame(render);initialize();
        if(!graphicsChecked&&desktop.matches&&!reduced.matches&&!media){graphicsChecked=true;try{if(acceleratedGraphics())enable3d();}catch{}}
        if(resumeWhenVisible&&!interacted&&animation){animation.play();playingState=true;setPlaying(true);resumeWhenVisible=false;}
      }else if(animation&&playingState){resumeWhenVisible=!interacted;animation.pause();playingState=false;setPlaying(false);}
    });
    observer.observe(host);
    paint();

    commands.current={
      seek(value){
        interacted=true;resumeWhenVisible=false;pendingPlay=false;animation?.pause();
        animation?.progress(value);playingState=false;
        state.progress=value;state.explosion=0;paint();setPlaying(false);
      },
      toggle(){
        interacted=true;resumeWhenVisible=false;
        if(!animation){pendingPlay=true;initialize();return;}
        if(playingState){
          animation.pause();playingState=false;setPlaying(false);
        }else{
          state.explosion=0;
          if(state.progress>=.999)animation.restart();
          else animation.play();
          playingState=true;setPlaying(true);
        }
      },
      reset(){
        interacted=true;resumeWhenVisible=false;sceneTime=0;
        state.explosion=0;
        if(reduced.matches){state.progress=1;paint();return;}
        if(!animation){state.progress=0;pendingPlay=true;paint();initialize();return;}
        animation.restart();playingState=true;setPlaying(true);
      },
      enable3d,
    };
    let playingState=false;
    setReady(true);

    function initialize(){
    if(initialized||!alive)return;
    initialized=true;
    void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
      if(!alive)return;
      gsap.registerPlugin(ScrollTrigger);
      const requestedProgress=state.progress;
      animation=gsap.fromTo(state,{progress:0},{progress:1,duration:13.5,ease:'none',paused:true,onUpdate:paint,onComplete:()=>{
        playingState=false;setPlaying(false);
      }});
      animation.progress(requestedProgress);
      if(visible&&(!interacted||pendingPlay)&&!reduced.matches){pendingPlay=false;animation.play();playingState=true;setPlaying(true);}
      scroll=ScrollTrigger.create({
        trigger:host!.closest('[data-liquid-hero]')??host!,
        start:'top top+=68',end:'bottom top+=110',
        onUpdate(trigger){
          if(reduced.matches)return;
          // Scroll reveals the sequence and then spreads the assembled modules.
          const scrollValue=Math.min(1,Math.max(0,trigger.progress));
          if(trigger.progress>.035||trigger.direction<0){
            if(playingState){animation?.pause();playingState=false;setPlaying(false);}
            state.progress=ease(scrollValue,.035,.72);
          }
          state.explosion=ease(scrollValue,.72,1);
          paint();
        },
      });
    }).catch(()=>{if(alive){state.progress=1;paint();}});
    }
    const onReduce=()=>{
      if(!reduced.matches)return;
      animation?.pause();
      state.progress=1;state.explosion=0;playingState=false;setPlaying(false);paint();
    };
    reduced.addEventListener('change',onReduce);

    return()=>{
      alive=false;commands.current=null;cancelAnimationFrame(frame);
      reduced.removeEventListener('change',onReduce);observer.disconnect();
      animation?.kill();scroll?.kill();scene?.dispose();alternate?.dispose();
    };
  },[media]);

  function pointer(event:PointerEvent<HTMLDivElement>){
    if(event.pointerType!=='mouse')return;
    const box=event.currentTarget.getBoundingClientRect();
    tilt.current={x:(event.clientX-box.left)/box.width-.5,y:(event.clientY-box.top)/box.height-.5};
  }

  return <div className={styles.visual} ref={stage} data-liquid-stage data-3d={engine} data-rendered={mediaReady} data-phase={phase}>
    <div className={styles.artwork} onPointerMove={pointer} onPointerLeave={()=>{tilt.current={x:0,y:0};}}>
      <div className={styles.surface} aria-hidden="true"/>
      <div className={styles.fallback} aria-hidden="true">
        <div className={styles.mercury}/><div className={styles.flame}/><div className={styles.orbit}/>
        <div className={styles.poster}><Image src="/images/liquid-profile.webp" alt="" fill loading="lazy" fetchPriority="low" unoptimized/></div>
        <div className={styles.fragments}><i/><i/><i/><i/></div>
      </div>
      <div ref={graphics} className={styles.graphics} aria-hidden="true"/>
      <div ref={rendered} className={styles.rendered} aria-hidden="true"/>
    </div>
    <div className={styles.player}>
      <button className={styles.playback} type="button" disabled={!ready} onClick={()=>commands.current?.toggle()} aria-label={playing?'Pausar animación':'Reproducir animación'}>{playing?'Ⅱ':'▶︎'}</button>
      <button className={styles.playback} type="button" disabled={!ready} onClick={()=>commands.current?.reset()} aria-label="Reiniciar animación">↺</button>
      <label>
        <span className={styles.visuallyHidden}>Progreso de la presentación</span>
        <input ref={progress} type="range" min="0" max="100" defaultValue="0" disabled={!ready} onChange={event=>commands.current?.seek(Number(event.target.value)/100)}/>
      </label>
      <span className={styles.phase}>{labels[phase]}</span>
      {!engine&&!mediaReady&&<button className={styles.enable} type="button" disabled={!ready||loading} onClick={()=>commands.current?.enable3d()} aria-label="Activar vista 3D">{loading?'…':'3D'}</button>}
    </div>
  </div>;
}
