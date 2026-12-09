'use client';

import { useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { InterfaceIcon } from '@/components/interface/icon';
import { scenes, type SceneItem, type SceneKind } from './scene-catalog';
import styles from './spatial-stage.module.css';

type Pose = { yaw:number; pitch:number; scale:number };
const neutral: Pose={yaw:0,pitch:0,scale:1};
const limit=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const subscribeToClient=()=>()=>{};

function Orbit({items,selection,select}:{items:SceneItem[];selection:number;select:(index:number)=>void}) {
  return <div className={styles.orbit}>
    <div className={styles.celestialCore} aria-hidden="true"><span>✺</span></div>
    {items.map((item,i)=>{
      const angle=i*2*Math.PI/items.length;
      return <button key={item.name} type="button" className={styles.orbitPin}
        style={{'--left':(50+39*Math.sin(angle))+'%','--top':(50-39*Math.cos(angle))+'%'} as CSSProperties}
        aria-label={'Seleccionar '+item.name} aria-pressed={selection===i} onClick={()=>select(i)} title={item.name}>
        <span aria-hidden="true">{item.mark}{'\uFE0E'}</span>
      </button>;
    })}
  </div>;
}

function Crystal({items,selection,select}:{items:SceneItem[];selection:number;select:(index:number)=>void}) {
  return <div className={styles.crystal} style={{'--gem':items[selection].color} as CSSProperties}>
    <div className={styles.crystalShape} aria-hidden="true"><i/><i/><i/><i/><b>{items[selection].mark}</b></div>
    {items.map((item,i)=><button key={item.name} type="button" className={styles.crystalPin} aria-label={'Seleccionar '+item.name}
      aria-pressed={selection===i} onClick={()=>select(i)} title={item.name}
      style={{'--left':(50+43*Math.sin(i*2*Math.PI/items.length))+'%','--top':(50-41*Math.cos(i*2*Math.PI/items.length))+'%'} as CSSProperties}>
      <span aria-hidden="true">{item.mark}</span>
    </button>)}
  </div>;
}

function Planner({page,advance}:{page:number;advance:()=>void}) {
  return <button className={styles.planner} type="button" data-page={page} onClick={advance}
    aria-label={page===0?'Abrir la agenda en escena':page===1?'Pasar la página en escena':'Cerrar la agenda en escena'}>
    <span aria-hidden="true" className={styles.plannerUnder}>
      <span><small>CITAFUEGO</small><strong>{page===2?'Calendario':'Agenda'}</strong><i/></span>
      <span><small>{page===2?'VISTA MENSUAL':'PLAN SEMANAL'}</small><i/></span>
    </span>
    <span className={styles.sheet} aria-hidden="true"><span><b>✶</b> Agenda <small>CITAFUEGO</small></span><span><b>Notas</b><i/></span></span>
  </button>;
}

function Console({items,selection,select}:{items:SceneItem[];selection:number;select:(index:number)=>void}) {
  const item=items[selection];
  return <div className={styles.device} style={{'--signal':item.color} as CSSProperties}>
    <div className={styles.deviceScreen} aria-hidden="true">
      <span>{item.mark}</span><b>{item.name}</b><i/><i/><i/>
    </div>
    <div className={styles.deviceKeys}>
      {items.map((entry,i)=><button key={entry.name} type="button" aria-label={'Seleccionar '+entry.name} aria-pressed={i===selection}
        onClick={()=>select(i)} style={{'--key':entry.color} as CSSProperties}>{entry.mark}</button>)}
    </div>
  </div>;
}

function Gallery({items,selection,select}:{items:SceneItem[];selection:number;select:(index:number)=>void}) {
  return <div className={styles.gallery}>
    {items.map((item,i)=><div className={styles.galleryLayer} key={item.name} data-selected={i===selection}
      style={{'--offset':i-selection,'--pigment':item.color} as CSSProperties}>
      <button type="button" aria-label={'Seleccionar '+item.name} aria-pressed={i===selection}
        className={styles.galleryCard} onClick={()=>select(i)}>
        <span className={styles.galleryArt} aria-hidden="true"><i/><i/><b>{item.mark}</b></span>
        <strong>{item.name}</strong>
      </button>
    </div>)}
  </div>;
}

export function SceneView({kind,className,compact=false}:{kind:SceneKind;className?:string;compact?:boolean}) {
  const {title,items,action}=scenes[kind];
  const interactive=useSyncExternalStore(subscribeToClient,()=>true,()=>false);
  const [selection,setSelection]=useState(kind==='book'?1:0);
  const [pose,setPose]=useState(neutral);
  const [dragging,setDragging]=useState(false);
  const drag=useRef<{id:number;x:number;y:number;start:Pose;moved:boolean}|null>(null);
  const blockClick=useRef(false);
  const current=items[selection];
  const wheel=kind==='wheel'||kind==='zodiac';

  function select(index:number) {
    setSelection((index+items.length)%items.length);
  }
  function rotate(direction:number) {
    setPose(value=>({...value,yaw:value.yaw+direction*(wheel?30:18)}));
  }
  function zoom() {
    setPose(value=>({...value,scale:value.scale===1?1.18:1}));
  }
  function key(event:KeyboardEvent<HTMLDivElement>) {
    if (event.target!==event.currentTarget) return;
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(event.key)) return;
    event.preventDefault();
    if (event.key==='Home') setPose(neutral);
    else if (event.key==='ArrowLeft'||event.key==='ArrowRight') rotate(event.key==='ArrowLeft'?-1:1);
    else if (event.key==='ArrowUp'||event.key==='ArrowDown') select(selection+(event.key==='ArrowUp'?-1:1));
    else setPose(value=>({...value,scale:event.key==='+'?1.18:1}));
  }
  function pointerDown(event:PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary||event.button!==0)return;
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,start:pose,moved:false};
    blockClick.current=false;
  }
  function pointerMove(event:PointerEvent<HTMLDivElement>) {
    const start=drag.current;
    if (!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if (!start.moved) {
      if (Math.abs(dx)<6||(event.pointerType==='touch'&&Math.abs(dx)<Math.abs(dy)))return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.moved=true;
      blockClick.current=true;
      setDragging(true);
    }
    setPose({yaw:start.start.yaw+dx*.38,pitch:limit(start.start.pitch-dy*.14,-18,18),scale:start.start.scale});
  }
  function pointerEnd(event:PointerEvent<HTMLDivElement>) {
    if (drag.current?.id!==event.pointerId)return;
    drag.current=null;
    setDragging(false);
  }
  const spatialPose={
    '--pitch':pose.pitch+'deg','--scale':pose.scale,
    '--pan':(Math.sin(pose.yaw*Math.PI/180)*2.8)+'%',
    '--lift':pose.pitch*.13+'%',
    '--orbit':wheel?pose.yaw+'deg':'0deg','--orbit-counter':wheel?-pose.yaw+'deg':'0deg',
    '--turn':wheel?'0deg':limit(pose.yaw%360,-62,62)+'deg',
  } as CSSProperties;
  return <section className={[styles.experience,className].filter(Boolean).join(' ')} data-scene={kind} data-compact={compact||undefined} aria-label={title}>
    <div className={styles.stage} data-dragging={dragging} style={spatialPose}>
      <Image className={styles.backdrop} src={'/images/spatial/'+kind+'.webp'} alt="" fill unoptimized
        loading={kind==='wheel'?'eager':'lazy'} fetchPriority={kind==='wheel'?'high':'auto'}/>
      <div className={styles.sparks} aria-hidden="true">{Array.from({length:18},(_,i)=><i key={i} style={{
        '--x':(9+(i*29)%83)+'%','--y':(12+(i*41)%67)+'%','--delay':-(i%7)*.9+'s',
      } as CSSProperties}/>)}</div>
      <div className={styles.viewport} inert={!interactive} tabIndex={0} role="group" aria-label={title+' · Flechas para girar y elegir'}
        onKeyDown={key} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
        onPointerLeave={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))pointerEnd(event);}}
        onClickCapture={event=>{if(blockClick.current&&event.detail>0){event.preventDefault();event.stopPropagation();blockClick.current=false;}}}>
        <div className={styles.object}>
          {wheel?<Orbit items={items} selection={selection} select={select}/>:kind==='crystal'?<Crystal items={items} selection={selection} select={select}/>:
          kind==='book'?<Planner page={selection} advance={()=>select(selection+1)}/>:kind==='converter'||kind==='ai'||kind==='github'?
          <Console items={items} selection={selection} select={select}/>:<Gallery items={items} selection={selection} select={select}/>}
        </div>
      </div>
      <span className={styles.stageHint}>Arrastra para girar</span>
      <div className={styles.stageControls} inert={!interactive} role="group" aria-label="Controles de la escena">
        <button type="button" aria-label="Girar a la izquierda" onClick={()=>rotate(-1)}>←</button>
        <button type="button" aria-label="Girar a la derecha" onClick={()=>rotate(1)}>→</button>
        <button type="button" aria-label="Acercar escena" aria-pressed={pose.scale!==1} onClick={zoom}>⌕</button>
        <button type="button" aria-label="Restablecer vista" onClick={()=>setPose(neutral)}>↺</button>
      </div>
    </div>
    <div className={styles.readout}>
      {kind!=='wheel'&&<div className={styles.choices} inert={!interactive} role="group" aria-label={title}>
        {items.map((item,index)=><button key={item.name} type="button" aria-label={item.name} title={item.name}
          aria-pressed={selection===index} onClick={()=>select(index)}>{kind==='zodiac'?item.mark+'\uFE0E':item.name}</button>)}
      </div>}
      <div className={styles.selection}>
        <span aria-live="polite"><strong>{current.name}</strong><small>{current.detail}</small></span>
        <Link href={current.href} prefetch={false}>{action}<InterfaceIcon name="external"/></Link>
      </div>
    </div>
  </section>;
}
