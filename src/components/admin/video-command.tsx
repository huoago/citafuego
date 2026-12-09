'use client';
import Link from 'next/link';
import {useState,useId} from 'react';
import type {ObservatoryData} from '@/lib/admin/observatory';
import styles from './video-command.module.css';

const num=new Intl.NumberFormat('es-PE');
const cash=(v:number,currency:'PEN'|'USD'='PEN')=>new Intl.NumberFormat('es-PE',{style:'currency',currency}).format(v/100);
export type ReviewTask={label:string;count:number|null;href:string;detail:string};
export function ReviewQueue({tasks}:{tasks:ReviewTask[]}){
  return <aside className={styles.queue} aria-label="Cola de revisión"><header><small>HUMAN IN THE LOOP</small><h2>Requiere tu revisión</h2></header>
  {tasks.length?tasks.map(task=><article key={task.href}><div><span className={styles.indicator} data-open={task.count!==null&&task.count>0}/><small>{task.label}</small><strong>{task.count===null?'—':num.format(task.count)}</strong></div><p>{task.detail}</p><Link href={task.href} prefetch={false}>Revisar ↗</Link></article>):<p>No hay colas disponibles para este rol.</p>}
  <footer>Revisión humana · sin acciones automáticas</footer></aside>;
}

const definitions=[
  {name:'Visitas registradas',text:'Eventos de vista admitidos por la analítica con consentimiento. No equivalen a personas únicas.'},
  {name:'Usuarios activos',text:'Cuentas con actividad registrada en el periodo. No sumar usuarios diarios para estimar usuarios únicos.'},
  {name:'Embudo comercial',text:'Totales agregados de entradas, vistas de producto, carrito y pedidos pagados. Las etapas no identifican recorridos individuales.'},
  {name:'Ingresos capturados',text:'Pagos capturados por moneda. No equivalen a beneficio neto ni incluyen una conversión automática de divisas.'},
  {name:'Conversión',text:'Pedidos pagados divididos por vistas de producto en el periodo. Un cociente agregado, no una tasa por persona.'},
  {name:'Unidades pagadas',text:'Unidades de producto asociadas a ventas pagadas, según el agregador comercial.'},
] as const;

function Ribbon({data}:{data:ObservatoryData}){
  const uid=useId().replaceAll(':','');
  const stages=[['Entradas',data.funnels.entries],['Producto',data.funnels.productViews],['Carrito',data.funnels.cart],['Pago',data.funnels.paid]] as const;
  const max=Math.max(1,...stages.map(([,v])=>v));
  const [active,setActive]=useState<number|null>(null);
  return <section className={styles.panel} aria-label="Flujo comercial agregado">
    <header><div><small>DATA FLOW</small><h3>De la visita al pago</h3></div><span>Totales del periodo</span></header>
    <div className={styles.stageStats}>{stages.map(([label,v],i)=><button key={label} type="button" aria-pressed={active===i} onClick={()=>setActive(a=>a===i?null:i)}><small>{label}</small><strong>{num.format(v)}</strong></button>)}</div>
    <svg viewBox="0 0 640 170" preserveAspectRatio="none" className={styles.ribbonVisual} role="img" aria-label="Flujo de totales agregados, no trayectorias de usuarios">
      <defs><linearGradient id={uid}><stop stopColor="#8395a8"/><stop offset=".55" stopColor="#d7b279"/><stop offset="1" stopColor="#6eb69a"/></linearGradient></defs>
      <path d={(()=>{
        const xs=[24,220,420,616];
        const h=stages.map(([,v])=>v>0?Math.sqrt(v/max)*48:0);
        const edge=(sign:number)=>xs.slice(1).reduce((p,x,j)=>p+' C '+(xs[j]+95)+' '+(85+sign*h[j])+' '+(x-95)+' '+(85+sign*h[j+1])+' '+x+' '+(85+sign*h[j+1]),'M '+xs[0]+' '+(85+sign*h[0]));
        const lower=xs.slice(0,3).reverse().reduce((p,x,j)=>p+' C '+(xs[3-j]-95)+' '+(85+h[3-j])+' '+(x+95)+' '+(85+h[2-j])+' '+x+' '+(85+h[2-j]),'L 616 '+(85+h[3]));
        return edge(-1)+' '+lower+' Z';
      })()} fill={'url(#'+uid+')'} opacity=".22"/>
      {[20,60,100,140].map(y=><line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#25303a" strokeDasharray="2 8"/>)}
      {Array.from({length:30},(_,i)=>{
        const t=(i-14.5)/14.5;
        const ys=stages.map(([,v])=>85+t*(3+Math.sqrt(v/max)*58));
        const xs=[24,220,420,616];
        const path=xs.slice(1).reduce((p,x,j)=>p+' C '+(xs[j]+95)+' '+ys[j]+' '+(x-95)+' '+ys[j+1]+' '+x+' '+ys[j+1],'M '+xs[0]+' '+ys[0]);
        return <path key={i} d={path} stroke={'url(#'+uid+')'} strokeWidth={i%7===0?1.8:.65} fill="none" opacity={i%5===0?.65:.24} className={styles.thread}/>;
      })}
      {stages.map(([label],i)=><g key={label}><line x1={[24,220,420,616][i]} x2={[24,220,420,616][i]} y1="15" y2="155" stroke={active===i?'#9ce1c8':'#34414b'} strokeWidth={active===i?2:1}/><circle cx={[24,220,420,616][i]} cy="85" r="4" fill={active===i?'#9ce1c8':'#a9b8c2'}/></g>)}
    </svg>
    <p>{active===null?'Los trazos son una representación de los totales; no constituyen sesiones ni rutas individuales.':stages[active][0]+' · '+num.format(stages[active][1])+' registros agregados.'}</p>
  </section>;
}
type Series='pen'|'views'|'paid'|'units';
const series:[Series,string][]=[['pen','Ingresos PEN'],['views','Vistas'],['paid','Pedidos pagados'],['units','Unidades']];
function DailyReview({data}:{data:ObservatoryData}){
  const [date,setDate]=useState('');
  const [track,setTrack]=useState<Series>('pen');
  const [second,setSecond]=useState<Series>('views');
  const days=data.timeline;
  const current=days.find(d=>d.day===date)??days.at(-1);
  const index=current?days.indexOf(current):-1;
  const value=(f:Series,v:number)=>f==='pen'?cash(v):num.format(v);
  const chart=(field:Series,change:(f:Series)=>void,chartLabel:string)=>{
    const max=Math.max(1,...days.map(d=>d[field]));
    const xs=(i:number)=>days.length>1?20+i/(days.length-1)*300:170;
    const ys=(v:number)=>137-v/max*104;
    const path=days.map((d,i)=>xs(i)+','+ys(d[field])).join(' ');
    return <div className={styles.whiteChart}><label>Serie<select aria-label={chartLabel} value={field} onChange={e=>change(e.target.value as Series)}>{series.map(([f,l])=><option key={f} value={f}>{l}</option>)}</select></label>
      <strong>{current?value(field,current[field]):'—'}</strong>
      <svg viewBox="0 0 340 160" tabIndex={0} aria-label="Gráfico diario, usa izquierda y derecha para cambiar fecha" onKeyDown={e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const next=days[Math.max(0,Math.min(days.length-1,index+(e.key==='ArrowLeft'?-1:1)))];if(next)setDate(next.day);}} onPointerMove={e=>{if(e.pointerType!=='mouse'||!days.length)return;const r=e.currentTarget.getBoundingClientRect();const n=Math.round(((e.clientX-r.left)/r.width*340-20)/300*(days.length-1));const next=days[Math.max(0,Math.min(days.length-1,n))];if(next)setDate(next.day);}}>
        {[33,68,103,137].map(y=><line key={y} x1="20" x2="320" y1={y} y2={y} stroke="#dbe0e3"/>)}
        {days.length>1&&<polygon points={'20,137 '+path+' 320,137'} fill="#d5e7df"/>}
        <polyline points={path} fill="none" stroke="#28373a" strokeWidth="1.6"/>
        {current&&<><line x1={xs(index)} x2={xs(index)} y1="16" y2="137" stroke="#768b83" strokeDasharray="3 4"/><circle cx={xs(index)} cy={ys(current[field])} r="4" fill="#208465"/></>}
      </svg><div className={styles.axis}><span>{days[0]?.day??'—'}</span><span>{days.at(-1)?.day??'—'}</span></div></div>;
  };
  return <section className={styles.panel} aria-label="Revisión de datos diarios"><header><div><small>DATA REVIEW</small><h3>Revisión de actividad</h3></div><label>Fecha <select aria-label="Fecha de revisión comparativa" value={current?.day??''} onChange={e=>setDate(e.target.value)}>{days.map(d=><option key={d.day} value={d.day}>{d.day}</option>)}</select></label></header><div className={styles.dual}>{chart(track,setTrack,'Serie del gráfico principal')}{chart(second,setSecond,'Serie del gráfico comparativo')}</div>
    <div className={styles.calendar}>{days.map(d=><button type="button" key={d.day} aria-pressed={d.day===current?.day} aria-label={d.day+' · '+d.views+' vistas'} data-activity={d.views>0||d.paid>0} onClick={()=>setDate(d.day)}>{d.day.slice(8)}</button>)}</div>
    <p>Series históricas reales, sin simulaciones ni previsiones. Las escalas son independientes.</p></section>;
}
function Knowledge(){const [selected,setSelected]=useState(0);const [query,setQuery]=useState('');const filtered=definitions.map((d,i)=>({...d,i})).filter(d=>(d.name+' '+d.text).toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));const current=filtered.find(d=>d.i===selected)??filtered[0];return <section className={styles.panel}><header><div><small>DATA DICTIONARY</small><h3>Conocimiento operativo</h3></div><span>{filtered.length} / {definitions.length} definiciones</span></header><label className={styles.knowledgeSearch}>Buscar concepto<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ingresos, visitas, conversión…"/></label><div className={styles.knowledge}><div>{filtered.map(d=><button key={d.name} type="button" aria-pressed={current?.i===d.i} onClick={()=>setSelected(d.i)}>{d.name}</button>)}{!filtered.length&&<p>Sin coincidencias.</p>}</div><article>{current?<><h4>{current.name}</h4><p>{current.text}</p></>:<p>No hay conceptos que coincidan con la búsqueda.</p>}</article></div></section>}
export function VideoCommand({data}:{data:ObservatoryData}){return <div className={styles.layout} data-video-command><Ribbon data={data}/><DailyReview data={data}/><Knowledge/></div>}
