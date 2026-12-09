'use client';
import { freeAccess } from '@/lib/features/free-access';
import {useState} from 'react';
import Link from 'next/link';
import {giftsApi} from '@/lib/gifts/client';
import {GIFT_THEMES} from '@/lib/gifts/artwork';
import {editionNumber} from '@/lib/shop/edition-number';
import {MemoryBookStudio} from '@/components/gifts/memory-book-studio';
import {useGiftPoster} from '@/components/gifts/gift-poster';
import {GiftCheckoutButton} from '@/components/gifts/gift-checkout-button';

export function GiftAdminView({slug}:{slug:string}){
  const [token,setToken]=useState('');
  const [data,setData]=useState<{found:boolean;project?:Record<string,unknown>;slots?:Record<string,unknown>[];shareStats?:{shares:number;clicks:number}}|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [selectedTheme,setSelectedTheme]=useState('royal');
  const [editions,setEditions]=useState<{sku:string;id:string}[]|null>(null);
  const poster=useGiftPoster();

  async function refreshPurchases(project: string, key: string){
    try {
      const [lines,currentTheme]=await Promise.all([giftsApi.paidEditions(project,key).catch(()=>[]),giftsApi.getPaidTheme(slug)]);
      setEditions(lines);
      if (currentTheme && GIFT_THEMES.some((theme)=> theme.id===currentTheme)) setSelectedTheme(currentTheme);
    } catch {
      setEditions(null);
      setNotice('No se pudieron consultar tus compras. Vuelve a intentarlo.');
    }
  }

  async function open(t:string){
    setBusy(true);setError('');setNotice('');
    try{
      const d=await giftsApi.adminOpen(slug,t.trim());
      if(!d.found){setError('Calendario no encontrado.');return;}
      setData(d);setToken(t.trim());
      if(typeof d.project?.projectId==='string') await refreshPurchases(d.project.projectId,t.trim());
    }catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  async function act(action:'archive'|'delete_message',position?:number){
    try{
      await giftsApi.adminAction(slug,token,action,position);
      setNotice(action==='archive'?'Calendario archivado.':'Mensaje eliminado. La casilla vuelve a estar libre.');
      if(action==='archive')setData(null);
      else open(token);
    }catch(e){setError(String((e as Error).message));}
  }

  if(!data)return <main className="legalPage">
    <p className="eyebrow">CitaFuego Gifts · Administración</p>
    <h1>Administrar mi regalo</h1>
    <p>Ingresa la <strong>clave de administración</strong> que se mostró al crear el calendario.</p>
    <label>Clave de administración<input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="48 caracteres" autoComplete="off"/></label>
    {error?<p className="formError" role="alert">{error}</p>:null}
    <div className="marketingActions"><button className="ctaButton" disabled={busy||token.trim().length<10} onClick={()=>open(token)}>Abrir panel</button><Link className="ghostButton" href={`/gifts/s/${slug}`}>Ver calendario</Link></div>
  </main>;

  const slots=(data.slots??[]) as Record<string,unknown>[];
  const p=(data.project??{}) as Record<string,unknown>;
  const projectId = typeof p.projectId === 'string' ? p.projectId : null;
  const themePack = editions?.find((edition) => edition.sku === 'GIFT_THEME_PREMIUM');
  const gold = editions?.find((edition) => edition.sku === 'GIFT_CALENDAR_GOLD');
  const book = editions?.find((edition) => edition.sku === 'GIFT_MEMORY_BOOK_HD');
  const unlocked = slots.flatMap((slot) => !slot.locked && typeof slot.body === 'string' ? [slot.body] : []);
  return <main className="legalPage">
    <p className="eyebrow">CitaFuego Gifts · Administración</p>
    <h1>Panel de {String(p.creatorNickname??'mi regalo')}</h1>
    {notice?<p className="adminNotice success">{notice}</p>:null}
    {error?<p className="formError" role="alert">{error}</p>:null}
    <p>Enlace público: <code>https://citafuego.com/gifts/s/{slug}</code> · Compartidos: {data.shareStats?.shares??0} · Clics: {data.shareStats?.clicks??0}</p>
    <table className="adminTable">
      <thead><tr><th>#</th><th>Estado</th><th>Desbloqueo</th><th>Autor</th><th>Mensaje</th><th>Acción</th></tr></thead>
      <tbody>{slots.map((s,i)=><tr key={i}>
        <td>{String(s.position)}</td>
        <td>{s.filled?<b>Lleno</b>:'Libre'}</td>
        <td>{s.locked?new Date(String(s.unlockAt)).toLocaleString('es-PE'):'Desbloqueado'}</td>
        <td>{s.filled&&!s.anonymous?String(s.nickname??''):s.filled?'Anónimo':'—'}</td>
        <td>{s.body?String(s.body).slice(0,80):'—'}</td>
        <td>{s.filled?<button className="adminButton danger" onClick={()=>act('delete_message',Number(s.position))}>Eliminar</button>:null}</td>
      </tr>)}</tbody>
    </table>
    <p className="adminHint">Tú también ves los mensajes solo cuando llega su fecha de desbloqueo. El servidor nunca entrega el contenido antes de tiempo.</p>
    {projectId && <>
      <h2>Mejoras y descargas de este regalo</h2>
      <button type="button" className="ghostButton" onClick={()=>refreshPurchases(projectId,token)}>Actualizar ediciones</button>
      <section className="giftPanel">
        <h3>Tema premium de Navidad</h3>
        <p>Elige entre cinco paletas y aplica la que prefieras al enlace del regalo.</p>
        {freeAccess || themePack ? <>
          {themePack && <p>Número de edición <Link href={'/shop/verify?n='+editionNumber('G', themePack.id)}><code>{editionNumber('G', themePack.id)}</code></Link></p>}
          <label>Paleta del calendario<select value={selectedTheme} onChange={(event)=>setSelectedTheme(event.target.value)}>
            {GIFT_THEMES.map((theme)=><option value={theme.id} key={theme.id}>{theme.label}</option>)}
          </select></label>
          <button type="button" className="ctaButton" onClick={async ()=>{
            try {
              const saved=await (freeAccess ? giftsApi.setFreeTheme : giftsApi.setPaidTheme)(projectId,token,selectedTheme);
              setNotice(saved ? 'El tema ya está visible en el enlace del regalo.' : 'No se pudo aplicar el tema.');
            } catch { setNotice('No se pudo aplicar el tema.'); }
          }}>Aplicar paleta</button>
        </> : editions && <GiftCheckoutButton sku="GIFT_THEME_PREMIUM" projectId={projectId}
          creatorToken={token} session={slug} onCaptured={()=>refreshPurchases(projectId,token)}/>}
      </section>
      <section className="giftPanel">
        <h3>Calendario dorado</h3>
        <p>Descarga un póster dorado PNG numerado con el código QR que abre tu regalo.</p>
        {freeAccess || gold ? <>
          {gold && <p>Número de edición <Link href={'/shop/verify?n='+editionNumber('G', gold.id)}><code>{editionNumber('G', gold.id)}</code></Link></p>}
          <button type="button" className="ctaButton" disabled={poster.busy} onClick={()=>poster.downloadPoster({
            slug, title:`Calendario de ${String(p.creatorNickname)}`, ratio:'9:16', gold:true, edition:gold ? editionNumber('G', gold.id) : undefined,
          })}>Descargar póster dorado</button>
          {poster.notice && <p role="status">{poster.notice}</p>}
        </> : editions && <GiftCheckoutButton sku="GIFT_CALENDAR_GOLD" projectId={projectId}
          creatorToken={token} session={slug} onCaptured={()=>refreshPurchases(projectId,token)}/>}
      </section>
      <section className="giftPanel">
        <h3>Álbum conmemorativo HD</h3>
        <p>Personaliza tus páginas a partir de mensajes desbloqueados y fotos autorizadas. Descarga páginas PNG de alta resolución y el PDF completo.</p>
        {freeAccess || book ? <>
          {book && <p>Número de edición <Link href={'/shop/verify?n='+editionNumber('G', book.id)}><code>{editionNumber('G', book.id)}</code></Link></p>}
          <MemoryBookStudio edition={book ? editionNumber('G', book.id) : undefined} initialMessages={unlocked.join('\n\n').slice(0,14000)}/>
        </> : editions && <GiftCheckoutButton sku="GIFT_MEMORY_BOOK_HD" projectId={projectId}
          creatorToken={token} session={slug} onCaptured={()=>refreshPurchases(projectId,token)}/>}
      </section>
    </>}
    <div className="marketingActions"><button className="ghostButton" onClick={()=>{if(confirm('¿Archivar este calendario? Dejará de ser accesible por el enlace.'))act('archive');}}>Archivar calendario</button><Link className="ctaButton" href={`/gifts/s/${slug}`}>Ver como invitado</Link></div>
  </main>;
}
