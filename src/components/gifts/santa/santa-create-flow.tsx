'use client';
import {useState} from 'react';
import Link from 'next/link';
import {santaApi,santaLocal} from '@/lib/gifts/santa-client';
import {canvasBlob,downloadArtwork} from '@/lib/gifts/artwork';

export function SantaCreateFlow(){
  const [step,setStep]=useState(0);
  const [form,setForm]=useState({name:'',organizer:'',budgetMin:'',budgetMax:'',currency:'PEN',exchangeDate:'',drawDate:'',description:'',noReciprocal:true,allowExclusions:true});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [namesText,setNamesText]=useState('');
  const [created,setCreated]=useState<{slug:string;adminToken:string}|null>(null);
  const [participants,setParticipants]=useState<{name:string;accessToken:string}[]>([]);
  const [drawResult,setDrawResult]=useState<null|{ok:boolean;alreadyDrawn:boolean;participants:number}>(null);
  const [notice,setNotice]=useState('');
  const local=santaLocal();

  async function create(){
    if(!form.name.trim()||!form.organizer.trim()){setError('Escribe el nombre del evento y tu nombre.');return;}
    const exchangeDate=form.exchangeDate ? form.exchangeDate+'T12:00:00-05:00' : undefined;
    const drawDate=form.drawDate ? form.drawDate+':00-05:00' : undefined;
    if(drawDate&&(Date.parse(drawDate)<=Date.now()||(exchangeDate&&Date.parse(drawDate)>=Date.parse(exchangeDate)))){
      setError('El sorteo automático debe quedar en el futuro y antes del intercambio.');return;
    }
    if(form.budgetMin&&form.budgetMax&&Number(form.budgetMin)>Number(form.budgetMax)){setError('El presupuesto mínimo debe ser menor o igual al máximo.');return;}
    setBusy(true);setError('');
    try{
      const r=await santaApi.createEvent({
        p_name:form.name.trim(),p_organizer_nickname:form.organizer.trim(),
        p_budget_min:form.budgetMin?Number(form.budgetMin):undefined,
        p_budget_max:form.budgetMax?Number(form.budgetMax):undefined,
        p_budget_currency:form.currency,p_exchange_date:exchangeDate,p_draw_date:drawDate,
        p_draw_mode:drawDate?'scheduled':'manual',p_registration_deadline:drawDate,p_allow_late_join:false,
        p_description:form.description||undefined,p_no_reciprocal:form.noReciprocal,p_allow_exclusions:form.allowExclusions,
      });
      local.setAdminToken(r.shareSlug,r.adminToken);
      setCreated({slug:r.shareSlug,adminToken:r.adminToken});
      setStep(1);
    }catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  async function addNames(){
    const names=namesText.split(/\r?\n|,/).map(s=>s.trim()).filter(Boolean);
    if(!names.length){setError('Pega los nombres (uno por línea o separados por coma).');return;}
    setBusy(true);setError('');
    try{
      const r=await santaApi.addParticipants(created!.slug,names);
      setParticipants(p=>[...p,...r.participants]);
      setNamesText('');
    }catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  async function doDraw(){
    setBusy(true);setError('');
    try{
      const r=await santaApi.draw(created!.slug,created!.adminToken);
      setDrawResult(r);
      setStep(3);
    }catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  async function downloadInvite(){
    if(!created)return;
    try{
      const {toCanvas}=await import('qrcode');
      const canvas=document.createElement('canvas');
      await toCanvas(canvas,'https://citafuego.com/gifts/amigo-secreto/e/'+created.slug,{width:720,margin:4});
      downloadArtwork(await canvasBlob(canvas),'invitacion-amigo-secreto.png');
    }catch{setNotice('No se pudo descargar el código QR. Puedes copiar el enlace.');}
  }

  if(step===1)return <section className="giftPanel">
    <p className="eyebrow">Paso 2 de 3 · Invita participantes</p>
    <h2>{form.name}</h2>
    <p>Enlace para compartir: <input readOnly value={`https://citafuego.com/gifts/amigo-secreto/e/${created!.slug}`} onFocus={e=>e.currentTarget.select()}/></p>
    <div className="marketingActions">
      <a className="ghostButton" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent('Únete a nuestro Amigo Secreto https://citafuego.com/gifts/amigo-secreto/e/'+created!.slug)}`}>Enviar por WhatsApp</a>
      <button className="ghostButton" onClick={downloadInvite}>Descargar QR de la invitación</button>
      <Link className="ghostButton" href={`/gifts/amigo-secreto/e/${created!.slug}`}>Abrir la invitación</Link>
    </div>
    <p className="giftHint">Cada invitado puede inscribirse con el enlace. El código de administración se queda contigo.</p>
    {form.drawDate&&<p>Registramos la fecha del sorteo. La revisión automática es diaria.</p>}
    {notice&&<p role="status">{notice}</p>}
    <p className="giftTokenBox">🔑 <strong>Clave de administración:</strong> <code>{created!.adminToken}</code> <small>(guárdala para gestionar el sorteo)</small></p>
    <label>Pega los nombres (uno por línea o por coma)<textarea rows={6} value={namesText} onChange={e=>setNamesText(e.target.value)} placeholder={'María\nJuan\nRosa\n...'}/></label>
    <button className="ctaButton" disabled={busy} onClick={addNames}>{busy?'Añadiendo…':'Añadir participantes'}</button>
    {participants.length>0?<>
      <h3>Participantes ({participants.length})</h3>
      <ul>{participants.map((p)=><li key={p.accessToken}>{p.name} · <code>{p.accessToken}</code></li>)}</ul>
      <p className="giftHint">Envía cada código por separado a la persona indicada. Un código solo abre el resultado de su participante.</p>
    </>:null}
    {!form.drawDate&&<button className="ctaButton" disabled={busy} onClick={doDraw}>{busy?'Sorteando…':'Realizar sorteo (mínimo 3 invitados)'}</button>}
    {error?<p className="formError" role="alert">{error}</p>:null}
  </section>;

  if(step===3)return <section className="giftPanel">
    <p className="eyebrow">Paso 3 de 3 · Sorteo completado</p>
    <h2>🎁 ¡Sorteo realizado!</h2>
    <p>Se asignaron <strong>{drawResult?.participants}</strong> participantes de forma secreta. Nadie puede verse a sí mismo. Cada participante usa su enlace personal para descubrir a quién regalar.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href={`/gifts/amigo-secreto/e/${created!.slug}`}>Ver página del evento</Link>
      <Link className="ghostButton" href="/gifts/amigo-secreto">Crear otro Amigo Secreto</Link>
    </div>
  </section>;

  return <section className="giftPanel">
    <p className="eyebrow">Paso 1 de 3 · Crear evento</p>
    <h2>Organiza tu Amigo Secreto</h2>
    <label>Nombre del evento<input value={form.name} maxLength={80} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Navidad de la oficina"/></label>
    <label>Tu nombre<input value={form.organizer} maxLength={40} onChange={e=>setForm(f=>({...f,organizer:e.target.value}))} placeholder="Ana"/></label>
    <div className="giftRow2">
      <label>Presupuesto mínimo<input type="number" min={0} value={form.budgetMin} onChange={e=>setForm(f=>({...f,budgetMin:e.target.value}))} placeholder="20"/></label>
      <label>Presupuesto máximo<input type="number" min={0} value={form.budgetMax} onChange={e=>setForm(f=>({...f,budgetMax:e.target.value}))} placeholder="100"/></label>
    </div>
    <div className="giftRow2">
      <label>Moneda<select value={form.currency} onChange={e=>setForm(f=>({...f,currency:e.target.value}))}><option value="PEN">S/ PEN</option><option value="USD">US$ USD</option><option value="EUR">€ EUR</option></select></label>
      <label>Fecha de intercambio<input type="date" value={form.exchangeDate} onChange={e=>setForm(f=>({...f,exchangeDate:e.target.value}))}/></label>
    </div>
    <label>Sorteo automático (opcional, hora de Lima)<input type="datetime-local" value={form.drawDate} onChange={e=>setForm(f=>({...f,drawDate:e.target.value}))}/></label>
    <label>Descripción (opcional)<input value={form.description} maxLength={300} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Intercambio entre colegas"/></label>
    <label className="checkboxRow"><input type="checkbox" checked={form.noReciprocal} onChange={e=>setForm(f=>({...f,noReciprocal:e.target.checked}))}/><span>Evitar que dos personas se regalen entre sí</span></label>
    <label className="checkboxRow"><input type="checkbox" checked={form.allowExclusions} onChange={e=>setForm(f=>({...f,allowExclusions:e.target.checked}))}/><span>Permitir exclusiones (ej. parejas no se regalen)</span></label>
    {error?<p className="formError" role="alert">{error}</p>:null}
    <button className="ctaButton" disabled={busy} onClick={create}>{busy?'Creando…':'Crear evento gratis'}</button>
  </section>;
}
