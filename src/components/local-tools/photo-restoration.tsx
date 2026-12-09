'use client';
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from 'react';
import {enhancePhoto,photoLimit} from '@/lib/photo-restoration';
import styles from './photo-restoration.module.css';

export function PhotoRestoration(){
 const [original,setOriginal]=useState('');const [result,setResult]=useState('');const [mode,setMode]=useState<'local'|'ai'>('local');const [available,setAvailable]=useState(false);
 const [strength,setStrength]=useState(65);const [fidelity,setFidelity]=useState(80);const [split,setSplit]=useState(50);const [consent,setConsent]=useState(false);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');const [engine,setEngine]=useState('');
 const input=useRef<File|null>(null);const generation=useRef(0);const active=useRef(true);const request=useRef<AbortController|null>(null);
 useEffect(()=>{active.current=true;const controller=new AbortController();void fetch('/api/tools/photo-restoration',{signal:controller.signal,cache:'no-store'}).then(r=>r.json()).then(d=>{if(active.current)setAvailable(d.available===true);}).catch(()=>{});return()=>{active.current=false;generation.current++;controller.abort();request.current?.abort();};},[]);
 useEffect(()=>()=>{if(original)URL.revokeObjectURL(original);},[original]);useEffect(()=>()=>{if(result)URL.revokeObjectURL(result);},[result]);
 function select(file:File|undefined){if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12_000_000){setNotice('Selecciona una foto JPG, PNG o WebP de hasta 12 MB.');return;}
  generation.current++;request.current?.abort();input.current=file;setOriginal(URL.createObjectURL(file));setResult('');setEngine('');setConsent(false);setBusy(false);setNotice('');
 }
 async function restore(){
  const file=input.current;if(!file||busy)return;
  if(mode==='ai'&&(!available||!consent))return;
  const ticket=++generation.current;setBusy(true);setNotice('');setResult('');setEngine('');
  try{
   if(mode==='local'){
    const bitmap=await createImageBitmap(file);
    try{const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No se pudo abrir la foto.');
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
     await new Promise<void>(resolve=>window.setTimeout(resolve,40));if(ticket!==generation.current)return;
     const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);pixels.data.set(enhancePhoto(pixels.data,canvas.width,canvas.height,strength/100));ctx.putImageData(pixels,0,0);
     const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));if(!blob)throw Error('No se pudo exportar.');
     if(active.current&&ticket===generation.current){setResult(URL.createObjectURL(blob));setEngine('Mejora local · no IA');setNotice('Foto mejorada en tu dispositivo. El original permanece intacto.');}
    }finally{bitmap.close();}
   }else{
    if(file.size>photoLimit)throw Error('La restauración IA admite hasta 3,5 MB. Reduce el tamaño de la foto.');
    const controller=new AbortController();request.current=controller;
    const response=await fetch('/api/tools/photo-restoration?fidelity='+fidelity/100,{method:'POST',headers:{'Content-Type':file.type},body:file,signal:controller.signal});
    if(!response.ok)throw Error(response.status===401?'Inicia sesión para acceder al piloto.':response.status===403?'La prueba CodeFormer está limitada a cuentas autorizadas.':'El servicio de restauración no está disponible o no pudo procesar esta imagen.');
    if(response.headers.get('X-Restoration-Model')!=='CodeFormer')throw Error('No se pudo verificar el motor de restauración.');
    const blob=await response.blob();if(active.current&&ticket===generation.current){setResult(URL.createObjectURL(blob));setEngine('CodeFormer · restauración facial');setNotice('Resultado recibido. Comprueba que los rasgos se conservan antes de compartir.');}
   }
  }catch(e){if(active.current&&ticket===generation.current)setNotice(e instanceof Error?e.message:'No se pudo restaurar la foto.');}
  finally{if(active.current&&ticket===generation.current)setBusy(false);}
 }
 return <section className={styles.root}>
 <header><small>CITAFUEGO / LABORATORIO DE RECUERDOS</small><h1>Devuelve luz a tus recuerdos.</h1><p>Restaura fotos antiguas y conserva el archivo original. Compara cada detalle antes de descargar.</p></header>
 <div className={styles.workspace}><div className={styles.controls}><label className={styles.upload}>Seleccionar fotografía<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{select(e.target.files?.[0]);e.target.value='';}}/></label>
 <fieldset><legend>Motor de mejora</legend><label><input type="radio" name="restore-engine" checked={mode==='local'} onChange={()=>setMode('local')}/> Mejora local · sin subir archivos</label><label><input type="radio" name="restore-engine" checked={mode==='ai'} disabled={!available} onChange={()=>setMode('ai')}/> CodeFormer · {available?'piloto autorizado':'pendiente de licencia y servicio'}</label></fieldset>
 {mode==='local'?<label>Intensidad · {strength}%<input type="range" min="0" max="100" value={strength} onChange={e=>setStrength(Number(e.target.value))}/></label>:<><label>Fidelidad facial · {fidelity}%<input type="range" min="0" max="100" value={fidelity} onChange={e=>setFidelity(Number(e.target.value))}/></label><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autorizo enviar esta foto al servicio de IA para procesarla.</label></>}
 <button type="button" className={styles.primary} disabled={!original||busy||(mode==='ai'&&(!available||!consent))} onClick={()=>void restore()}>{busy?'Procesando…':'Restaurar en un clic'}</button>
 {result&&<a className={styles.primary} href={result} download="citafuego-foto-restaurada.jpg">Descargar resultado</a>}
 <p className={styles.notice} role="status">{notice}</p><p className={styles.help}>La mejora local ajusta contraste, ruido y nitidez. No reconstruye rostros ni elimina daños físicos complejos. La IA puede inventar detalles.</p>
 <a href="/gifts/historia">Usar la foto en Nuestra historia ↗</a></div>
 <div className={styles.stage}>{original?<div className={styles.compare}><img src={original} alt="Fotografía original"/>{result&&<img className={styles.after} src={result} alt="Fotografía mejorada" style={{clipPath:'inset(0 0 0 '+split+'%)'}}/>}{result&&<div className={styles.division} style={{left:split+'%'}}/>}<span>ANTES</span>{result&&<span>DESPUÉS</span>}</div>:<div className={styles.empty}>♡<p>Tu recuerdo empieza aquí</p><small>JPG · PNG · WEBP</small></div>}{result&&<label>Comparar antes y después<input aria-label="Comparar antes y después" type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))}/><small>{engine}</small></label>}</div></div>
 </section>;
}
