'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
export function PhoneVerification({enabled,initialVerified=false,initialMasked=null}:{enabled:boolean;initialVerified?:boolean;initialMasked?:string|null}){
  const[phone,setPhone]=useState('+51');
  const[token,setToken]=useState('');
  const[stage,setStage]=useState<'phone'|'code'|'done'>(initialVerified?'done':'phone');
  const[busy,setBusy]=useState(false);
  const[cooldown,setCooldown]=useState(0);
  const[msg,setMsg]=useState(initialVerified?`Teléfono verificado${initialMasked?` · ${initialMasked}`:''}.`:'');
  useEffect(()=>{if(cooldown<=0)return;const t=setTimeout(()=>setCooldown(c=>c-1),1000);return()=>clearTimeout(t);},[cooldown]);
  async function requestCode(){
    if(!enabled){setMsg('La verificación SMS está preparada pero el proveedor de mensajería aún no está habilitado.');return}
    if(cooldown>0)return;
    if(!/^\+[1-9]\d{7,14}$/.test(phone)){setMsg('Usa formato internacional, por ejemplo +519XXXXXXXX.');return}
    setBusy(true);setMsg('');
    const s=createClient();
    const{error}=await s.auth.updateUser({phone});
    setBusy(false);
    if(error){setMsg('No pudimos enviar el código. Revisa el número o inténtalo más tarde.');return}
    setCooldown(60);setStage('code');setMsg('Enviamos un código SMS al número indicado.');
  }
  async function verify(){
    if(!/^\d{6}$/.test(token)){setMsg('Ingresa el código de 6 dígitos.');return}
    setBusy(true);setMsg('');
    const s=createClient();
    const{error}=await s.auth.verifyOtp({phone,token,type:'phone_change'});
    if(error){setBusy(false);setMsg('El código no es válido o ya expiró.');return}
    const sync=await fetch('/api/security/phone/status',{method:'POST'});
    setBusy(false);
    if(!sync.ok){setMsg('El teléfono fue confirmado, pero no pudimos sincronizar el estado de confianza.');return}
    setStage('done');setMsg('✓ Teléfono verificado. Tu número permanece privado.');
  }
  if(stage==='done')return <div className="softPanel"><h2>Teléfono verificado</h2><p>{msg}</p><p className="muted">No mostramos tu número en el perfil ni lo usamos como nombre público.</p></div>;
  return <div className="softPanel"><h2>Verificación por SMS</h2><p className="muted">Añade una señal privada contra cuentas desechables y abuso. Tu número no se publica.</p>
    {stage==='phone'
      ? <><label>Teléfono internacional (+51 para Perú)<input value={phone} onChange={e=>setPhone(e.target.value.replace(/[^+\d]/g,''))} inputMode="tel" autoComplete="tel" maxLength={16}/></label>
        <button className="ctaButton" type="button" disabled={busy||cooldown>0} onClick={()=>void requestCode()}>{busy?'Enviando…':cooldown>0?`Reenviar en ${cooldown}s`:'Enviar código SMS'}</button></>
      : <><label>Código de 6 dígitos<input value={token} onChange={e=>setToken(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6}/></label>
        <button className="ctaButton" type="button" disabled={busy} onClick={()=>void verify()}>{busy?'Verificando…':'Confirmar teléfono'}</button>
        <button className="ghostButton" type="button" onClick={()=>{setStage('phone');setToken('');setCooldown(0)}}>Cambiar número</button></>}
    {msg?<p role="status">{msg}</p>:null}</div>;
}
