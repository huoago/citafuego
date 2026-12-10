'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useReducedMotion,useScroll,type MotionValue} from 'framer-motion';
import {robots,type RobotAppearance,type RobotPose,type StudioScene} from './studio-content';
import styles from './studio.module.css';

const StudioWorld=dynamic(()=>import('./studio-world').then(module=>module.StudioWorld),{ssr:false});
let gpuAvailable:boolean|undefined;
function shouldAutoload(){
  if(gpuAvailable!==undefined)return gpuAvailable;
  try{
    const gl=document.createElement('canvas').getContext('webgl2');
    if(!gl)return gpuAvailable=false;
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const engine=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return gpuAvailable=!/swiftshader|llvmpipe|software|softpipe/i.test(engine);
  }catch{
    return gpuAvailable=false;
  }
}

export function FlamePortrait({color,eyes='calm',finish='gloss',pose='idle'}:{color:string;eyes?:RobotAppearance['eyes'];finish?:RobotAppearance['finish'];pose?:RobotPose}){
  return <div className={styles.portrait} data-eyes={eyes} data-finish={finish} data-pose={pose} style={{'--flame':color} as CSSProperties} aria-hidden="true">
    <div className={styles.portraitGlow}/>
    <div className={styles.flameBody}><b/></div>
    <i className={styles.flameHand}/><i className={styles.flameHand}/>
    <div className={styles.flameHead}/>
    <div className={styles.face}><i/><i/><b/><span/><span/></div>
    <div className={styles.flameFeet}><i/><i/></div>
  </div>;
}

export function StudioSceneView({scene,appearance,pose='idle',selected,tourProgress}:{scene:StudioScene;appearance?:RobotAppearance;pose?:RobotPose;selected?:number;tourProgress?:MotionValue<number>}){
  const target=useRef<HTMLDivElement>(null);
  const [onscreen,setOnscreen]=useState(false);
  const [requested,setRequested]=useState(false);
  const [supported,setSupported]=useState(true);
  const reduced=useReducedMotion();
  const {scrollYProgress}=useScroll({target,offset:['start end','end start']});

  useEffect(()=>{
    const element=target.current;
    if(!element)return;
    let timer=0;
    const observer=new IntersectionObserver(([entry])=>{
      window.clearTimeout(timer);
      setOnscreen(entry.isIntersecting);
      if(entry.isIntersecting&&!reduced){
        timer=window.setTimeout(()=>{
          if(window.matchMedia('(min-width: 850px)').matches&&shouldAutoload())setRequested(true);
        },750);
      }
    },{threshold:.06});
    observer.observe(element);
    return()=>{observer.disconnect();window.clearTimeout(timer);};
  },[reduced]);

  function turnOn(){
    const context=document.createElement('canvas').getContext('webgl2');
    if(!context){setSupported(false);return;}
    context.getExtension('WEBGL_lose_context')?.loseContext();
    setRequested(true);
  }
  const tone=appearance?.color??robots[scene==='search'?4:scene==='design'?3:0].color;
  const show=onscreen&&requested;
  const repeated=scene==='team'?robots:scene==='cta'?[robots[0],robots[5]]:scene==='together'?[robots[1],robots[3]]:tourProgress&&scene==='rooms'?[robots[0],robots[1],robots[4],robots[5]]:null;
  return <div className={styles.viewport} ref={target} data-studio-scene={scene} data-render={show?'webgl':'preview'}>
    {scene==='hero'?<Image className={styles.heroArtwork} src="/images/studio-flames.webp" alt=""
      fill preload unoptimized/>:repeated?<div className={styles.portraitRow}>
      {repeated.map(robot=><FlamePortrait key={robot.name} color={robot.color} pose={pose}/>)}
    </div>:<div className={styles.fallbackPortrait}>
      <FlamePortrait color={tone} eyes={appearance?.eyes} finish={appearance?.finish} pose={pose}/>
    </div>}
    {show&&<StudioWorld scene={scene} appearance={appearance} pose={pose} selected={selected} progress={tourProgress??scrollYProgress} tour={!!tourProgress}/>}
    {(scene==='hero'||scene==='customize'||tourProgress)&&!requested&&!reduced&&<button type="button" className={styles.renderButton} onClick={turnOn} disabled={!supported}>
      {supported?'Activar 3D':'Vista 2D'}
    </button>}
  </div>;
}
