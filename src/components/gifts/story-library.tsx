'use client';
import {useState} from 'react';
import styles from './story.module.css';

type Entry={id:string;created_at:string;expires_at:string};
export function StoryLibrary(){
 const [entries,setEntries]=useState<Entry[]|null>(null);const [status,setStatus]=useState('');const [busy,setBusy]=useState(false);
 async function load(){setBusy(true);setStatus('');try{const res=await fetch('/api/gifts/story?mine=1',{cache:'no-store'});if(!res.ok)throw Error(res.status===401?'Inicia sesión para ver tus regalos.':'No se pudo cargar la lista.');const data=await res.json();setEntries(data.stories);}catch(error){setStatus(error instanceof Error?error.message:'No se pudo cargar.');}finally{setBusy(false);}}
 async function remove(id:string){if(busy||!window.confirm('¿Eliminar este regalo? Su enlace dejará de funcionar en nuevas visitas.'))return;setBusy(true);setStatus('');try{const res=await fetch('/api/gifts/story?id='+encodeURIComponent(id),{method:'DELETE'});if(!res.ok)throw Error('No se pudo eliminar.');setEntries(old=>old?.filter(e=>e.id!==id)??null);setStatus('Enlace revocado. Las copias que alguien haya guardado no se pueden retirar.');}catch(error){setStatus(error instanceof Error?error.message:'No se pudo eliminar.');}finally{setBusy(false);}}
 return <section className={styles.result}><h2>Mis regalos privados</h2><p>Consulta los regalos de tu cuenta y elimina los que ya no quieras compartir. El servidor no conserva la clave de lectura; guarda siempre el enlace completo.</p><button type="button" disabled={busy} onClick={()=>void load()}>{busy?'Procesando…':entries===null?'Ver mis regalos':'Actualizar lista'}</button>{entries&&<div>{entries.length===0?<p>No hay regalos guardados.</p>:entries.map(e=><article className={styles.item} key={e.id}><strong>Regalo · {e.id.slice(0,8)}</strong><p>Creado: {e.created_at.slice(0,10)} · Caduca: {e.expires_at.slice(0,10)}</p><button type="button" disabled={busy} onClick={()=>void remove(e.id)}>Eliminar regalo</button></article>)}</div>}<p role="status">{status}</p></section>;
}
