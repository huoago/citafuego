'use client';

import {useState, type CSSProperties} from 'react';
import type {ObservatoryData} from '@/lib/admin/observatory';
import styles from './command-effects.module.css';

const fmt=new Intl.NumberFormat('es-PE');
const money=(amount:number,currency:'PEN'|'USD')=>new Intl.NumberFormat('es-PE',{style:'currency',currency}).format(amount/100);
const labels:Record<string,string>={home:'Inicio',shop:'Tienda',astro:'Astrología',gifts:'Regalos',tools:'Herramientas',ai:'IA',direct:'Directo',search:'Buscadores',social:'Redes sociales',referral:'Referencias',other:'Otros'};
const palette=['#83ded3','#b69cff','#e8c46b','#84baf2','#eaa1be','#8ed4a7'];
const name=(key:string)=>labels[key]??key;
type Mode='network'|'code'|'layers'|'fracture';
const modes:[Mode,string][]=[['network','Red'],['code','Code body'],['layers','Layer explode'],['fracture','Particle fracture']];

export function CommandEffects({data,selected,onSelect}:{data:ObservatoryData;selected:number;onSelect:(i:number)=>void}){
  const [mode,setMode]=useState<Mode>('network');
  const [paused,setPaused]=useState(false);
  const [fracture,setFracture]=useState(0);
  const [date,setDate]=useState('');
  const [zoom,setZoom]=useState(false);
  const [focus,setFocus]=useState(false);
  const daily=data.timeline.find(d=>d.day===date)??data.timeline.at(-1);
  const metrics=[{name:'Ingresos PEN',value:money(data.timeline.reduce((s,d)=>s+d.pen,0),'PEN')},{name:'Usuarios activos',value:fmt.format(data.active)},{name:'Unidades pagadas',value:fmt.format(data.timeline.reduce((s,d)=>s+d.units,0))},{name:'Horóscopo',value:fmt.format(data.timeline.reduce((s,d)=>s+d.horoscope,0))},{name:'Conversión de tienda',value:data.funnels.productViews?new Intl.NumberFormat('es-PE',{style:'percent',maximumFractionDigits:2}).format(data.funnels.paid/data.funnels.productViews):'—'},{name:'Pedido medio',value:data.paidPen?money(data.timeline.reduce((s,d)=>s+d.pen,0)/data.paidPen,'PEN'):'—'}];
  const flow=[['Entradas',data.funnels.entries],['Producto',data.funnels.productViews],['Carrito',data.funnels.cart],['Pago',data.funnels.paid]] as const;
  const sources=Object.entries(data.sources).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const sections=Object.entries(data.sections).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const max=Math.max(1,...sources.map(([,v])=>v),...sections.map(([,v])=>v));
  const current=selected>=0?metrics[selected]:undefined;
  const codeLines=metrics.map((m,i)=>'const metric_'+(i+1)+' = '+JSON.stringify(m.value)+';');
  return <section className={styles.root} data-command-effects data-paused={paused} data-focus={focus} aria-label="Laboratorio visual de operaciones">
    <div className={styles.header}>
      <div><small>CF / DATA OPERATIONS</small><h2>Red de negocio</h2><p>Datos agregados del periodo seleccionado · visualización, no tráfico simulado</p></div>
      <div className={styles.controls} role="group" aria-label="Efectos visuales">{modes.map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}<button type="button" aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>Zoom</button><button type="button" aria-pressed={focus} onClick={()=>setFocus(v=>!v)}>Enfoque</button><button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?'Reanudar':'Pausar'}</button></div>
    </div>
    <div className={styles.grid}>
      <div className={styles.network} data-zoom={zoom} data-mode={mode}>
        <div className={styles.hud}><span>01 / {mode.toUpperCase()}</span><span>{data.at.slice(0,10)} UTC</span></div>
        {mode==='network'?<div className={styles.graph}>
          <svg viewBox="0 0 520 300" className={styles.graphSvg} aria-hidden="true">
            <defs><radialGradient id="cf-command-halo"><stop stopColor="#55cdb8" stopOpacity=".16"/><stop offset="1" stopColor="#55cdb8" stopOpacity="0"/></radialGradient></defs>
            <circle cx="260" cy="150" r="137" fill="url(#cf-command-halo)"/>
            {[45,78,110].map(r=><circle key={r} cx="260" cy="150" r={r} fill="none" stroke="#30454b" strokeDasharray="2 7"/>)}
            {metrics.map((m,i)=>{const a=i*Math.PI/3-Math.PI/2,x=260+Math.cos(a)*133,y=150+Math.sin(a)*107;return <g key={m.name} opacity={selected<0||selected===i?1:.38}><path d={'M260 150 Q '+(260+Math.cos(a+.4)*70)+' '+(150+Math.sin(a+.4)*70)+' '+x+' '+y} fill="none" stroke={palette[i]} strokeWidth={selected===i?2:1} className={styles.connection}/><circle cx={x} cy={y} r="5" fill={palette[i]}/></g>})}
            {Array.from({length:6},(_,sector)=>{
              const a=sector*Math.PI/3-Math.PI/2;
              const cx=260+Math.cos(a)*76,cy=150+Math.sin(a)*68;
              const nodes=Array.from({length:38},(_,i)=>{const angle=i*2.399963+sector*.7,r=Math.sqrt((i+.5)/38)*43;return {x:cx+Math.cos(angle)*r,y:cy+Math.sin(angle)*r*.85};});
              return <g key={sector} opacity={selected<0||selected===sector?.95:.23}>
                {nodes.map((p,i)=>{const q=nodes[(i+5)%nodes.length];return <line key={'l'+i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={palette[sector]} strokeWidth=".6" opacity=".22"/>;})}
                {nodes.map((p,i)=><circle key={'n'+i} cx={p.x} cy={p.y} r={i%9===0?2.1:.8} fill={palette[sector]} opacity={.32+(i%5)*.13}/>)}
                <path d={'M'+cx+' '+cy+' L'+(260+Math.cos(a+Math.PI/3)*76)+' '+(150+Math.sin(a+Math.PI/3)*68)} stroke={palette[sector]} strokeWidth=".85" opacity=".42"/>
              </g>;
            })}
            <circle cx="260" cy="150" r="25" stroke="#83ded3" fill="#0d292b"/><text x="260" y="154" fill="#e3fff9" textAnchor="middle" fontSize="10" fontFamily="monospace">CF CORE</text>
          </svg>
          {metrics.map((m,i)=><button type="button" className={styles.node} key={m.name} aria-pressed={selected===i} onClick={()=>onSelect(selected===i?-1:i)} style={{'--x':(50+Math.cos(i*Math.PI/3-Math.PI/2)*34)+'%','--y':(50+Math.sin(i*Math.PI/3-Math.PI/2)*37)+'%','--signal':palette[i]} as CSSProperties}><small>{m.name}</small><strong>{m.value}</strong></button>)}
        </div>:mode==='code'?<div className={styles.codeBody}>
          <div className={styles.codeCloud} aria-hidden="true">{Array.from({length:28},(_,i)=><span key={i} style={{color:palette[i%6]}}>{codeLines[i%6]}</span>)}</div>
          <div className={styles.codeCore}><small>AGGREGATE / READ ONLY</small><strong>{current?.value??fmt.format(data.active)}</strong><span>{current?.name??'Usuarios activos'}</span></div>
        </div>:mode==='fracture'?<div className={styles.fracture}>
          <svg viewBox="0 0 520 300" aria-hidden="true">
            {Array.from({length:360},(_,i)=>{const a=i*2.399963,r=Math.sqrt((i+.5)/360),spread=1+fracture*1.8;const x=260+Math.cos(a)*r*130*spread,y=145+Math.sin(a)*r*103*spread;return <g key={i} style={{transition:'transform .55s cubic-bezier(.2,.7,.2,1)',transform:'translate('+x+'px,'+y+'px) rotate('+(i*31+fracture*150)+'deg)'}} opacity={.25+i%6*.12}>{i%13===0?<path d="M-4 -6 L7 -2 L3 6 L-5 3Z" fill="#e8edf0"/>:<circle r={i%9===0?1.8:.65} fill={i%4===0?palette[i%6]:'#dce4ea'}/>}</g>})}
            <text x="260" y="148" textAnchor="middle" fill="#eef5f7" fontSize="17" fontFamily="monospace">{current?.value??fmt.format(data.active)}</text>
          </svg>
          <label>Dispersión de partículas <input aria-label="Dispersión de partículas" type="range" min="0" max="100" value={Math.round(fracture*100)} onChange={e=>setFracture(Number(e.target.value)/100)}/></label>
          <div className={styles.fractureActions}><button type="button" onClick={()=>setFracture(1)}>Dispersar</button><button type="button" onClick={()=>setFracture(0)}>Reunir</button></div>
        </div>:<div className={styles.layers}>{metrics.map((m,i)=><button type="button" key={m.name} aria-pressed={selected===i} onClick={()=>onSelect(selected===i?-1:i)} style={{'--layer':i,'--signal':palette[i]} as CSSProperties}><span>0{i+1} / {m.name}</span><strong>{m.value}</strong></button>)}</div>}
        <div className={styles.bottom}>{current?current.name+' · '+current.value:'Selección de métricas sincronizada con el centro de mando'}</div>
      </div>
      <div className={styles.flow}><h3>Flujo comercial</h3><small>Etapas agregadas, no seguimiento individual</small>{flow.map(([label,value],i)=><div className={styles.flowItem} key={label} style={{'--signal':palette[i]} as CSSProperties}><span>0{i+1} / {label}</span><strong>{fmt.format(value)}</strong></div>)}<div className={styles.terminal}><small>AGGREGATE TELEMETRY</small>{codeLines.map(line=><code key={line}>{line}</code>)}</div></div>
      <div className={styles.rank}><h3>Origen del tráfico</h3>{sources.length?sources.map(([key,value],i)=><div key={key}><span>{name(key)}</span><b>{fmt.format(value)}</b><i style={{width:(value/max*100)+'%',background:palette[i]}}/></div>):<p>Sin datos de origen.</p>}</div>
      <div className={styles.rank}><h3>Secciones de la plataforma</h3>{sections.length?sections.map(([key,value],i)=><div key={key}><span>{name(key)}</span><b>{fmt.format(value)}</b><i style={{width:(value/max*100)+'%',background:palette[i]}}/></div>):<p>Sin vistas registradas.</p>}</div>
      <div className={styles.day}><h3>Revisión diaria</h3><label>Fecha<select aria-label="Fecha de revisión" value={daily?.day??''} onChange={e=>setDate(e.target.value)}>{data.timeline.map(d=><option key={d.day} value={d.day}>{d.day}</option>)}</select></label>{daily?<><div className={styles.dayValues}><span>Vistas<strong>{fmt.format(daily.views)}</strong></span><span>Pagos<strong>{fmt.format(daily.paid)}</strong></span><span>PEN<strong>{money(daily.pen,'PEN')}</strong></span><span>USD<strong>{money(daily.usd,'USD')}</strong></span></div><div className={styles.dial} aria-label="Calendario del periodo">{data.timeline.map(d=><button key={d.day} type="button" title={d.day+' · '+d.views+' vistas'} aria-label={d.day+' · '+d.views+' vistas'} aria-pressed={d.day===daily.day} onClick={()=>setDate(d.day)} style={{'--signal':d.views?'#83ded3':'#394851'} as CSSProperties}>{d.day.slice(8)}</button>)}</div></>:<p>Sin días para revisar.</p>}</div>
    </div>
  </section>;
}
