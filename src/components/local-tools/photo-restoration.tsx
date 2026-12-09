'use client';
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from 'react';
import type {RestoreOptions} from '../../../public/restore-engine.mjs';
import styles from './photo-restoration.module.css';

type Preset='auto'|'portrait'|'damage'|'mono'|'neural';
const presets:Record<Preset,{label:string;description:string;options:RestoreOptions}>={
 auto:{label:'Automática',description:'Contraste, ruido y reparación de marcas estrechas.',options:{damage:.65,detail:.55,tone:.55,denoise:.6}},
 portrait:{label:'Retrato fiel',description:'Mejora suave que conserva los rasgos existentes; no reconstruye caras.',options:{damage:0,detail:.45,tone:.4,denoise:.6}},
 damage:{label:'Polvo y rayas',description:'Detecta marcas aisladas y rayas finas sobre regiones uniformes.',options:{damage:1,detail:.4,tone:.35,denoise:.6}},
 neural:{label:'Red neuronal local · experimental',description:'Modelo propio entrenado para reducir ruido; hasta 1200 px de entrada. No reconstruye rostros.',options:{neural:true,damage:0,detail:.22,tone:.25,denoise:.85}},
 mono:{label:'Blanco y negro',description:'Recupera el contraste y elimina dominantes de color.',options:{damage:.55,detail:.6,tone:.65,denoise:.5,monochrome:true}},
};
type Session={active:boolean;ticket:number;worker:Worker|null};
type WorkerReply={progress?:number;done?:boolean;buffer?:ArrayBuffer;repaired?:number;error?:string};

export function PhotoRestoration(){
 const [original,setOriginal]=useState('');const [result,setResult]=useState('');
 const [preset,setPreset]=useState<Preset>('auto');const [strength,setStrength]=useState(85);const [upscale,setUpscale]=useState(false);const [split,setSplit]=useState(50);
 const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [notice,setNotice]=useState('');const [dimensions,setDimensions]=useState('');
 const input=useRef<File|null>(null);const session=useRef<Session>({active:true,ticket:0,worker:null});
 useEffect(()=>{const life=session.current;life.active=true;return()=>{life.active=false;life.ticket++;life.worker?.terminate();life.worker=null;};},[]);
 useEffect(()=>()=>{if(original)URL.revokeObjectURL(original);},[original]);useEffect(()=>()=>{if(result)URL.revokeObjectURL(result);},[result]);
 function cancel(){const life=session.current;life.ticket++;life.worker?.terminate();life.worker=null;setBusy(false);setProgress(0);setNotice('Procesamiento cancelado. La foto original sigue intacta.');}
 function select(file:File|undefined){if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12_000_000){setNotice('Selecciona JPG, PNG o WebP de hasta 12 MB.');return;}
  const life=session.current;life.ticket++;life.worker?.terminate();life.worker=null;input.current=file;setOriginal(URL.createObjectURL(file));setResult('');setDimensions('');setBusy(false);setProgress(0);setNotice('');
 }
 async function restore(){
  const file=input.current;if(!file||busy)return;
  const life=session.current,ticket=++life.ticket;const valid=()=>life.active&&ticket===life.ticket;
  setBusy(true);setProgress(2);setNotice('');setResult('');setDimensions('');
  let bitmap:ImageBitmap|undefined;
  try{
   bitmap=await createImageBitmap(file);
   if(!valid())return;
   const maxSide=preset==='neural'?1200:2000;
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
   worker.postMessage({buffer:pixels.data.buffer,width:canvas.width,height:canvas.height,options:{...presets[preset].options,strength:strength/100}},[pixels.data.buffer]);
  }catch(error){if(valid()){life.worker?.terminate();life.worker=null;setBusy(false);setNotice(error instanceof Error?error.message:'No se pudo restaurar.');}}finally{bitmap?.close();}
 }
 return <section className={styles.root}>
 <header><small>CITAFUEGO RESTORE / ESTUDIO DE MEMORIA</small><h1>Devuelve luz a tus recuerdos.</h1><p>Recupera detalles de fotos antiguas sin enviarlas a un servidor. Un motor propio, gratuito y privado.</p></header>
 <div className={styles.workspace}><div className={styles.controls}>
 <label className={styles.upload}>Seleccionar fotografía<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{select(e.target.files?.[0]);e.target.value='';}}/></label>
 <fieldset disabled={busy}><legend>Modo de restauración</legend>{(Object.keys(presets) as Preset[]).map(id=><label className={styles.preset} key={id}><input type="radio" name="restore-preset" checked={preset===id} onChange={()=>setPreset(id)}/><span><strong>{presets[id].label}</strong><small>{presets[id].description}</small></span></label>)}</fieldset>
 <label>Intensidad · {strength}%<input type="range" min="0" max="100" disabled={busy} value={strength} onChange={e=>setStrength(Number(e.target.value))}/></label>
 <label><input type="checkbox" checked={upscale} disabled={busy} onChange={e=>setUpscale(e.target.checked)}/> Ampliar hasta 2× (interpolación)</label>
 <button type="button" className={styles.primary} disabled={!original||busy} onClick={()=>void restore()}>{busy?'Procesando…':'Restaurar en un clic'}</button>
 {busy&&<><progress aria-label="Progreso de restauración" value={progress} max={100}/><button type="button" onClick={cancel}>Cancelar</button></>}
 {result&&<a className={styles.primary} href={result} download="citafuego-foto-restaurada.jpg">Descargar resultado</a>}
 <p className={styles.notice} role="status">{notice}</p>
 <p className={styles.help}>Motor de procesamiento de imagen con modo neuronal experimental. No es IA generativa. No inventa rasgos faciales ni recupera zonas perdidas. Algunas rayas anchas o detalles reales pueden confundirse con daños; usa Retrato fiel para minimizar cambios.</p>
 <a href="/gifts/historia">Usar la foto en Nuestra historia ↗</a></div>
 <div className={styles.stage}>{original?<div className={styles.compare}><img src={original} alt="Fotografía original"/>{result&&<img className={styles.after} src={result} alt="Fotografía mejorada" style={{clipPath:'inset(0 0 0 '+split+'%)'}}/>}{result&&<div className={styles.division} style={{left:split+'%'}}/>}<span>ANTES</span>{result&&<span>DESPUÉS</span>}</div>:<div className={styles.empty}>♡<p>Tu recuerdo empieza aquí</p><small>JPG · PNG · WEBP</small></div>}{result&&<label>Comparar antes y después<input aria-label="Comparar antes y después" type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))}/><small>CitaFuego Restore · {dimensions}</small></label>}</div></div>
 </section>;
}
