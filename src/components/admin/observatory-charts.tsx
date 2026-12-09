'use client';

import { useId, useState } from 'react';
import type { Daily } from '@/lib/admin/observatory';
import styles from './observatory.module.css';

const num=new Intl.NumberFormat('es-PE');
const cash=(value:number)=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(value/100);
const shortDay=(day:string)=>day.slice(8)+'/'+day.slice(5,7);
const tracks=[
  {field:'pen',color:'#73e6f7',label:'Ingresos (PEN)'},
  {field:'users',color:'#8b91ff',label:'Usuarios activos'},
  {field:'units',color:'#42dfa7',label:'Unidades vendidas'},
] as const;

function pathFor(values:number[],width:number,height:number) {
  const max=Math.max(1,...values);
  return values.map((value,i)=>[values.length>1?i/(values.length-1)*width:width/2,height-value/max*(height-18)]);
}

export function Sparkline({values}:{values:number[]}) {
  const path=pathFor(values,116,36);
  const uid=useId().replaceAll(':','');
  const line=path.map(([x,y],i)=>(i?'L':'M')+x+','+y).join('');
  return <svg viewBox="0 0 116 41" aria-hidden="true" preserveAspectRatio="none">
    <defs><linearGradient id={uid} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".27"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    {path.length>1&&<path d={line+'L116,41L0,41Z'} fill={'url(#'+uid+')'}/>}
    <path d={line} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke"/>
    {path.length===1&&<circle cx={path[0][0]} cy={path[0][1]} r="2.7" fill="currentColor"/>}
  </svg>;
}

export function PerformanceChart({days}:{days:Daily[]}) {
  const [focus,setFocus]=useState<number|null>(null);
  const [hidden,setHidden]=useState<string[]>([]);
  const day=focus===null ? days.at(-1) : days[focus];
  const cursor=focus===null?null:days.length>1?focus/(days.length-1)*640:320;
  const plotted=tracks.map(track=>({...track,path:pathFor(days.map(day=>day[track.field]),640,178)}));
  return <section className={styles.panel} aria-labelledby="obs-performance">
    <header className={styles.panelHead}><h2 id="obs-performance">Rendimiento</h2><span>Escala relativa por serie</span></header>
    <div className={styles.legend} role="group" aria-label="Series visibles">
      {tracks.map(t=><button key={t.field} type="button" aria-pressed={!hidden.includes(t.field)}
        onClick={()=>setHidden(previous=>previous.includes(t.field)?previous.filter(item=>item!==t.field):[...previous,t.field])}><i style={{background:t.color}}/>{t.label}</button>)}
    </div>
    <div className={styles.plot} tabIndex={0} onPointerMove={event=>{
      const bound=event.currentTarget.getBoundingClientRect();
      setFocus(Math.max(0,Math.min(days.length-1,Math.round((event.clientX-bound.left)/bound.width*(days.length-1)))));
    }} onPointerLeave={()=>setFocus(null)} onKeyDown={event=>{
      if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
      event.preventDefault();
      setFocus(i=>Math.min(days.length-1,Math.max(0,(i??days.length-1)+(event.key==='ArrowLeft'?-1:1))));
    }}>
      <svg viewBox="0 0 640 184" preserveAspectRatio="none" aria-hidden="true">
        {[17,57,97,137,178].map(y=><line key={y} x1="0" x2="640" y1={y} y2={y} stroke="#273248" strokeDasharray="4 6"/>)}
        {plotted.filter(t=>!hidden.includes(t.field)).map(t=><g key={t.field}>
          <polyline points={t.path.map(pair=>pair.join(',')).join(' ')} fill="none" stroke={t.color} className={styles.chartCurve} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
          {days.length===1&&<circle cx={t.path[0][0]} cy={t.path[0][1]} r="4" fill={t.color}/>}
        </g>)}
        {cursor!==null&&<line x1={cursor} x2={cursor} y1="4" y2="180" stroke="#e2f1ff" opacity=".7"/>}
        {focus!==null&&plotted.filter(t=>!hidden.includes(t.field)).map(t=>t.path[focus]&&<circle key={t.field} cx={t.path[focus][0]} cy={t.path[focus][1]} r="4" fill={t.color}/>)}
      </svg>
      {day&&<div className={styles.chartReadout} role="status"><time>{shortDay(day.day)}</time>
        {!hidden.includes('pen')&&<span>{cash(day.pen)}</span>}{!hidden.includes('users')&&<span>{num.format(day.users)} usuarios</span>}
        {!hidden.includes('units')&&<span>{num.format(day.units)} unidades</span>}</div>}
    </div>
    <div className={styles.axis}>{days.length>0&&[0,Math.floor((days.length-1)/2),days.length-1].filter((item,i,all)=>all.indexOf(item)===i).map(i=><time key={i}>{shortDay(days[i].day)}</time>)}</div>
  </section>;
}
