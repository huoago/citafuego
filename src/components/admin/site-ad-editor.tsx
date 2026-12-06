'use client';

import { useState,type FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { adMediaBucket,safeAdUrl } from '@/lib/gifts/ad-slots';

type Creative={title:string;body:string;cta:string;link:string;image:string;video:string;start:string;end:string;active:boolean};

export function SiteAdEditor({slot,initial,save}: {slot:string;initial:Creative;save:(form:FormData)=>Promise<void>}) {
  const [image,setImage]=useState(initial.image);
  const [video,setVideo]=useState(initial.video);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  async function upload(file:File|undefined,kind:'image'|'video') {
    if(!file) return;
    if(!file.type.startsWith(kind+'/')) {setNotice('Selecciona un archivo del tipo indicado.');return;}
    setBusy(true);setNotice('');
    try {
      const result=await fetch('/api/admin/ad-media',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:file.type,size:file.size})});
      if(!result.ok) throw Error('upload');
      const intent=await result.json() as {path:string;token:string;url:string};
      const {error}=await createClient().storage.from(adMediaBucket).uploadToSignedUrl(intent.path,intent.token,file,{contentType:file.type});
      if(error) throw error;
      if(kind==='image') setImage(intent.url); else setVideo(intent.url);
      setNotice('Archivo listo. Guarda para aplicar el anuncio.');
    } catch {setNotice('La carga falló. Usa JPG, PNG o WebP hasta 5 MB, o MP4/WebM hasta 20 MB.');}
    finally {setBusy(false);}
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy||saving) return;
    setSaving(true);
    try {await save(new FormData(event.currentTarget));}
    finally {setSaving(false);}
  }
  const photo=safeAdUrl(image),clip=safeAdUrl(video);
  return <form className="adminForm" onSubmit={submit}>
    <input type="hidden" name="slot" value={slot}/>
    <div className="adminSplit">
      <label>Título<input name="title" maxLength={100} defaultValue={initial.title}/></label>
      <label>Texto del enlace<input name="cta" maxLength={45} defaultValue={initial.cta}/></label>
    </div>
    <label>Texto del anuncio<textarea name="body" maxLength={700} rows={4} defaultValue={initial.body}/></label>
    <label>Destino del enlace<input name="link" type="url" maxLength={1500} defaultValue={initial.link} placeholder="https://"/></label>
    <div className="adminSplit">
      <div><label>URL de foto o portada<input name="image" type="url" maxLength={1500} value={image} onChange={e=>setImage(e.target.value)}/></label>
        <label>Subir foto<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>void upload(e.target.files?.[0],'image')}/></label></div>
      <div><label>URL de video directo<input name="video" type="url" maxLength={1500} value={video} onChange={e=>setVideo(e.target.value)}/></label>
        <label>Subir video<input type="file" disabled={busy} accept="video/mp4,video/webm" onChange={e=>void upload(e.target.files?.[0],'video')}/></label></div>
    </div>
    {clip ? <video className="merchantAdMedia" src={clip} poster={photo??undefined} controls preload="none" playsInline/>
      : photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Advertisement URLs are entered by an administrator.
        <img className="merchantAdMedia" src={photo} alt="Vista previa del anuncio"/>
      ) : null}
    <div className="adminSplit">
      <label>Publicar desde (Lima)<input name="start" type="datetime-local" defaultValue={initial.start}/></label>
      <label>Publicar hasta (Lima)<input name="end" type="datetime-local" defaultValue={initial.end}/></label>
    </div>
    <label className="checkboxRow"><input type="checkbox" name="active" defaultChecked={initial.active}/>Publicar anuncio</label>
    <button className="ctaButton" disabled={busy||saving}>{busy?'Subiendo…':saving?'Guardando…':'Guardar anuncio'}</button>
    {notice&&<p role="status">{notice}</p>}
  </form>;
}
