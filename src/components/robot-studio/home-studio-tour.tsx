'use client';

import Link from 'next/link';
import {useRef,useState,type ReactNode} from 'react';
import {motion,useMotionValueEvent,useReducedMotion,useScroll,useSpring,useTransform} from 'framer-motion';
import {InterfaceIcon} from '@/components/interface/icon';
import {StudioSceneView} from './studio-scene';
import styles from './home-studio-tour.module.css';

const chapters = [
  {
    id:'archivos', scene:'tools', pose:'type', icon:'file', title:'Mesa de archivos',
    description:'Convierte imágenes, PDF y clips en tu dispositivo.',
    href:'/tools', label:'Abrir herramientas',
  },
  {
    id:'creacion', scene:'design', pose:'point', icon:'canvas', title:'Mesa creativa',
    description:'Diseña una tarjeta o prepara un regalo digital.',
    href:'/gifts/canvas', label:'Abrir Canvas',
  },
  {
    id:'vista-general', scene:'rooms', pose:'wave', icon:'orbit', title:'Estudio completo',
    description:'Explora las mesas del estudio y personaliza tu dragón.',
    href:'/estudio', label:'Entrar al estudio',
  },
] as const;

export function HomeStudioAtmosphere({children}:{children:ReactNode}){
  const surface=useRef<HTMLDivElement>(null);
  const reduced=useReducedMotion();
  const x=useSpring(0,{stiffness:110,damping:24});
  const y=useSpring(0,{stiffness:110,damping:24});
  const {scrollYProgress}=useScroll({target:surface,offset:['start start','end start']});
  const drift=useTransform(scrollYProgress,[0,1],[0,44]);
  return <div ref={surface} className={styles.atmosphere} aria-hidden="true"
    onPointerMove={event=>{
      if(reduced||event.pointerType!=='mouse')return;
      const rect=event.currentTarget.getBoundingClientRect();
      x.set((event.clientX-rect.left-rect.width/2)*.016);
      y.set((event.clientY-rect.top-rect.height/2)*.018);
    }}
    onPointerLeave={()=>{x.set(0);y.set(0);}}>
    <motion.div className={styles.drift} style={reduced?undefined:{y:drift}}>
      <motion.div className={styles.pan} style={reduced?undefined:{x,y}}>{children}</motion.div>
    </motion.div>
    <span className={styles.stars}/>
  </div>;
}

export function HomeStudioTour(){
  const steps=useRef<HTMLOListElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const [active,setActive]=useState(0);
  const reduced=useReducedMotion();
  const {scrollY,scrollYProgress}=useScroll({target:steps,offset:['start 0.6','end 0.6']});
  const chapter=chapters[active];

  function readingLine(){
    const panel=stage.current;
    if(!panel)return 0;
    const mobile=window.matchMedia('(max-width: 760px)').matches;
    const top=Number.parseFloat(getComputedStyle(panel).top)||0;
    return top+(mobile?panel.offsetHeight+42:panel.offsetHeight*.5);
  }

  function scrollChapter(index:number){
    const target=steps.current?.children.item(index);
    if(!target)return;
    const rect=target.getBoundingClientRect();
    setActive(index);
    window.scrollTo({
      top:window.scrollY+rect.top+rect.height*.38-readingLine(),
      behavior:reduced?'instant':'smooth',
    });
  }

  useMotionValueEvent(scrollY,'change',()=>{
    if(!steps.current)return;
    const guide=readingLine();
    const next=Array.from(steps.current.children).findLastIndex(step=>step.getBoundingClientRect().top<=guide);
    setActive(Math.max(0,next));
  });

  return <section id="recorrido" className={styles.tour} aria-labelledby="tour-title" data-home-studio-tour data-chapter={chapter.id} lang="es">
    <header className={styles.heading}>
      <div>
        <h2 id="tour-title">Recorre el estudio</h2>
        <p>Desplázate para cambiar de escena o elige una estación.</p>
      </div>
      <Link href="/estudio" prefetch={false}>Ver el estudio completo <InterfaceIcon name="right"/></Link>
    </header>
    <div className={styles.layout}>
      <div className={styles.stage} ref={stage}>
        <div className={styles.spatial} data-tour-stage>
          <StudioSceneView scene={chapter.scene} pose={chapter.pose} tourProgress={scrollYProgress}/>
          <span className={styles.stageLabel} aria-hidden="true"><i/>{chapter.title}</span>
        </div>
        <motion.div className={styles.progress} style={{scaleX:scrollYProgress}} aria-hidden="true"/>
      </div>
      <ol className={styles.steps} ref={steps} aria-label="Estaciones del estudio">
        {chapters.map((item,index)=><li key={item.id}>
          <article className={styles.step} id={'estudio-'+item.id} data-active={index===active}>
            <button type="button" onClick={()=>scrollChapter(index)} aria-pressed={index===active}>
              <InterfaceIcon name={item.icon}/><span>{item.title}</span>
              <InterfaceIcon name="right"/>
            </button>
            <p>{item.description}</p>
            <Link href={item.href} prefetch={false}>{item.label} <InterfaceIcon name="right"/></Link>
          </article>
        </li>)}
      </ol>
    </div>
  </section>;
}
