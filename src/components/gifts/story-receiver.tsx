'use client';
import {useEffect,useState} from 'react';
import {decryptStory,type Story} from '@/lib/gifts/story';
import {StoryView} from './story-view';
import styles from './story.module.css';
export function StoryReceiver(){
 const [story,setStory]=useState<Story|null>(null);const [status,setStatus]=useState('Abriendo tu regalo…');
 useEffect(()=>{const controller=new AbortController();let active=true;const secret=location.hash.slice(1).split('.');if(secret.length!==2||!(/^[A-Za-z0-9_-]{32}$/.test(secret[0]))||!(/^[A-Za-z0-9_-]{43}$/.test(secret[1]))){queueMicrotask(()=>{if(active)setStatus('El enlace está incompleto. Pide a quien te envió el regalo el enlace original.');});return()=>{active=false;};}
 void fetch('/api/gifts/story?id='+encodeURIComponent(secret[0]),{cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)throw Error(response.status===404?'Este regalo ha caducado o fue eliminado.':'No podemos abrir el regalo en este momento.');return decryptStory(await response.json(),secret[1]);}).then(result=>{if(active)setStory(result);}).catch(error=>{if(active)setStatus(error instanceof Error&&error.name!=='OperationError'?error.message:'La clave no corresponde al regalo.');});return()=>{active=false;controller.abort();};},[]);
 return <main className={styles.receiver} data-story-recipient>{story?<StoryView story={story}/>:<p role="status">{status}</p>}</main>;
}
