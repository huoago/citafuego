'use client';
import Link from 'next/link';
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';
import type {StudioMode,StudioSettings,StudioAppearance} from './studio-renderer';
import styles from './studio.module.css';

const colors=['#ff8c20','#e4e8ef','#25272e','#2d8dff','#f04449','#9757f6'];
const names=['Regalos','Productos digitales','Tradiciones','Astrología','Estudio creativo','Herramientas'];
const links=['/gifts','/shop','/astro/iching','/astro','/gifts/canvas','/tools'];
const descriptions=['Calendarios y mensajes sorpresa','Agendas, calendarios e informes','I Ching y cultura oriental','Horóscopos y carta natal','Tarjetas, pósteres y álbumes','Imágenes, PDF y archivos'];
const steps:{mode:StudioMode;kicker:string;title:string;copy:string;href:string;cta:string}[]=[
  {mode:'automation',kicker:'01 / REGALOS',title:'Una sorpresa, a tu manera.',copy:'Elige una plantilla, reúne mensajes de tus amigos y decide cuándo se abrirá tu regalo digital.',href:'/gifts/crear',cta:'Crear un regalo'},
  {mode:'creative',kicker:'02 / CULTURA Y CREACIÓN',title:'Explora. Imagina. Crea.',copy:'Consulta el zodiaco, descubre el I Ching o convierte una idea en una tarjeta desde el editor.',href:'/astro',cta:'Explorar astrología'},
  {mode:'review',kicker:'03 / TÚ DECIDES',title:'Antes de compartir, tú eliges.',copy:'Prueba la interacción del estudio. Personaliza tu proyecto y revisa el resultado en el editor antes de publicarlo.',href:'/gifts/canvas',cta:'Abrir editor'},
  {mode:'whiteboard',kicker:'04 / ORGANIZA',title:'De una idea a un recuerdo.',copy:'Elige un diseño, añade fotos y mensajes autorizados, revisa y guarda tu álbum.',href:'/gifts/album',cta:'Crear álbum'},
  {mode:'desk',kicker:'05 / PRODUCTOS',title:'Diseña algo que sea tuyo.',copy:'Agendas, calendarios e informes digitales. Explora los productos y sus opciones de personalización.',href:'/shop',cta:'Ver tienda'},
];
const sceneNotes=[
  {title:'Preparar regalo',items:['Elegir calendario','Añadir mensajes','Programar apertura']},
  {title:'Explorar y crear',items:['Consultar carta natal','Explorar I Ching','Diseñar tarjeta']},
  {title:'Revisar diseño',items:['Comprobar mensaje','Ver vista previa','Elegir si compartir']},
  {title:'Organizar recuerdos',items:['Seleccionar fotos','Añadir dedicatoria','Revisar álbum']},
  {title:'Preparar producto',items:['Elegir formato','Personalizar contenido','Consultar descarga']},
];
const initial:StudioSettings={mode:'hero',color:colors[0],eyes:'calm',finish:'gloss',approved:false,room:0};
function FlameMascot({appearance,index}:{appearance:StudioAppearance;index:number}){
  const id=useId(),paint='flame-paint-'+id,shine='flame-shine-'+id;
  const happy=appearance.eyes==='happy',focus=appearance.eyes==='focus',wink=!happy&&!focus&&index===4;
  const flame="M60 108 C18 108 -2 85 5 55 C9 36 24 22 42 9 C37 26 34 34 43 31 C68 16 82 -1 70 -25 C105 -10 108 12 97 27 C87 43 100 48 107 34 C124 51 125 73 109 93 C96 105 78 108 60 108 Z";
  return <svg className={styles.flameArt} viewBox="-9 -29 138 184" aria-hidden="true">
    <defs><linearGradient id={paint} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity={appearance.finish==='matte'?.08:.64}/><stop offset=".35" stopColor={appearance.color}/><stop offset="1" stopColor={appearance.color}/></linearGradient><radialGradient id={shine} cx=".26" cy=".21" r=".82"><stop stopColor="#fff" stopOpacity=".45"/><stop offset=".64" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".19"/></radialGradient></defs>
    <g fill={'url(#'+paint+')'} stroke={appearance.color} strokeWidth=".9" opacity={appearance.finish==='jelly'?.82:1}>
      <ellipse cx="60" cy="121" rx="27" ry="29"/>
      <ellipse cx="39" cy="144" rx="17" ry="9"/><ellipse cx="81" cy="144" rx="17" ry="9"/>
      <path d="M37 111 Q17 100 14 119 Q13 130 24 131 Q30 129 38 120"/><path d="M83 111 Q104 99 107 116 Q109 130 98 130 Q90 129 82 120"/>
      <path d={flame}/>
      {appearance.finish!=='matte'&&<path d={flame} fill={'url(#'+shine+')'} stroke="none"/>}
    </g>
    {happy?<g fill="none" stroke="#16121c" strokeWidth="5" strokeLinecap="round"><path d="M32 68 Q40 56 48 68"/><path d="M72 68 Q80 56 88 68"/></g>:<g fill="#110f18"><ellipse cx="40" cy="65" rx="8" ry={focus?7:11}/>{wink?<path d="M72 69 Q80 62 88 68" stroke="#110f18" strokeWidth="4" strokeLinecap="round" fill="none"/>:<ellipse cx="80" cy="65" rx="8" ry={focus?7:11}/>}<g fill="white"><circle cx="37" cy="61" r="2.7"/>{!wink&&<circle cx="77" cy="61" r="2.7"/>}</g></g>}
    <g fill="#f789a6" opacity=".85"><ellipse cx="28" cy="80" rx="7" ry="4"/><ellipse cx="92" cy="80" rx="7" ry="4"/></g>
    <path d="M49 78 Q60 84 71 78 Q69 94 60 94 Q51 94 49 78" fill="#1a111c"/><path d="M53 90 Q60 84 67 90 Q60 96 53 90" fill="#ef6f83"/>
  </svg>;
}
function Stage({settings,label,enabled,onRoom}:{settings:StudioSettings;label:string;enabled:boolean;onRoom?:(i:number)=>void}){
  const host=useRef<HTMLDivElement>(null);const config=useRef(settings);
  const [ready,setReady]=useState(false);
  useEffect(()=>{config.current=settings;},[settings]);
  useEffect(()=>{
    const node=host.current;if(!node)return;
    const frame=node.parentElement;
    let disposed=false,starting=false,near=false,failed=false,releaseTimer=0,generation=0;
    let cleanup:(()=>void)|undefined;
    const release=()=>{generation++;starting=false;const dispose=cleanup;cleanup=undefined;dispose?.();if(!disposed)setReady(false);};
    const onLost=(event:Event)=>{event.preventDefault();failed=true;release();};
    node.addEventListener('webglcontextlost',onLost,true);
    const visibility=new IntersectionObserver(([entry])=>{if(frame)frame.dataset.inView=String(entry.isIntersecting);});
    visibility.observe(node);
    const observer=new IntersectionObserver(([entry])=>{
      near=entry.isIntersecting;window.clearTimeout(releaseTimer);
      if(!near){releaseTimer=window.setTimeout(release,1200);return;}
      if(!enabled||starting||cleanup||failed)return;
      starting=true;setReady(false);const ticket=++generation;
      void import('./studio-renderer').then(({mountStudio})=>{
        if(disposed||ticket!==generation||!near)return;
        cleanup=mountStudio(node,()=>config.current,onRoom,()=>{if(!disposed&&ticket===generation)setReady(true);});
      }).catch(()=>{if(!disposed&&ticket===generation){failed=true;setReady(false);}}).finally(()=>{if(ticket===generation)starting=false;});
    },{rootMargin:'200px'});
    observer.observe(node);
    return()=>{disposed=true;window.clearTimeout(releaseTimer);visibility.disconnect();observer.disconnect();node.removeEventListener('webglcontextlost',onLost,true);cleanup?.();};

  },[enabled,onRoom]);
  const list=settings.mode==='custom'?(settings.appearances??[settings]):(settings.mode==='hero'||settings.mode==='team'||settings.mode==='rooms'?colors:settings.mode==='review'||settings.mode==='cta'?[colors[1],colors[3]]:[settings.mode==='creative'||settings.mode==='desk'?colors[4]:colors[0]]).map(color=>({color,eyes:'calm',finish:'gloss'}));
  return <div className={styles.stage} data-mode={settings.mode} data-mascot="flame" data-finish={settings.finish} data-character={settings.customIndex??0} data-color={settings.color} data-eyes={settings.eyes} data-ready={ready&&enabled} role="img" aria-label={label}>
    <div className={styles.fallback} aria-hidden="true">{settings.mode==='hero'&&<><div className={styles.starTunnel}/><div className={styles.studioFloor}/></>}{list.map((appearance,i)=><div className={styles.mascot} key={i} data-selected={settings.mode==='custom'&&i===(settings.customIndex??0)} data-material={appearance.finish} style={{'--robot-color':appearance.color,'--eye-size':appearance.eyes==='happy'?'6px':appearance.eyes==='focus'?'10px':'16px'} as CSSProperties}><FlameMascot appearance={appearance as StudioAppearance} index={i}/>{settings.mode==='hero'&&i%2===0&&<div className={styles.miniDesk}><i/><b/></div>}</div>)}</div>
    <div className={styles.canvas} ref={host} aria-hidden="true"/>
  </div>;
}

export function RobotStudio(){
  const [active,setActive]=useState(0);
  const [enabled,setEnabled]=useState(false);
  const userChoice=useRef(false);
  const [customIndex,setCustomIndex]=useState(0);
  const [appearances,setAppearances]=useState<StudioAppearance[]>(()=>colors.map(color=>({color,eyes:'calm',finish:'gloss'})));
  const {color,eyes,finish}=appearances[customIndex];
  const customize=(patch:Partial<StudioAppearance>)=>setAppearances(previous=>previous.map((item,i)=>i===customIndex?{...item,...patch}:item));
  const setColor=(color:string)=>customize({color});const setEyes=(eyes:StudioAppearance['eyes'])=>customize({eyes});const setFinish=(finish:StudioAppearance['finish'])=>customize({finish});
  const [approved,setApproved]=useState(false);const [room,setRoom]=useState(0);
  const stepsRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // Start the full studio automatically on capable desktops, after essential page work.
    // A lightweight animated CSS stage remains available on every device.
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||connection?.saveData||!matchMedia('(min-width: 900px) and (pointer: fine)').matches||(navigator.hardwareConcurrency||2)<4)return;
    let idle=0,timeout=0;
    const start=()=>{if(userChoice.current||document.hidden)return;try{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return;const info=gl.getExtension('WEBGL_debug_renderer_info');const adapter=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'';gl.getExtension('WEBGL_lose_context')?.loseContext();if(/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(adapter))return;setEnabled(true);}catch{/* Preserve the lightweight scene if graphics are unavailable. */}};
    const schedule=()=>{if(typeof window.requestIdleCallback==='function')idle=window.requestIdleCallback(start,{timeout:2500});else timeout=window.setTimeout(start,1200);};
    if(document.readyState==='complete')schedule();else window.addEventListener('load',schedule,{once:true});
    return()=>{window.removeEventListener('load',schedule);if(idle)window.cancelIdleCallback(idle);clearTimeout(timeout);};
  },[]);
  useEffect(()=>{
    const node=stepsRef.current;if(!node)return;
    const sections=Array.from(node.querySelectorAll<HTMLElement>('[data-studio-step]'));
    let frame=0,nearStory=false;
    const update=()=>{frame=0;if(!nearStory)return;const bounds=node.getBoundingClientRect();if(bounds.bottom<0||bounds.top>window.innerHeight*1.5)return;const target=window.innerHeight*.48;let best=0,distance=Infinity;
      sections.forEach((el,i)=>{const rect=el.getBoundingClientRect();const d=Math.abs((rect.top+rect.bottom)/2-target);if(d<distance){distance=d;best=i;}});
      setActive(best);
    };
    const scroll=()=>{if(nearStory&&!frame)frame=requestAnimationFrame(update);};
    const visibility=new IntersectionObserver(([entry])=>{nearStory=entry.isIntersecting;if(nearStory)scroll();else if(frame){cancelAnimationFrame(frame);frame=0;}},{rootMargin:'160px'});
    visibility.observe(node);
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);
    return()=>{visibility.disconnect();window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);cancelAnimationFrame(frame);};
  },[]);
  const settings=(mode:StudioMode):StudioSettings=>({...initial,mode,color,eyes,finish,approved,room,customIndex,appearances});
  return <div className={styles.studio} data-robot-studio>
    <nav className={styles.nav} data-studio-nav aria-label="Navegación del estudio">
      <Link prefetch={false} href="/" className={styles.wordmark}>citafuego<span>.com</span></Link>
      <div className={styles.navLinks}><a href="#studio-tools">Herramientas</a><a href="#studio-team">Equipo</a><a href="#studio-rooms">Estudio</a><Link prefetch={false} href="/marca">Marca</Link><Link prefetch={false} href="/gifts/navidad">Navidad</Link></div>
      <Link prefetch={false} href="/shop" className={styles.button}>Explorar productos ↗</Link>
    </nav>
    <section className={styles.hero} aria-labelledby="studio-title">
      <p className={styles.eyebrow}>CITAFUEGO / ESTUDIO DIGITAL</p>
      <h1 id="studio-title">Crea algo<br/>que sea <em>tuyo.</em></h1>
      <p>Regalos digitales, astrología, cultura oriental y herramientas para dar forma a tus ideas.</p>
      <div className={styles.actions}><Link prefetch={false} href="/gifts/crear" className={styles.button}>Crear una sorpresa ↗</Link><a href="#studio-tools" className={styles.secondary}>Descubrir el estudio ↓</a></div>
      <Stage enabled={enabled} settings={settings('hero')} label="Seis mascotas de fuego CitaFuego en un estudio con estrellas en movimiento"/>
      <div className={styles.stageCaption}><button type="button" className={styles.textLink} aria-pressed={enabled} onClick={()=>{userChoice.current=true;setEnabled(v=>!v);}}>{enabled?"Desactivar 3D":"Activar estudio 3D"}</button><span>01 — El estudio</span><span>Regalos · Cultura · Creación</span></div>
    </section>
    <section id="studio-tools" className={styles.section}>
      <p className={styles.eyebrow}>06 / MÓDULOS CONECTADOS</p><h2>Todo un universo.<br/>Una sola entrada.</h2>
      <div className={styles.tools}>{names.map((name,i)=><Link prefetch={false} href={links[i]} key={name} className={styles.tool}>
        <span className={styles.toolIcon} style={{'--robot-color':colors[i]} as CSSProperties}>{['✦','▤','☷','◉','✧','⌘'][i]}</span><strong>{name}</strong><small>{descriptions[i]}</small><span className={styles.arrow}>↗</span>
      </Link>)}</div>
    </section>
    <section className={styles.story} data-scene-side={active===1||active===2||active===4?"right":"left"} aria-label="Recorrido por el estudio">
      <div className={styles.sticky}>
        <Stage enabled={enabled} settings={settings(steps[active].mode)} label={steps[active].title}/>
        <div className={styles.sceneNote} aria-hidden="true" data-note={steps[active].mode}>
          <small>VISTA ILUSTRATIVA</small><strong>{sceneNotes[active].title}</strong>
          {sceneNotes[active].items.map((item,i)=><span key={item}><i>{String(i+1).padStart(2,'0')}</i>{item}</span>)}
        </div>
        <div className={styles.glass}><span>{steps[active].kicker}</span><strong>{steps[active].title}</strong><span>{String(active+1).padStart(2,'0')} / 05</span></div>
        <div className={styles.dots} aria-label="Escenas del recorrido">{steps.map((s,i)=><button key={s.mode} type="button" aria-label={s.title} aria-pressed={active===i} onClick={()=>{setActive(i);stepsRef.current?.querySelectorAll('[data-studio-step]')[i]?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}/>)}</div>
      </div>
      <div ref={stepsRef} className={styles.steps}>{steps.map((s,i)=><article key={s.mode} data-studio-step className={styles.step} data-current={active===i}>
        <p className={styles.eyebrow}>{s.kicker}</p><h2>{s.title}</h2><p>{s.copy}</p>
        {s.mode==='review'&&<div className={styles.confirm} data-approved={approved}>
          <small>Vista de demostración · no publica datos</small><strong>{approved?'Diseño confirmado':'¿Te gusta este diseño?'}</strong>
          <div className={styles.actions}><button className={styles.button} type="button" onClick={()=>setApproved(true)} aria-pressed={approved}>Confirmar</button><button className={styles.secondary} type="button" onClick={()=>setApproved(false)}>Ajustar</button></div>
        </div>}
        {s.mode==='whiteboard'&&<div className={styles.checklist}><span>✓ Elegir formato</span><span>✓ Añadir recuerdos</span><span>✓ Revisar y guardar</span><small>Ejemplo de flujo de trabajo</small></div>}
        <Link prefetch={false} className={styles.textLink} href={s.href}>{s.cta} ↗</Link>
      </article>)}</div>
    </section>
    <section id="studio-team" className={styles.section}>
      <p className={styles.eyebrow}>THE CITAFUEGO CREW</p><h2>Seis personalidades.<br/>Infinitas posibilidades.</h2>
      <Stage enabled={enabled} settings={settings('team')} label="Las seis llamas del estudio"/>
      <div className={styles.teamLabels}>{names.map((n,i)=><Link prefetch={false} key={n} href={links[i]}><span style={{background:colors[i]}}/>{n}</Link>)}</div>
    </section>
    <section className={styles.custom} aria-labelledby="custom-title">
      <div className={styles.customCopy}><p className={styles.eyebrow}>INTERACTIVE CUSTOMIZER</p><h2 id="custom-title">Tu personaje.<br/>Tu estilo.</h2><p>Elige cualquiera de las seis llamas de CitaFuego y cambia su color, expresión y acabado en tiempo real.</p>
        <fieldset><legend>Personaje</legend><div className={styles.options}>{names.map((name,i)=><button type="button" key={name} aria-label={"Seleccionar "+name} aria-pressed={customIndex===i} onClick={()=>setCustomIndex(i)}>{name}</button>)}</div></fieldset>
        <fieldset><legend>Color</legend><div className={styles.swatches}>{colors.map((c,i)=><button key={c} type="button" style={{background:c}} aria-label={['Naranja','Plata','Negro','Azul','Rojo','Violeta'][i]} aria-pressed={color===c} onClick={()=>setColor(c)}/>)}</div></fieldset>
        <fieldset><legend>Ojos</legend><div className={styles.options}>{([['calm','Sereno'],['happy','Feliz'],['focus','Concentrado']] as const).map(([v,n])=><button type="button" key={v} aria-pressed={eyes===v} onClick={()=>setEyes(v)}>{n}</button>)}</div></fieldset>
        <fieldset><legend>Acabado</legend><div className={styles.options}>{([['gloss','Brillante'],['matte','Mate'],['jelly','Gel translúcido']] as const).map(([v,n])=><button type="button" key={v} aria-pressed={finish===v} onClick={()=>setFinish(v)}>{n}</button>)}</div></fieldset>
        <button className={styles.textLink} type="button" onClick={()=>customize({color:colors[customIndex],eyes:'calm',finish:'gloss'})}>Restablecer ↺</button>
      </div>
      <Stage enabled={enabled} settings={settings('custom')} label="Vista previa de la mascota de fuego personalizada"/>
    </section>
    <section className={styles.section} id="studio-rooms">
      <p className={styles.eyebrow}>VIRTUAL STUDIO / 06 ROOMS</p><h2>El estudio, desde arriba.</h2><p>Explora los espacios y entra directamente a cada herramienta.</p>
      <div className={styles.rooms}><Stage enabled={enabled} onRoom={setRoom} settings={settings('rooms')} label="Vista isométrica de los seis espacios"/>
        <div className={styles.roomList}>{names.map((n,i)=><button key={n} type="button" aria-pressed={room===i} onFocus={()=>setRoom(i)} onPointerEnter={()=>setRoom(i)} onClick={()=>setRoom(i)}><span style={{background:colors[i]}}/>{n}<span>↗</span></button>)}
          <div className={styles.roomDetail} aria-live="polite"><strong>{names[room]}</strong><p>{descriptions[room]}</p><Link prefetch={false} href={links[room]} className={styles.button}>Entrar ↗</Link></div>
        </div>
      </div>
    </section>
    <section className={styles.cta}><Stage enabled={enabled} settings={settings('cta')} label="Dos mascotas de fuego del estudio"/><div><p className={styles.eyebrow}>MAKE IT YOURS</p><h2>¿Qué vas a crear hoy?</h2><p>Entra al universo CitaFuego y encuentra tu próximo proyecto.</p><div className={styles.actions}><Link prefetch={false} href="/shop" className={styles.button}>Explorar productos ↗</Link><Link prefetch={false} href="/gifts/navidad" className={styles.secondary}>Regalos de Navidad</Link></div></div></section>
  </div>;
}
