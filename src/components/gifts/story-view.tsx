'use client';
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from 'react';
import {daysTogether,type Story} from '@/lib/gifts/story';
import styles from './story.module.css';

function Audio({source,title,record=false}:{source:string;title:string;record?:boolean}){
 const audio=useRef<HTMLAudioElement>(null);const [playing,setPlaying]=useState(false);const [position,setPosition]=useState(0);const [duration,setDuration]=useState(0);
 useEffect(()=>{const el=audio.current;if(!el||!source)return;let active=true;let url='';void fetch(source).then(r=>r.blob()).then(blob=>{if(!active)return;url=URL.createObjectURL(blob);el.src=url;}).catch(()=>{});return()=>{active=false;el.pause();el.removeAttribute('src');if(url)URL.revokeObjectURL(url);};},[source]);
 return <section className={styles.chapter}><small>{record?'MENSAJE DE VOZ':'NUESTRA CANCIÓN'}</small><h2>{title}</h2><div className={record?styles.wave:styles.disc} aria-hidden="true">{record?Array.from({length:44},(_,i)=><i key={i} style={{height:(12+Math.abs(Math.sin(i*2.7)*Math.cos(i*.21))*42)+'px',opacity:duration&&i/44<=position/duration?1:.35}}/>):<span>♪</span>}</div><audio ref={audio} preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}/><div className={styles.player}><button type="button" aria-label={playing?'Pausar '+title:'Reproducir '+title} onClick={()=>{const el=audio.current;if(el){if(el.paused)void el.play().catch(()=>{});else el.pause();}}}>{playing?'Ⅱ':'▶'}</button><input aria-label={'Posición de '+title} type="range" min={0} max={duration||1} step=".1" value={Math.min(position,duration||1)} onChange={e=>{if(audio.current)audio.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value));}}/><span>{Math.floor(position/60)}:{String(Math.floor(position%60)).padStart(2,'0')}</span></div></section>;
}
function Places({places}:{places:Story['places']}){
 const [active,setActive]=useState(0);const [realMap,setRealMap]=useState(false);const place=places[active]??places[0];
 const minLat=Math.min(...places.map(p=>p.lat))-.12,maxLat=Math.max(...places.map(p=>p.lat))+.12;
 const minLon=Math.min(...places.map(p=>p.lon))-.12,maxLon=Math.max(...places.map(p=>p.lon))+.12;
 const zoom=Math.max(1,Math.min(13,Math.floor(Math.log2(360/Math.max(maxLon-minLon,(maxLat-minLat)*1.5))-1)));
 const n=2**zoom;
 const merc=(lat:number)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n;
 const px=(lon:number)=>(lon+180)/360*n;
 const cx=(px(minLon)+px(maxLon))/2,cy=(merc(minLat)+merc(maxLat))/2;
 const left=Math.floor(cx)-1,top=Math.floor(cy)-1;
 return <section className={styles.chapter}><small>NUESTROS LUGARES</small><h2>El mapa de nuestra historia</h2><p>Cada lugar guarda un recuerdo.</p>
 <div className={styles.map}>
 {realMap&&<div className={styles.tiles} aria-hidden="true">{Array.from({length:9},(_,i)=>{const x=left+i%3,y=top+Math.floor(i/3);return y>=0&&y<n?<img key={i} src={'https://tile.openstreetmap.org/'+zoom+'/'+((x%n+n)%n)+'/'+y+'.png'} alt="" style={{left:(i%3)*100/3+'%',top:Math.floor(i/3)*100/3+'%'}}/>:null;})}</div>}
 <svg viewBox="0 0 300 300" aria-label="Ubicaciones de nuestros recuerdos" role="img">{!realMap&&[50,100,150,200,250].map(v=><path key={v} d={'M'+v+' 0V300 M0 '+v+'H300'} stroke="#c6aeab" strokeWidth=".6" fill="none"/>)}{places.map((p,i)=>{const x=realMap?(px(p.lon)-left)*100:20+(p.lon-minLon)/(maxLon-minLon)*260;const y=realMap?(merc(p.lat)-top)*100:280-(p.lat-minLat)/(maxLat-minLat)*260;return <g key={i}><circle cx={x} cy={y} r={active===i?12:9} fill={active===i?'#8e2547':'#bd6b83'} stroke="#fff" strokeWidth="1.5"/><text x={x} y={y+3.5} textAnchor="middle" fill="white" fontSize="10">{i+1}</text></g>;})}</svg>
 {realMap?<a className={styles.attribution} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>:<span className={styles.attribution}>Vista esquemática · coordenadas reales</span>}
 </div><button type="button" className={styles.secondary} onClick={()=>setRealMap(v=>!v)}>{realMap?'Ocultar mapa externo':'Cargar mapa OpenStreetMap (envía la zona al proveedor)'}</button>
 <div className={styles.placeList}>{places.map((p,i)=><button type="button" key={i} aria-pressed={active===i} onClick={()=>setActive(i)}>{i+1}. {p.name}</button>)}</div><article className={styles.memory}><h3>{place.name}</h3><p>{place.description}</p><a href={'https://www.openstreetmap.org/?mlat='+place.lat+'&mlon='+place.lon+'#map=14/'+place.lat+'/'+place.lon} target="_blank" rel="noreferrer">Ver ubicación exacta ↗</a></article></section>;
}
export function StoryView({story}:{story:Story}){
 const [opened,setOpened]=useState(false);const [photo,setPhoto]=useState(0);const [surprise,setSurprise]=useState(false);const [question,setQuestion]=useState(0);const [choice,setChoice]=useState<number|null>(null);const [error,setError]=useState('');const [unlocked,setUnlocked]=useState(false);
 const photos=story.photos;const current=story.questions[question];const touch=useRef(0);
 const advance=(delta:number)=>setPhoto(i=>(i+delta+photos.length)%photos.length);
 function answer(){if(!current||choice===null)return;if(choice!==current.correct){setError('Casi… inténtalo otra vez ♥');return;}setError('');setChoice(null);if(question+1===story.questions.length)setUnlocked(true);else setQuestion(i=>i+1);}
 if(!opened)return <div className={styles.opening}><small>CITAFUEGO · UN RECUERDO HECHO CON CARIÑO</small><button type="button" className={styles.heart} aria-label="Abrir nuestro regalo" onClick={()=>setOpened(true)}>♡</button><h2>Para {story.recipient}</h2><p>Toca el corazón para abrir un pedacito de nuestros recuerdos.</p></div>;
 return <article className={styles.story} data-story-opened>
 <header className={styles.cover}>{story.cover?<img src={story.cover} alt="Nuestra fotografía de portada"/>:null}<div><small>UN REGALO PARA TI</small><h1>{story.title}</h1><p>{story.sender} &amp; {story.recipient}</p><time>{story.since}</time></div></header>
 {story.song&&<Audio source={story.song} title={story.songTitle||'Nuestra canción'}/>}
 {photos.length>0&&<section className={styles.chapter}><small>GALERÍA</small><h2>Momentos que no se borran</h2><div className={styles.gallery} onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>35)advance(dx<0?1:-1);}}><img src={photos[photo%photos.length].src} alt={photos[photo%photos.length].caption||'Recuerdo '+(photo+1)}/><span>{photo+1}/{photos.length}</span></div><p>{photos[photo%photos.length].caption}</p><div className={styles.galleryControls}><button type="button" aria-label="Foto anterior" onClick={()=>advance(-1)}>‹</button>{photos.map((_,i)=><button type="button" key={i} aria-label={'Foto '+(i+1)} aria-pressed={i===photo} onClick={()=>setPhoto(i)}>●</button>)}<button type="button" aria-label="Foto siguiente" onClick={()=>advance(1)}>›</button></div></section>}
 {story.letter&&<section className={styles.chapter}><small>CARTA</small><h2>Para ti, mi amor</h2><div className={styles.letter}>{story.letter}</div><p>— {story.sender} ♥</p></section>}
 <section className={styles.chapter}><small>RECUERDOS</small><h2>Nuestra línea del tiempo</h2><div className={styles.counter}><strong>{daysTogether(story.since).toLocaleString('es-PE')}</strong><small>DÍAS JUNTOS</small><span>Desde {story.since}</span></div><div className={styles.timeline}>{[...story.events].sort((a,b)=>a.date.localeCompare(b.date)).map((e,i)=><article key={i} className={styles.memory}><time>{e.date}</time><h3>{e.title}</h3><p>{e.description}</p></article>)}</div></section>
 {story.voice&&<Audio source={story.voice} title={'De '+story.sender} record/>}
 {!!story.places.length&&<Places places={story.places}/>}
 <section className={styles.chapter}>{story.cover&&<img className={styles.closingPhoto} src={story.cover} alt="Nuestro recuerdo"/>}<h2>♥</h2><h2>{story.sender} y {story.recipient}</h2><p>{story.closing}</p></section>
 {story.voucher&&<section className={styles.chapter}><small>♥</small><h2>Una última sorpresa</h2>{!surprise?<><p>Pensabas que el regalo había terminado…</p><button type="button" className={styles.primary} onClick={()=>{setSurprise(true);setUnlocked(!story.questions.length);}}>Descubrir la sorpresa ♥</button></>:unlocked?<><div className={styles.voucher} data-voucher><small>VALE ESPECIAL · DE {story.sender}</small><h2>{story.voucher}</h2><p>— {story.sender}</p></div><button className={styles.secondary} type="button" onClick={()=>{setSurprise(false);setQuestion(0);setChoice(null);setUnlocked(false);}}>Volver al regalo</button></>:current?<div className={styles.quiz}><small>PREGUNTA {question+1} DE {story.questions.length}</small><h3>{current.prompt}</h3>{current.options.map((option,i)=><button type="button" key={i} className={styles.secondary} aria-pressed={choice===i} onClick={()=>setChoice(i)}>{option}</button>)}<button type="button" className={styles.primary} disabled={choice===null} onClick={answer}>Continuar</button><p role="status">{error}</p></div>:null}</section>}
 <footer className={styles.footer}>CITAFUEGO · HECHO CON CARIÑO</footer></article>;
}
