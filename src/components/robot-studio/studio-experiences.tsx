'use client';

import {useId,useState,type CSSProperties,type ReactNode} from 'react';
import Link from 'next/link';
import {motion,useReducedMotion} from 'framer-motion';
import {InterfaceIcon} from '@/components/interface/icon';
import {robots,services,studioRooms,type RobotAppearance,type RobotEyes,type RobotFinish,type StudioScene} from './studio-content';
import {StudioSceneView} from './studio-scene';
import styles from './studio.module.css';

const reveal={hidden:{opacity:0,y:15},visible:{opacity:1,y:0}};

function Chapter({id,title,lead,scene,reverse=false,children}:{id:string;title:string;lead:string;scene:StudioScene;reverse?:boolean;children:ReactNode}){
  const reduced=useReducedMotion();
  return <motion.section className={styles.chapter} data-reverse={reverse} data-chapter={scene} id={id} aria-labelledby={id+'-title'}
    initial={reduced?false:'hidden'} whileInView="visible" viewport={{once:true,amount:.12}} variants={reveal} transition={{duration:.45}}>
    <div className={styles.storyCopy}><h2 id={id+'-title'}>{title}</h2><p>{lead}</p>{children}</div>
  </motion.section>;
}

function BrowserTask(){
  const [source,setSource]=useState('CitaFuego');
  const [result,setResult]=useState('');
  const [ran,setRan]=useState(false);
  const id=useId();
  function run(){
    const bytes=new TextEncoder().encode(source);
    setResult(btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join('')));
    setRan(true);
  }
  return <div className={styles.storyGrid}>
    <Chapter id="procesa" title="De texto a resultado." lead="Convierte una muestra a Base64 aquí mismo. El cálculo se ejecuta en tu navegador."
      scene="tools" reverse>
      <form className={styles.glass} onSubmit={event=>{event.preventDefault();run();}}>
        <label htmlFor={id}>Texto de entrada</label>
        <div className={styles.inputRow}><input id={id} value={source} maxLength={180} onChange={event=>{setSource(event.target.value);setRan(false);}}/>
          <button className={styles.action} type="submit">Convertir</button></div>
        {ran&&<output aria-live="polite" data-base64-result>{result||'Resultado vacío'}</output>}
      </form>
      <Link className={styles.inline} href="/tools/texto">Abrir herramientas de texto <InterfaceIcon name="external"/></Link>
    </Chapter>
    <StudioSceneView scene="tools" pose={ran?'nod':'type'}/>
  </div>;
}

function Lookup(){
  const [term,setTerm]=useState('');
  const label=useId();
  const query=term.trim().toLocaleLowerCase('es');
  const result=services.filter(item=>!query||(item.name+' '+item.key).toLocaleLowerCase('es').includes(query)).slice(0,4);
  return <div className={styles.storyGrid}>
    <Chapter id="busca" title="Encuentra lo que necesitas." lead="Busca entre herramientas, cartas astrales y recursos creativos de CitaFuego."
      scene="search">
      <div className={styles.glass}>
        <label htmlFor={label}>Buscar recursos</label>
        <input id={label} value={term} onChange={event=>setTerm(event.target.value)} placeholder="Por ejemplo, PDF"/>
        <ul className={styles.results} aria-live="polite">{result.map(item=><li key={item.href}><Link href={item.href} prefetch={false}>
          <InterfaceIcon name={item.icon}/>{item.name}<InterfaceIcon name="external"/>
        </Link></li>)}</ul>
        {!result.length&&<p role="status">No hay resultados. Prueba con «imagen» o «tarjeta».</p>}
      </div>
    </Chapter>
    <StudioSceneView scene="search" pose={query?'point':'idle'}/>
  </div>;
}

function GiftPlan(){
  const [mode,setMode]=useState<'ready'|'edit'|'confirmed'>('ready');
  const [option,setOption]=useState('advent');
  const options={
    advent:{name:'Calendario de Adviento',href:'/gifts/crear?tpl=advent_christmas_24'},
    card:{name:'Tarjeta digital',href:'/gifts/canvas'},
  };
  const selected=options[option==='card'?'card':'advent'];
  return <div className={styles.storyGrid}>
    <Chapter id="elige" title="Tú eliges el siguiente paso." lead="Prueba una idea de regalo, ajusta el formato y abre el editor cuando estés listo." scene="together">
      <div className={styles.glass} data-gift-mode={mode}>
        {mode==='edit'?<label>Formato del regalo<select value={option} onChange={event=>setOption(event.target.value)}>
          <option value="advent">Calendario de Adviento</option><option value="card">Tarjeta digital</option>
        </select></label>:<strong>{selected.name}</strong>}
        <div className={styles.controlRow}>
          <button className={styles.action} type="button" onClick={()=>setMode('confirmed')}>Confirmar elección</button>
          <button className={styles.secondaryAction} type="button" onClick={()=>setMode('edit')}>Ajustar</button>
        </div>
        {mode==='confirmed'&&<Link className={styles.inline} href={selected.href}>Abrir {selected.name.toLocaleLowerCase('es')} <InterfaceIcon name="external"/></Link>}
      </div>
    </Chapter>
    <StudioSceneView scene="together" pose={mode==='confirmed'?'nod':mode==='edit'?'type':'idle'}/>
  </div>;
}

export function StudioStories(){
  return <div className={styles.sequence} id="recorrido">
    <BrowserTask/><Lookup/><GiftPlan/>
  </div>;
}

const looks:{key:RobotEyes;name:string}[]=[{key:'calm',name:'Alegre'},{key:'focus',name:'Atento'},{key:'wink',name:'Guiño'}];
const finishes:{key:RobotFinish;name:string}[]=[{key:'gloss',name:'Brillante'},{key:'matte',name:'Mate'},{key:'jelly',name:'Gel translúcido'}];

export function FlameCustomizer(){
  const [appearance,setAppearance]=useState<RobotAppearance>({color:robots[0].color,eyes:'calm',finish:'gloss'});
  const actor=robots.find(robot=>robot.color===appearance.color)??robots[0];
  return <section className={styles.customize} id="personaliza" aria-labelledby="custom-title" data-flame-customizer
    data-color={appearance.color} data-eyes={appearance.eyes} data-finish={appearance.finish}>
    <div><h2 id="custom-title">Tu dragón, a tu manera</h2><p>Elige el color, la expresión y el acabado.</p>
      <fieldset><legend>Color</legend><div className={styles.controls}>{robots.map(robot=><button type="button" key={robot.name}
        aria-label={robot.name} aria-pressed={actor===robot} style={{background:robot.color}}
        className={styles.swatch} onClick={()=>setAppearance(value=>({...value,color:robot.color}))}/>)}</div></fieldset>
      <fieldset><legend>Expresión</legend><div className={styles.controls}>{looks.map(item=><button key={item.key} type="button"
        aria-pressed={appearance.eyes===item.key} onClick={()=>setAppearance(value=>({...value,eyes:item.key}))}>{item.name}</button>)}</div></fieldset>
      <fieldset><legend>Acabado</legend><div className={styles.controls}>{finishes.map(item=><button key={item.key} type="button"
        aria-pressed={appearance.finish===item.key} onClick={()=>setAppearance(value=>({...value,finish:item.key}))}>{item.name}</button>)}</div></fieldset>
      <p className={styles.appearance} aria-live="polite">{actor.name} · {looks.find(item=>item.key===appearance.eyes)?.name} · {finishes.find(item=>item.key===appearance.finish)?.name}</p>
    </div>
    <StudioSceneView scene="customize" appearance={appearance} pose={appearance.eyes==='wink'?'wave':'idle'}/>
  </section>;
}

const tasks=['Elegir una herramienta','Preparar el contenido','Revisar antes de compartir'];
const designs=[
  {name:'Tarjeta personal',detail:'Un diseño con un mensaje propio.',asset:'/images/spatial/gifts.webp',href:'/gifts/canvas'},
  {name:'Calendario con fotos',detail:'Una foto distinta para cada mes.',asset:'/images/spatial/book.webp',href:'/shop/calendario-personalizado'},
  {name:'Álbum digital',detail:'Una colección para guardar recuerdos.',asset:'/images/spatial/studio.webp',href:'/gifts/album'},
];

export function StudioRooms(){
  const [room,setRoom]=useState(0);
  const [hover,setHover]=useState<number|null>(null);
  const [checked,setChecked]=useState<boolean[]>([false,false,false]);
  const [design,setDesign]=useState(0);
  const chosen=studioRooms[hover??room];
  const project=designs[design];
  return <div className={styles.sequence} id="salas">
    <section className={styles.roomOverview} aria-labelledby="rooms-title">
      <div><h2 id="rooms-title">Todo el estudio, de un vistazo.</h2><p>Selecciona una mesa para conocer sus herramientas.</p>
      <nav className={styles.roomButtons} aria-label="Mesas del estudio">{studioRooms.map((item,index)=><button type="button" key={item.name}
        aria-pressed={room===index} onPointerEnter={()=>setHover(index)} onPointerLeave={()=>setHover(null)}
        onFocus={()=>setHover(index)} onBlur={()=>setHover(null)} onClick={()=>setRoom(index)}>{item.name}</button>)}</nav>
      <div className={styles.roomLabel} aria-live="polite"><strong>{chosen.name}</strong><span>{chosen.status}</span>
        <Link className={styles.inline} href={chosen.href}>Visitar mesa <InterfaceIcon name="external"/></Link></div></div>
      <div className={styles.roomSet}><StudioSceneView scene="rooms" pose="idle" selected={hover??room}/>
        <div className={styles.roomMap} aria-hidden="true">{studioRooms.map((item,index)=><span key={item.name}
          data-active={index===(hover??room)} style={{'--marker':robots[item.robot].color} as CSSProperties}>{item.name}</span>)}</div></div>
    </section>
    <div className={styles.storyGrid}>
      <Chapter id="pizarra" title="Ideas en la pizarra." lead="Marca tus pasos antes de compartir. La lista se actualiza en cuanto la tocas." scene="board" reverse>
        <div className={styles.glass} data-checklist>{tasks.map((item,index)=><label key={item}>
          <input type="checkbox" checked={checked[index]} onChange={event=>setChecked(value=>value.map((step,i)=>i===index?event.target.checked:step))}/>{item}
        </label>)}<output aria-live="polite">{checked.filter(Boolean).length} de {tasks.length} completados</output></div>
      </Chapter>
      <StudioSceneView scene="board" pose={checked.every(Boolean)?'nod':'point'}/>
    </div>
    <div className={styles.storyGrid}>
      <Chapter id="proyectos" title="Cada idea tiene su mesa." lead="Recorre tres proyectos y abre el editor que quieras usar." scene="design">
        <div className={styles.glass} data-project={design}>
          <strong>{project.name}</strong><p>{project.detail}</p>
          <div className={styles.controlRow}>
            <button className={styles.secondaryAction} type="button" onClick={()=>setDesign(value=>(value+2)%3)} aria-label="Proyecto anterior">←</button>
            <button className={styles.secondaryAction} type="button" onClick={()=>setDesign(value=>(value+1)%3)} aria-label="Proyecto siguiente">→</button>
            <Link className={styles.inline} href={project.href}>Abrir editor <InterfaceIcon name="external"/></Link>
          </div>
        </div>
      </Chapter>
      <div className={styles.designSet} style={{backgroundImage:'url('+project.asset+')'}}><StudioSceneView scene="design" pose="type"/></div>
    </div>
  </div>;
}
