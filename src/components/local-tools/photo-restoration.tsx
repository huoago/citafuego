'use client';
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import type {RestoreOptions} from '../../../public/restore-engine.mjs';
import styles from './photo-restoration.module.css';

type Preset='auto'|'portrait'|'damage'|'mono'|'neural'|'manual'|'deblur';
type Stroke={points:{x:number;y:number}[];radius:number};
const presets:Record<Preset,{label:string;description:string;options:RestoreOptions}>={
 auto:{label:'Automática',description:'Contraste, ruido y reparación de marcas estrechas.',options:{damage:.65,detail:.55,tone:.55,denoise:.6}},
 portrait:{label:'Retrato fiel',description:'Mejora suave que conserva los rasgos existentes; no reconstruye caras.',options:{damage:0,detail:.45,tone:.4,denoise:.6}},
 damage:{label:'Polvo y rayas',description:'Detecta marcas aisladas y rayas finas sobre regiones uniformes.',options:{damage:1,detail:.4,tone:.35,denoise:.6}},
 neural:{label:'Red neuronal local · experimental',description:'Modelo propio entrenado para reducir ruido; hasta 1200 px de entrada. No reconstruye rostros.',options:{neural:true,damage:0,detail:.22,tone:.25,denoise:.85}},
 deblur:{label:'Desenfoque suave · experimental',description:'Red neuronal propia para desenfoque leve; no recupera rasgos ausentes. Hasta 1200 px.',options:{deblur:true,damage:0,detail:0,tone:0,denoise:0}},
 manual:{label:'Reparación localizada',description:'Marca manchas o zonas dañadas con el pincel. Rellena por interpolación.',options:{}},
 mono:{label:'Blanco y negro',description:'Recupera el contraste y elimina dominantes de color.',options:{damage:.55,detail:.6,tone:.65,denoise:.5,monochrome:true}},
};
type Session={active:boolean;ticket:number;worker:Worker|null};
type WorkerReply={progress?:number;done?:boolean;buffer?:ArrayBuffer;repaired?:number;error?:string};

export function PhotoRestoration(){
 const [original,setOriginal]=useState('');const [result,setResult]=useState('');
 const [preset,setPreset]=useState<Preset>('auto');const [strength,setStrength]=useState(85);const [upscale,setUpscale]=useState(false);const [split,setSplit]=useState(50);
 const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [notice,setNotice]=useState('');const [dimensions,setDimensions]=useState('');
 const [strokes,setStrokes]=useState<Stroke[]>([]);const [brush,setBrush]=useState(3);const [ratio,setRatio]=useState(4/3);const drawing=useRef<number|null>(null);
 const input=useRef<File|null>(null);const session=useRef<Session>({active:true,ticket:0,worker:null});
 useEffect(()=>{const life=session.current;life.active=true;return()=>{life.active=false;life.ticket++;life.worker?.terminate();life.worker=null;};},[]);
 useEffect(()=>()=>{if(original)URL.revokeObjectURL(original);},[original]);useEffect(()=>()=>{if(result)URL.revokeObjectURL(result);},[result]);
 function cancel(){const life=session.current;life.ticket++;life.worker?.terminate();life.worker=null;setBusy(false);setProgress(0);setNotice('Procesamiento cancelado. La foto original sigue intacta.');}
 function select(file:File|undefined){if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12_000_000){setNotice('Selecciona JPG, PNG o WebP de hasta 12 MB.');return;}
  const life=session.current;life.ticket++;life.worker?.terminate();life.worker=null;input.current=file;setStrokes([]);drawing.current=null;setOriginal(URL.createObjectURL(file));setResult('');setDimensions('');setBusy(false);setProgress(0);setNotice('');
 }
 async function restore(){
  const file=input.current;if(!file||busy)return;
  if(preset==='manual'&&!strokes.length){setNotice('Marca primero una zona dañada sobre la foto.');return;}
  const life=session.current,ticket=++life.ticket;const valid=()=>life.active&&ticket===life.ticket;
  setBusy(true);setProgress(2);setNotice('');setResult('');setDimensions('');
  let bitmap:ImageBitmap|undefined;
  try{
   bitmap=await createImageBitmap(file);
   if(!valid())return;
   const maxSide=preset==='neural'||preset==='deblur'?1200:2000;
   const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height),Math.sqrt(4_000_000/(bitmap.width*bitmap.height)));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(bitmap.width*scale));canvas.height=Math.max(1,Math.floor(bitmap.height*scale));
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No se pudo abrir la foto.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();bitmap=undefined;
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
   const worker=new Worker('/restore-worker.mjs',{type:'module',name:'CitaFuego Restore'});life.worker=worker;
   worker.onerror=()=>{worker.terminate();if(life.worker===worker)life.worker=null;if(valid()){setBusy(false);setNotice('El motor local no pudo iniciarse. Prueba otro navegador.');}};
   worker.onmessage=async(event:MessageEvent<WorkerReply>)=>{
    if(!valid())return;
    const message=event.data;if(message.progress!==undefined){setProgress(Math.min(95,5+message.progress*.9));return;}
    worker.terminate();if(life.worker===worker)life.worker=null;
    try{
     if(message.error||!message.done||!message.buffer)throw Error(message.error||'Resultado incompleto.');
     ctx.putImageData(new ImageData(new Uint8ClampedArray(message.buffer),canvas.width,canvas.height),0,0);
     let output=canvas;
     if(upscale){const factor=Math.min(2,4096/Math.max(canvas.width,canvas.height),Math.sqrt(8_000_000/(canvas.width*canvas.height)));if(factor>1){output=document.createElement('canvas');output.width=Math.max(1,Math.floor(canvas.width*factor));output.height=Math.max(1,Math.floor(canvas.height*factor));const out=output.getContext('2d');if(!out)throw Error('No se pudo ampliar.');out.imageSmoothingEnabled=true;out.imageSmoothingQuality='high';out.drawImage(canvas,0,0,output.width,output.height);}}
     const blob=await new Promise<Blob|null>(resolve=>output.toBlob(resolve,'image/jpeg',.95));if(!blob)throw Error('No se pudo exportar.');
     if(valid()){setResult(URL.createObjectURL(blob));setDimensions(output.width+' × '+output.height+' px');setProgress(100);setNotice('Procesado en tu dispositivo. '+(message.repaired??0).toLocaleString('es-PE')+' píxeles detectados como posibles marcas y tratados. Revisa el resultado antes de compartir.');}
    }catch(error){if(valid())setNotice(error instanceof Error?error.message:'No se pudo exportar.');}
    finally{if(valid())setBusy(false);}
   };
   let mask:ArrayBuffer|undefined;
   if(preset==='manual'){
    const overlay=document.createElement('canvas');overlay.width=canvas.width;overlay.height=canvas.height;const m=overlay.getContext('2d');if(!m)throw Error('No se pudo crear la máscara.');
    m.strokeStyle='#fff';m.fillStyle='#fff';m.lineCap='round';m.lineJoin='round';
    for(const stroke of strokes){const radius=stroke.radius*Math.min(canvas.width,canvas.height);const first=stroke.points[0];m.beginPath();m.arc(first.x*canvas.width,first.y*canvas.height,radius,0,Math.PI*2);m.fill();m.beginPath();m.moveTo(first.x*canvas.width,first.y*canvas.height);for(const p of stroke.points.slice(1))m.lineTo(p.x*canvas.width,p.y*canvas.height);m.lineWidth=radius*2;m.stroke();}
    const rgba=m.getImageData(0,0,canvas.width,canvas.height).data;const binary=new Uint8Array(canvas.width*canvas.height);for(let i=0;i<binary.length;i++)binary[i]=rgba[i*4+3]>80?1:0;mask=binary.buffer;
   }
   worker.postMessage({buffer:pixels.data.buffer,width:canvas.width,height:canvas.height,options:{...presets[preset].options,strength:strength/100},mask},mask?[pixels.data.buffer,mask]:[pixels.data.buffer]);
  }catch(error){if(valid()){life.worker?.terminate();life.worker=null;setBusy(false);setNotice(error instanceof Error?error.message:'No se pudo restaurar.');}}finally{bitmap?.close();}
 }
 function point(e:PointerEvent<SVGSVGElement>){const b=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))};}
 function start(e:PointerEvent<SVGSVGElement>){if(busy||result||(e.pointerType==='mouse'&&e.button!==0)||drawing.current!==null)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drawing.current=e.pointerId;const p=point(e);setStrokes(old=>[...old,{points:[p],radius:brush/100}]);}
 function move(e:PointerEvent<SVGSVGElement>){if(drawing.current!==e.pointerId)return;const p=point(e);setStrokes(old=>{const last=old.at(-1);return last&&last.points.length<1200?[...old.slice(0,-1),{...last,points:[...last.points,p]}]:old;});}
 function end(e:PointerEvent<SVGSVGElement>){if(drawing.current===e.pointerId)drawing.current=null;}
 return <section className={styles.root}>
 <header><small>CITAFUEGO RESTORE / ESTUDIO DE MEMORIA</small><h1>Devuelve luz a tus recuerdos.</h1><p>Recupera detalles de fotos antiguas sin enviarlas a un servidor. Un motor propio, gratuito y privado.</p></header>
 <div className={styles.workspace}><div className={styles.controls}>
 <label className={styles.upload}>Seleccionar fotografía<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{select(e.target.files?.[0]);e.target.value='';}}/></label>
 <fieldset disabled={busy}><legend>Modo de restauración</legend>{(Object.keys(presets) as Preset[]).map(id=><label className={styles.preset} key={id}><input type="radio" name="restore-preset" checked={preset===id} onChange={()=>{setPreset(id);if(id==='manual'){setResult('');setNotice('');}}}/><span><strong>{presets[id].label}</strong><small>{presets[id].description}</small></span></label>)}</fieldset>
 {preset==='manual'?<><label>Pincel · {brush}%<input type="range" min="1" max="8" value={brush} disabled={busy} onChange={e=>setBrush(Number(e.target.value))}/></label><p>Pinta sobre la zona dañada (máx. 18% de la imagen).</p><button type="button" disabled={busy||!strokes.length} onClick={()=>{setStrokes(old=>old.slice(0,-1));setResult('');}}>Deshacer marca</button><button type="button" disabled={busy} onClick={()=>{setStrokes([]);setResult('');}}>Limpiar marcas</button>{result&&<button type="button" onClick={()=>setResult('')}>Seguir marcando</button>}</>:<label>Intensidad · {strength}%<input type="range" min="0" max="100" disabled={busy} value={strength} onChange={e=>setStrength(Number(e.target.value))}/></label>}
 <label><input type="checkbox" checked={upscale} disabled={busy} onChange={e=>setUpscale(e.target.checked)}/> Ampliar hasta 2× (interpolación)</label>
 <button type="button" className={styles.primary} disabled={!original||busy||(preset==='manual'&&!strokes.length)} onClick={()=>void restore()}>{busy?'Procesando…':'Restaurar en un clic'}</button>
 {busy&&<><progress aria-label="Progreso de restauración" value={progress} max={100}/><button type="button" onClick={cancel}>Cancelar</button></>}
 {result&&<a className={styles.primary} href={result} download="citafuego-foto-restaurada.jpg">Descargar resultado</a>}
 <p className={styles.notice} role="status">{notice}</p>
 <p className={styles.help}>Motor de procesamiento de imagen con modo neuronal experimental. No es IA generativa. No inventa rasgos faciales. La reparación localizada interpola zonas marcadas, sin recuperar información perdida. Algunas rayas anchas o detalles reales pueden confundirse con daños; usa Retrato fiel para minimizar cambios.</p>
 <a href="/gifts/historia">Usar la foto en Nuestra historia ↗</a></div>
 <div className={styles.stage}>{original?<div className={styles.compare} style={{aspectRatio:ratio}}><img src={original} alt="Fotografía original" onLoad={e=>{const im=e.currentTarget;if(im.naturalHeight)setRatio(im.naturalWidth/im.naturalHeight);}}/>{preset==='manual'&&!result&&<svg className={styles.brushOverlay} viewBox={'0 0 '+(ratio>=1?ratio*1000:1000)+' '+(ratio>=1?1000:1000/ratio)} aria-label="Marcar zona dañada" data-strokes={strokes.length} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}><rect x="0" y="0" width="100%" height="100%" fill="transparent" pointerEvents="all"/>{strokes.map((s,i)=>{const w=ratio>=1?ratio*1000:1000,h=ratio>=1?1000:1000/ratio,r=s.radius*1000;return <g key={i} fill="#fa4975" stroke="#fa4975" opacity=".55"><circle cx={s.points[0].x*w} cy={s.points[0].y*h} r={r}/><polyline fill="none" strokeWidth={r*2} strokeLinecap="round" strokeLinejoin="round" points={s.points.map(p=>p.x*w+','+p.y*h).join(' ')}/></g>;})}</svg>}{result&&<img className={styles.after} src={result} alt="Fotografía mejorada" style={{clipPath:'inset(0 0 0 '+split+'%)'}}/>}{result&&<div className={styles.division} style={{left:split+'%'}}/>}<span>ANTES</span>{result&&<span>DESPUÉS</span>}</div>:<div className={styles.empty}>♡<p>Tu recuerdo empieza aquí</p><small>JPG · PNG · WEBP</small></div>}{result&&<label>Comparar antes y después<input aria-label="Comparar antes y después" type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))}/><small>CitaFuego Restore · {dimensions}</small></label>}</div></div>
 </section>;
}
