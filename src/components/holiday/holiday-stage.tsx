'use client';

import {useEffect,useRef,useState,type PointerEvent} from 'react';
import Image from 'next/image';
import {createHolidayScene} from './holiday-renderer';
import {clamp,holidayDuration,holidayStage,holidayStages} from './holiday-timeline';
import {mountDirectedMedia,type DirectedMedia} from '../brand-media/directed-media';
import styles from './holiday.module.css';

type Display={seconds:number;phase:number;playing:boolean;scrolling:boolean};
const initial:Display={seconds:0,phase:0,playing:false,scrolling:false};
type Controls={
  seek:(seconds:number,play?:boolean)=>void;
  play:()=>void;
  scroll:()=>void;
};

export function HolidayStage({media}:{media?:DirectedMedia}){
  const stage=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const mediaHost=useRef<HTMLDivElement>(null);
  const commands=useRef<Controls|null>(null);
  const pointer=useRef({x:0,y:0});
  const [display,setDisplay]=useState(initial);
  const [ready,setReady]=useState(false);
  const [mediaReady,setMediaReady]=useState(false);

  useEffect(()=>{
    const area=stage.current, drawing=canvas.current;
    if(!area||!drawing)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const scene=createHolidayScene(drawing);
    let showingMedia=false;
    const alternate=media&&mediaHost.current ? mountDirectedMedia(mediaHost.current,media,visible=>{
      showingMedia=visible;setMediaReady(visible);
    }) : null;
    let seconds=reduced.matches?holidayDuration:0,playing=!reduced.matches,scrolling=false,visible=false;
    let dirty=true;
    let offset=0,last=0,frame=0,lastPaint=0,phase=-1,displayTime=-1,pending=true,x=0,y=0;
    let active=true;

    const paint=()=>{
      const index=Math.max(0,holidayStage(seconds));
      const rounded=Math.round(seconds*10)/10;
      if(index!==phase||rounded!==displayTime||pending){
        phase=index;displayTime=rounded;pending=false;
        setDisplay({seconds:rounded,phase,playing,scrolling});
      }
      alternate?.seek(seconds/holidayDuration);
      if(!showingMedia)scene?.draw({seconds,ambient:reduced.matches?0:offset,pointerX:x,pointerY:y});
    };
    function schedule(){
      if(active&&visible&&!frame)frame=requestAnimationFrame(run);
    }
    function run(now:number){
      frame=0;
      if(!active||!visible)return;
      const elapsed=last?Math.max(0,(now-last)/1000):0;
      last=now;
      if(playing){
        seconds=Math.min(holidayDuration,seconds+elapsed);
        if(seconds===holidayDuration){playing=false;pending=true;dirty=true;}
      }
      if(playing&&!reduced.matches)offset+=Math.min(elapsed,.1);
      const moving=!reduced.matches&&playing;
      if(moving){x+=(pointer.current.x-x)*.085;y+=(pointer.current.y-y)*.085;}
      if((moving||pending||dirty||playing)&&now-lastPaint>27){lastPaint=now;dirty=false;paint();}
      if(playing||pending||dirty)schedule();
    }
    function onScroll(){
      if(!scrolling||!area)return;
      const box=area.getBoundingClientRect();
      const viewport=Math.min(window.innerHeight,box.height);
      seconds=holidayDuration*clamp((viewport*.18-box.top)/(viewport*.90));
      if(visible)paint();
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      last=0;
      if(!visible){cancelAnimationFrame(frame);frame=0;}
      else{paint();schedule();}
    },{threshold:.04});
    observer.observe(area);
    const resize=new ResizeObserver(([entry])=>{
      scene?.resize(entry.contentRect.width,entry.contentRect.height);
      dirty=true;if(visible){paint();schedule();}
    });
    resize.observe(drawing);
    commands.current={
      seek(value,restart=false){
        scrolling=false;seconds=value;playing=restart&&!reduced.matches;
        pending=true;last=0;paint();schedule();
      },
      play(){
        scrolling=false;
        if(seconds>=holidayDuration-.001){seconds=0;playing=true;}
        else playing=!playing;
        last=0;pending=true;paint();schedule();
      },
      scroll(){
        scrolling=!scrolling;playing=false;
        pending=true;
        if(scrolling)onScroll();
        paint();schedule();
      },
    };
    function motion(){
      if(!reduced.matches)return;
      playing=false;scrolling=false;seconds=holidayDuration;pending=true;paint();
    }
    window.addEventListener('scroll',onScroll,{passive:true});
    reduced.addEventListener('change',motion);
    setReady(true);
    paint();
    return()=>{
      active=false;commands.current=null;cancelAnimationFrame(frame);
      window.removeEventListener('scroll',onScroll);
      reduced.removeEventListener('change',motion);
      observer.disconnect();resize.disconnect();alternate?.dispose();
    };
  },[media]);

  function follow(event:PointerEvent<HTMLDivElement>){
    if(event.pointerType!=='mouse')return;
    const box=event.currentTarget.getBoundingClientRect();
    pointer.current={x:(event.clientX-box.left)/box.width-.5,y:(event.clientY-box.top)/box.height-.5};
  }
  const active=holidayStages[display.phase];

  return <div className={styles.exhibit} data-holiday-stage={display.phase}>
    <div ref={stage} className={styles.stage} onPointerMove={follow} onPointerLeave={()=>{pointer.current={x:0,y:0};}}>
      <Image className={styles.sky} src="/images/holiday-nocturne.webp" fill unoptimized priority alt="" />
      <canvas className={styles.canvas} ref={canvas} aria-hidden="true" />
      <div ref={mediaHost} className={styles.rendered} data-ready={mediaReady} aria-hidden="true" />
      <aside className={styles.hud} aria-label="Estado de la animación">
        <div><span>citafuego-xmas.js</span><time>{display.seconds.toFixed(1)} s</time></div>
        <ol>{holidayStages.map((step,index)=><li key={step.code} data-current={index===display.phase}>{step.code}</li>)}</ol>
      </aside>
      {display.phase<2&&<button type="button" className={styles.giftButton} disabled={!ready}
        onClick={()=>commands.current?.seek(3.2,true)}>Abrir regalo <span aria-hidden="true">↗</span></button>}
    </div>
    <div className={styles.controls}>
      <div className="cf:flex cf:flex-wrap cf:items-center cf:gap-2">
        <button type="button" disabled={!ready} onClick={()=>commands.current?.play()} className={styles.control}
          aria-label={display.playing?'Pausar Navidad':'Reproducir Navidad'}>{display.playing?'Ⅱ':'▶︎'}</button>
        <button type="button" disabled={!ready} onClick={()=>commands.current?.seek(0,true)} className={styles.control}
          aria-label="Reiniciar Navidad">↺</button>
        <input className={styles.slider} aria-label="Tiempo de la animación navideña" type="range" min={0} max={holidayDuration} step={.1}
          value={display.seconds} aria-valuetext={display.seconds.toFixed(1)+' s · '+active.title} disabled={!ready}
          onChange={event=>commands.current?.seek(Number(event.target.value))}/>
        <button type="button" aria-pressed={display.scrolling} disabled={!ready} onClick={()=>commands.current?.scroll()}
          className={styles.scrollButton}>Seguir desplazamiento</button>
      </div>
      <div className={styles.steps} role="group" aria-label="Escenas de Navidad">
        {holidayStages.map((step,index)=><button key={step.code} type="button" disabled={!ready} aria-pressed={display.phase===index}
          onClick={()=>commands.current?.seek(step.preview)}>{step.title}</button>)}
      </div>
      <p className={styles.description} aria-live={display.playing?'off':'polite'}>{active.detail}</p>
    </div>
  </div>;
}
