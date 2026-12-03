'use client';
import {useState} from 'react';
import Link from 'next/link';
import {giftsApi} from '@/lib/gifts/client';
import {GiftCheckoutButton} from '@/components/gifts/gift-checkout-button';

export function GiftAdminView({slug}:{slug:string}){
  const [token,setToken]=useState('');
  const [data,setData]=useState<{found:boolean;project?:Record<string,unknown>;slots?:Record<string,unknown>[];shareStats?:{shares:number;clicks:number}}|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function open(t:string){
    setBusy(true);setError('');setNotice('');
    try{
      const d=await giftsApi.adminOpen(slug,t.trim());
      if(!d.found){setError('Calendario no encontrado.');return;}
      setData(d);setToken(t.trim());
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
    <div className="giftPanel">
      <h3>✨ Tema premium para este calendario</h3>
      <p>Dale un toque dorado a tu calendario. Se aplica a este enlace al completar el pago con Yape.</p>
      {typeof p.projectId==='string'?<GiftCheckoutButton sku="GIFT_CALENDAR_GOLD" projectId={p.projectId} creatorToken={token} session={slug}/>:null}
    </div>
    <div className="marketingActions"><button className="ghostButton" onClick={()=>{if(confirm('¿Archivar este calendario? Dejará de ser accesible por el enlace.'))act('archive');}}>Archivar calendario</button><Link className="ctaButton" href={`/gifts/s/${slug}`}>Ver como invitado</Link></div>
  </main>;
}
