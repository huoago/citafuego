'use client';

import { useRef, useState, type FormEvent } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { parseTikTokLink, type TikTokAsset, type TikTokPost } from '@/lib/tiktok-download';
import styles from './tiktok.module.css';

const notices:Record<string,string>={
  invalid:'Pega un enlace a un video o a una publicación de fotos de TikTok.',
  unavailable:'No encontramos archivos para este enlace. Comprueba que la publicación siga siendo pública.',
  busy:'El servicio está recibiendo muchas consultas. Inténtalo de nuevo en unos segundos.',
  upstream:'El proveedor no respondió. Puedes volver a intentarlo en un momento.',
};

function label(asset:TikTokAsset) {
  if(asset.kind==='photo') return 'Foto '+asset.index;
  if(asset.kind==='audio') return 'Audio de la publicación';
  if(asset.kind==='hd') return asset.clean?'MP4 HD sin marca':'MP4 HD';
  if(asset.kind==='watermarked') return 'MP4 estándar';
  return asset.clean?'MP4 sin marca':'MP4';
}

export function TikTokDownloader(){
  const input=useRef<HTMLInputElement>(null);
  const [link,setLink]=useState('');
  const [status,setStatus]=useState('');
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState<TikTokPost|null>(null);
  const [searched,setSearched]=useState('');
  const [visibleCover,setVisibleCover]=useState(true);

  async function paste() {
    try {
      const pasted=await navigator.clipboard.readText();
      if(pasted) {
        setLink(pasted.slice(0,2048));
        setStatus('');
      }
    }catch{setStatus('Puedes pegar el enlace con Ctrl+V o desde el menú del teclado.');}
    input.current?.focus();
  }

  async function search(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(loading) return;
    const post=parseTikTokLink(link);
    setResult(null);
    setSearched('');
    setStatus('');
    if(!post){setStatus(notices.invalid);input.current?.focus();return;}
    setLoading(true);
    try{
      const response=await fetch('/api/tools/tiktok',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({link:post.url})});
      const data=await response.json();
      if(!response.ok){setStatus(notices[data.error]??notices.upstream);return;}
      setResult(data as TikTokPost);
      setSearched(post.url);
      setVisibleCover(true);
    }catch{setStatus(notices.upstream);}
    finally{setLoading(false);}
  }

  return <>
    <section className={styles.lookup} aria-labelledby="tiktok-form">
      <div className={styles.intro}>
        <span className={styles.icon}><InterfaceIcon name="video"/></span>
        <div><h2 id="tiktok-form">Descarga desde un enlace</h2><p>Videos MP4, audio y fotos. Gratis y sin cuenta.</p></div>
      </div>
      <form onSubmit={search} noValidate>
        <label htmlFor="tiktok-link">Enlace de TikTok</label>
        <div className={styles.fields}>
          <div className={styles.input}>
            <input id="tiktok-link" ref={input} type="text" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false}
              placeholder="https://www.tiktok.com/@usuario/video/…" maxLength={2048} value={link}
              onChange={event=>{setLink(event.target.value);setStatus('');}}/>
            <button type="button" onClick={()=>void paste()}>Pegar</button>
          </div>
          <button className={styles.search} type="submit" disabled={loading||!link.trim()}>{loading?'Buscando…':'Buscar descargas'} <InterfaceIcon name="right"/></button>
        </div>
        <p className={styles.note}>Admite enlaces directos y enlaces cortos de TikTok.</p>
      </form>
      <div aria-live="polite" role="status">
        {loading&&<p className={styles.status}>Consultando los archivos disponibles…</p>}
        {status&&<p className={styles.status}>{status}</p>}
        {result&&<p className={styles.srOnly}>{result.assets.length} archivos disponibles.</p>}
      </div>
    </section>
    {result&&<section className={styles.results} aria-labelledby="tiktok-results">
      <div className={styles.post}>
        {result.cover&&visibleCover?
          // eslint-disable-next-line @next/next/no-img-element -- Media previews already use a validated public CDN URL.
          <img src={result.cover} alt="" width={74} height={90} referrerPolicy="no-referrer" onError={()=>setVisibleCover(false)}/>
          : <span className={styles.fallback}><InterfaceIcon name="video"/></span>}
        <div><h2 id="tiktok-results">Archivos disponibles</h2>
          {result.title&&<p>{result.title}</p>}
          {result.author&&<p className={styles.note}>{result.author}{result.duration? ` · ${result.duration} s` : ''}</p>}
        </div>
        <a href={searched} target="_blank" rel="noreferrer" className={styles.original}>Abrir en TikTok <InterfaceIcon name="external"/></a>
      </div>
      <ul className={styles.files}>
        {result.assets.map(asset=><li key={asset.kind+'-'+asset.index}>
          <div><InterfaceIcon name={asset.kind==='photo'?'album':asset.kind==='audio'?'music':'video'}/><span>{label(asset)}</span></div>
          <div className={styles.fileActions}>
            <a href={asset.href} target="_blank" rel="noreferrer" className={styles.download} aria-label={`Descargar ${label(asset)}`}>Descargar</a>
            <a href={asset.direct} target="_blank" rel="noreferrer" aria-label={`Abrir fuente de ${label(asset)}`}>Fuente ↗</a>
          </div>
        </li>)}
      </ul>
    </section>}
  </>;
}
