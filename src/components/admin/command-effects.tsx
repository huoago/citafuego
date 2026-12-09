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
  const [spread,setSpread]=useState(1);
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
              // Decorative geometry describes category relationships, never individual user journeys.
              const centers=[[258,56],[383,104],[350,224],[223,245],[137,181],[152,88]];
              const [cx,cy]=centers[sector];
              const nodes=Array.from({length:64},(_,i)=>{
                const angle=i*2.399963+sector*.7,r=Math.sqrt((i+.5)/64)*(48+sector%3*7);
                const depth=.5+.5*Math.sin(i*4.17+sector);
                return {x:cx+Math.cos(angle)*r*(.72+depth*.35),y:cy+Math.sin(angle)*r*.68,depth};
              });
              const [nx,ny]=centers[(sector+1)%6];
              return <g key={sector} opacity={selected<0||selected===sector?.95:.20}>
                {nodes.map((p,i)=>{const q=nodes[(i+5+i%3)%nodes.length];return <line key={'l'+i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={palette[sector]} strokeWidth={.35+p.depth*.55} opacity={.12+p.depth*.26}/>;})}
                {nodes.filter((_,i)=>i%11===0).map((p,i)=><path key={'bridge'+i} d={'M'+p.x+' '+p.y+' Q '+(260+(p.x-260)*.25)+' '+(150+(p.y-150)*.25)+' '+(nx+Math.cos(i*4.7)*17)+' '+(ny+Math.sin(i*4.7)*14)} fill="none" stroke={palette[sector]} strokeWidth=".65" opacity=".28"/>)}
                {nodes.map((p,i)=><g key={'n'+i}>{i%10===0&&<circle cx={p.x} cy={p.y} r={4.5+p.depth*3} fill={palette[sector]} opacity=".13"/>}<circle cx={p.x} cy={p.y} r={i%10===0?2.2+p.depth:0.5+p.depth*.95} fill={palette[sector]} opacity={.28+p.depth*.7}/></g>)}
                <path d={'M'+cx+' '+cy+' L'+nx+' '+ny} stroke={palette[sector]} strokeWidth="1.1" opacity=".48"/>
              </g>;
            })}
            <circle cx="260" cy="150" r="25" stroke="#83ded3" fill="#0d292b"/><text x="260" y="154" fill="#e3fff9" textAnchor="middle" fontSize="10" fontFamily="monospace">CF CORE</text>
          </svg>
          {metrics.map((m,i)=><button type="button" className={styles.node} key={m.name} aria-pressed={selected===i} onClick={()=>onSelect(selected===i?-1:i)} style={{'--x':(50+Math.cos(i*Math.PI/3-Math.PI/2)*34)+'%','--y':(50+Math.sin(i*Math.PI/3-Math.PI/2)*37)+'%','--signal':palette[i]} as CSSProperties}><small>{m.name}</small><strong>{m.value}</strong></button>)}
        </div>:mode==='code'?<div className={styles.codeBody}>
          <div className={styles.codeCloud} aria-hidden="true">
            {Array.from({length:26},(_,i)=>{
              const y=(i-12.5)/13;
              const width=Math.sqrt(Math.max(0,1-y*y));
              return <span key={i} style={{'--band':(width*96)+'%',color:i%4===0?'#d8e8df':palette[i%6]} as CSSProperties}>{codeLines[i%6].repeat(3)}</span>;
            })}
          </div>
          <div className={styles.codeCore}><small>AGGREGATE / READ ONLY</small><strong>{current?.value??fmt.format(data.active)}</strong><span>{current?.name??'Usuarios activos'}</span></div>
        </div>:mode==='fracture'?<div className={styles.fracture}>
          <svg viewBox="0 0 520 300" aria-hidden="true">
            {Array.from({length:360},(_,i)=>{const a=i*2.399963,r=Math.sqrt((i+.5)/360),spread=1+fracture*1.8;const x=260+Math.cos(a)*r*130*spread,y=145+Math.sin(a)*r*103*spread;return <g key={i} style={{transition:'transform .55s cubic-bezier(.2,.7,.2,1)',transform:'translate('+x+'px,'+y+'px) rotate('+(i*31+fracture*150)+'deg)'}} opacity={.25+i%6*.12}>{i%13===0?<path d="M-4 -6 L7 -2 L3 6 L-5 3Z" fill="#e8edf0"/>:<circle r={i%9===0?1.8:.65} fill={i%4===0?palette[i%6]:'#dce4ea'}/>}</g>})}
            <text x="260" y="148" textAnchor="middle" fill="#eef5f7" fontSize="17" fontFamily="monospace">{current?.value??fmt.format(data.active)}</text>
          </svg>
          <label>Dispersión de partículas <input aria-label="Dispersión de partículas" type="range" min="0" max="100" value={Math.round(fracture*100)} onChange={e=>setFracture(Number(e.target.value)/100)}/></label>
          <div className={styles.fractureActions}><button type="button" onClick={()=>setFracture(1)}>Dispersar</button><button type="button" onClick={()=>setFracture(0)}>Reunir</button></div>
        </div>:<div className={styles.layerWorkspace}>
          <div className={styles.layers} data-spread={spread===0?'closed':'open'} style={{'--spread':spread} as CSSProperties}>{metrics.map((m,i)=><button type="button" key={m.name} aria-pressed={selected===i} onClick={()=>onSelect(selected===i?-1:i)} style={{'--layer':i,'--signal':palette[i]} as CSSProperties}><span>0{i+1} / {m.name}</span><strong>{m.value}</strong></button>)}</div>
          <label className={styles.layerControl}>Separación de capas<input aria-label="Separación de capas" type="range" min="0" max="100" value={Math.round(spread*100)} onChange={e=>setSpread(Number(e.target.value)/100)}/></label>
          <div className={styles.fractureActions}><button type="button" onClick={()=>setSpread(0)}>Reunir capas</button><button type="button" onClick={()=>setSpread(1)}>Expandir capas</button></div>
        </div>}
        <div className={styles.bottom}>{current?current.name+' · '+current.value:'Selección de métricas sincronizada con el centro de mando'}</div>
      </div>
      <div className={styles.flow}><h3>Flujo comercial</h3><small>Etapas agregadas, no seguimiento individual</small>{flow.map(([label,value],i)=><div className={styles.flowItem} key={label} style={{'--signal':palette[i]} as CSSProperties}><span>0{i+1} / {label}</span><strong>{fmt.format(value)}</strong></div>)}<div className={styles.terminal}><small>AGGREGATE TELEMETRY</small>{codeLines.map(line=><code key={line}>{line}</code>)}</div></div>
      <div className={styles.rank}><h3>Origen del tráfico</h3>{sources.length?sources.map(([key,value],i)=><div key={key}><span>{name(key)}</span><b>{fmt.format(value)}</b><i style={{width:(value/max*100)+'%',background:palette[i]}}/></div>):<p>Sin datos de origen.</p>}</div>
      <div className={styles.rank}><h3>Secciones de la plataforma</h3>{sections.length?sections.map(([key,value],i)=><div key={key}><span>{name(key)}</span><b>{fmt.format(value)}</b><i style={{width:(value/max*100)+'%',background:palette[i]}}/></div>):<p>Sin vistas registradas.</p>}</div>
      <div className={styles.day}><h3>Revisión diaria</h3><label>Fecha<select aria-label="Fecha de revisión" value={daily?.day??''} onChange={e=>setDate(e.target.value)}>{data.timeline.map(d=><option key={d.day} value={d.day}>{d.day}</option>)}</select></label>{daily?<><div className={styles.dayValues}><span>Vistas<strong>{fmt.format(daily.views)}</strong></span><span>Pagos<strong>{fmt.format(daily.paid)}</strong></span><span>PEN<strong>{money(daily.pen,'PEN')}</strong></span><span>USD<strong>{money(daily.usd,'USD')}</strong></span></div><div className={styles.dial} aria-label="Calendario del periodo">{data.timeline.map(d=><button key={d.day} type="button" title={d.day+' · '+d.views+' vistas'} aria-label={d.day+' · '+d.views+' vistas'} aria-pressed={d.day===daily.day} onClick={()=>setDate(d.day)} style={{'--signal':d.views?'#83ded3':'#394851'} as CSSProperties}>{d.day.slice(8)}</button>)}</div></>:<p>Sin días para revisar.</p>}</div>
    </div>
  </section>;
}
