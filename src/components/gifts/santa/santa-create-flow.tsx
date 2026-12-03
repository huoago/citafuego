'use client';
import {useState} from 'react';
import Link from 'next/link';
import {santaApi,santaLocal} from '@/lib/gifts/santa-client';

export function SantaCreateFlow(){
  const [step,setStep]=useState(0);
  const [form,setForm]=useState({name:'',organizer:'',budgetMin:'',budgetMax:'',currency:'PEN',exchangeDate:'',description:'',noReciprocal:true,allowExclusions:true});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [namesText,setNamesText]=useState('');
  const [created,setCreated]=useState<{slug:string;adminToken:string}|null>(null);
  const [participants,setParticipants]=useState<{name:string;accessToken:string}[]>([]);
  const [drawResult,setDrawResult]=useState<null|{ok:boolean;alreadyDrawn:boolean;participants:number}>(null);
  const local=santaLocal();

  async function create(){
    if(!form.name.trim()||!form.organizer.trim()){setError('Escribe el nombre del evento y tu nombre.');return;}
    setBusy(true);setError('');
    try{
      const r=await santaApi.createEvent({
        p_name:form.name.trim(),p_organizer_nickname:form.organizer.trim(),
        p_budget_min:form.budgetMin?Number(form.budgetMin):undefined,
        p_budget_max:form.budgetMax?Number(form.budgetMax):undefined,
        p_budget_currency:form.currency,p_exchange_date:form.exchangeDate||undefined,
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

  if(step===1)return <section className="giftPanel">
    <p className="eyebrow">Paso 2 de 3 · Invita participantes</p>
    <h2>{form.name}</h2>
    <p>Enlace para compartir: <input readOnly value={`https://citafuego.com/gifts/amigo-secreto/e/${created!.slug}`} onFocus={e=>e.currentTarget.select()}/></p>
    <p className="giftTokenBox">🔑 <strong>Clave de administración:</strong> <code>{created!.adminToken}</code> <small>(guárdala para gestionar el sorteo)</small></p>
    <label>Pega los nombres (uno por línea o por coma)<textarea rows={6} value={namesText} onChange={e=>setNamesText(e.target.value)} placeholder={'María\nJuan\nRosa\n...'}/></label>
    <button className="ctaButton" disabled={busy} onClick={addNames}>{busy?'Añadiendo…':'Añadir participantes'}</button>
    {participants.length>0?<>
      <h3>Participantes ({participants.length})</h3>
      <div className="giftStickerRow">{participants.map((p,i)=><span key={i} className="giftParticipantChip">{p.name}</span>)}</div>
      <p className="giftHint">Cada participante puede pedir su enlace de acceso (con su token) para ver su regalo secreto.</p>
      <button className="ctaButton" disabled={busy||participants.length<3} onClick={doDraw}>{busy?'Sorteando…':'Realizar sorteo (secreto)'}</button>
    </>:null}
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
    <label>Nombre del evento<input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Navidad de la oficina"/></label>
    <label>Tu nombre<input value={form.organizer} onChange={e=>setForm(f=>({...f,organizer:e.target.value}))} placeholder="Ana"/></label>
    <div className="giftRow2">
      <label>Presupuesto mínimo<input type="number" min={0} value={form.budgetMin} onChange={e=>setForm(f=>({...f,budgetMin:e.target.value}))} placeholder="20"/></label>
      <label>Presupuesto máximo<input type="number" min={0} value={form.budgetMax} onChange={e=>setForm(f=>({...f,budgetMax:e.target.value}))} placeholder="100"/></label>
    </div>
    <div className="giftRow2">
      <label>Moneda<select value={form.currency} onChange={e=>setForm(f=>({...f,currency:e.target.value}))}><option value="PEN">S/ PEN</option><option value="USD">US$ USD</option><option value="EUR">€ EUR</option></select></label>
      <label>Fecha de intercambio<input type="date" value={form.exchangeDate} onChange={e=>setForm(f=>({...f,exchangeDate:e.target.value}))}/></label>
    </div>
    <label>Descripción (opcional)<input value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Intercambio entre colegas"/></label>
    <label className="checkboxRow"><input type="checkbox" checked={form.noReciprocal} onChange={e=>setForm(f=>({...f,noReciprocal:e.target.checked}))}/><span>Evitar que dos personas se regalen entre sí</span></label>
    <label className="checkboxRow"><input type="checkbox" checked={form.allowExclusions} onChange={e=>setForm(f=>({...f,allowExclusions:e.target.checked}))}/><span>Permitir exclusiones (ej. parejas no se regalen)</span></label>
    {error?<p className="formError" role="alert">{error}</p>:null}
    <button className="ctaButton" disabled={busy} onClick={create}>{busy?'Creando…':'Crear evento gratis'}</button>
  </section>;
}
