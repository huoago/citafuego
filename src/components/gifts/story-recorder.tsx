'use client';
import {useEffect,useRef,useState} from 'react';
import styles from './story.module.css';

const limit=760000;
export function StoryRecorder({onAudio}:{onAudio:(file:File)=>void}){
 const [status,setStatus]=useState('');const [recording,setRecording]=useState(false);const [pending,setPending]=useState(false);const [seconds,setSeconds]=useState(0);
 const session=useRef<{recorder:MediaRecorder;stream:MediaStream;discard:boolean;timer:number}|null>(null);
 const alive=useRef(true);const requesting=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;const active=session.current;if(active){active.discard=true;window.clearInterval(active.timer);if(active.recorder.state!=='inactive')active.recorder.stop();active.stream.getTracks().forEach(track=>track.stop());session.current=null;}};},[]);
 function stop(discard=false){const active=session.current;if(!active)return;active.discard=discard;if(active.recorder.state!=='inactive')active.recorder.stop();window.clearInterval(active.timer);active.stream.getTracks().forEach(t=>t.stop());}
 async function start(){
  if(session.current||requesting.current)return;
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setStatus('Tu navegador no permite grabar aquí. Puedes cargar un archivo de voz.');return;}
  requesting.current=true;setPending(true);setStatus('');
  let stream:MediaStream|undefined;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(!alive.current){stream.getTracks().forEach(t=>t.stop());return;}
   const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
   const recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:32000});
   const chunks:Blob[]=[];let size=0;const started=Date.now();
   const active={recorder,stream,discard:false,timer:0};session.current=active;
   recorder.ondataavailable=e=>{if(e.data.size){size+=e.data.size;chunks.push(e.data);if(size>limit&&recorder.state!=='inactive')stop();}};
   recorder.onerror=()=>{stop(true);if(alive.current)setStatus('No se pudo grabar. Puedes cargar un archivo de voz.');};
   recorder.onstop=()=>{window.clearInterval(active.timer);active.stream.getTracks().forEach(t=>t.stop());if(session.current===active)session.current=null;if(!alive.current)return;setRecording(false);if(active.discard)return;const type=(recorder.mimeType||chunks[0]?.type||'audio/webm').split(';')[0];const blob=new Blob(chunks,{type});if(!blob.size||blob.size>limit){setStatus('La grabación supera el límite o está vacía. Graba un mensaje más corto.');return;}onAudio(new File([blob],'mensaje.'+(type==='audio/mp4'?'m4a':type==='audio/ogg'?'ogg':'webm'),{type}));setStatus('Mensaje grabado. Puedes revisarlo en la vista previa.');};
   recorder.start(250);setSeconds(0);setRecording(true);
   active.timer=window.setInterval(()=>{const elapsed=Math.floor((Date.now()-started)/1000);if(alive.current)setSeconds(elapsed);if(elapsed>=60)stop();},250);
  }catch{stream?.getTracks().forEach(t=>t.stop());session.current=null;if(alive.current)setStatus('No se pudo acceder al micrófono. Comprueba el permiso o carga un archivo.');}
  finally{requesting.current=false;if(alive.current)setPending(false);}
 }
 return <div className={styles.recorder}><small>GRABAR UN MENSAJE PERSONAL · MÁX. 60 S</small>{recording?<div className={styles.actions}><span aria-live="off">● {seconds} s</span><button type="button" onClick={()=>stop()}>Terminar grabación</button><button type="button" onClick={()=>{stop(true);setStatus('Grabación descartada.');}}>Descartar</button></div>:<button type="button" disabled={pending} onClick={()=>void start()}>{pending?'Esperando permiso…':'Grabar mensaje de voz'}</button>}<p role="status">{status}</p></div>;
}
