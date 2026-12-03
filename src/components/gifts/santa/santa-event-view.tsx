'use client';
import {useState} from 'react';
import Link from 'next/link';
import {santaApi,santaLocal,type SantaResult} from '@/lib/gifts/santa-client';

export function SantaEventView({slug}:{slug:string}){
  const [token,setToken]=useState('');
  const [result,setResult]=useState<SantaResult|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [wish,setWish]=useState({likes:'',dislikes:'',favorite_colors:'',interests:'',notes:''});
  const [notice,setNotice]=useState('');
  const local=santaLocal();

  async function open(t:string){
    setBusy(true);setError('');setNotice('');
    try{
      const r=await santaApi.myResult(slug,t.trim());
      setResult(r);setToken(t.trim());
      if(r.found&&r.drawn)local.setParticipantToken(slug,t.trim());
    }catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  async function saveWish(){
    try{
      await santaApi.wishlistUpsert(slug,token,{
        p_likes:wish.likes,p_dislikes:wish.dislikes,p_favorite_colors:wish.favorite_colors,
        p_interests:wish.interests,p_notes:wish.notes,
      });
      setNotice('Tu lista de deseos se guardó. Solo la verá tu amigo secreto.');
    }catch(e){setError(String((e as Error).message));}
  }

  if(!result)return <main className="legalPage">
    <p className="eyebrow">🎁 CitaFuego Gifts · Amigo Secreto</p>
    <h1>Consulta tu resultado secreto</h1>
    <p>Ingresa tu <strong>código personal</strong> (te lo dio el organizador o aparece al unirte al evento).</p>
    <label>Código personal<input type="password" value={token} onChange={e=>setToken(e.target.value)} autoComplete="off" placeholder="36 caracteres"/></label>
    {error?<p className="formError" role="alert">{error}</p>:null}
    <button className="ctaButton" disabled={busy||token.trim().length<10} onClick={()=>open(token)}>Ver mi resultado</button>
    <p><Link href="/gifts/amigo-secreto">Crear mi propio Amigo Secreto</Link></p>
  </main>;

  if(!result.drawn)return <main className="legalPage">
    <p className="eyebrow">🎁 Amigo Secreto</p>
    <h1>Aún no se ha realizado el sorteo</h1>
    <p>Vuelve cuando el organizador haya hecho el sorteo. Mientras tanto, puedes dejar tu lista de deseos.</p>
    <div className="giftPanel">
      <label>Lo que me gusta<input value={wish.likes} onChange={e=>setWish(w=>({...w,likes:e.target.value}))}/></label>
      <label>Lo que no me gusta<input value={wish.dislikes} onChange={e=>setWish(w=>({...w,dislikes:e.target.value}))}/></label>
      <label>Colores favoritos<input value={wish.favorite_colors} onChange={e=>setWish(w=>({...w,favorite_colors:e.target.value}))}/></label>
      <label>Intereses<input value={wish.interests} onChange={e=>setWish(w=>({...w,interests:e.target.value}))}/></label>
      <label>Notas<input value={wish.notes} onChange={e=>setWish(w=>({...w,notes:e.target.value}))}/></label>
      <button className="ctaButton" onClick={saveWish}>Guardar lista de deseos</button>
      {notice?<p className="giftHint">{notice}</p>:null}
    </div>
  </main>;

  return <main className="legalPage">
    <p className="eyebrow">🎁 CitaFuego Gifts · Amigo Secreto</p>
    <h1>Tu resultado secreto</h1>
    <div className="giftPanel giftSecretCard">
      <h2>Debes regalar a: <strong>{result.receiverName}</strong></h2>
      {result.budgetMin!=null||result.budgetMax!=null?<p>Presupuesto: {result.budgetMin!=null?`${result.budgetCurrency} ${result.budgetMin}`:''}{result.budgetMin!=null&&result.budgetMax!=null?' – ':''}{result.budgetMax!=null?`${result.budgetCurrency} ${result.budgetMax}`:''}</p>:null}
      {result.exchangeDate?<p>Fecha de intercambio: {new Date(result.exchangeDate).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'})}</p>:null}
      {result.receiverWishlist?<div className="giftWishlist">
        <h3>Lista de deseos de {result.receiverName}</h3>
        {result.receiverWishlist.likes?<p><strong>Le gusta:</strong> {String(result.receiverWishlist.likes)}</p>:null}
        {result.receiverWishlist.dislikes?<p><strong>No le gusta:</strong> {String(result.receiverWishlist.dislikes)}</p>:null}
        {result.receiverWishlist.favorite_colors?<p><strong>Colores:</strong> {String(result.receiverWishlist.favorite_colors)}</p>:null}
        {result.receiverWishlist.interests?<p><strong>Intereses:</strong> {String(result.receiverWishlist.interests)}</p>:null}
        {result.receiverWishlist.notes?<p><strong>Notas:</strong> {String(result.receiverWishlist.notes)}</p>:null}
      </div>:null}
    </div>
    <h3>Tu propia lista de deseos</h3>
    <div className="giftPanel">
      <label>Lo que me gusta<input value={wish.likes} onChange={e=>setWish(w=>({...w,likes:e.target.value}))}/></label>
      <label>Lo que no me gusta<input value={wish.dislikes} onChange={e=>setWish(w=>({...w,dislikes:e.target.value}))}/></label>
      <label>Colores favoritos<input value={wish.favorite_colors} onChange={e=>setWish(w=>({...w,favorite_colors:e.target.value}))}/></label>
      <label>Intereses<input value={wish.interests} onChange={e=>setWish(w=>({...w,interests:e.target.value}))}/></label>
      <label>Notas<input value={wish.notes} onChange={e=>setWish(w=>({...w,notes:e.target.value}))}/></label>
      <button className="ctaButton" onClick={saveWish}>Guardar mi lista</button>
      {notice?<p className="giftHint">{notice}</p>:null}
    </div>
    <p><Link href="/gifts/amigo-secreto">Crear mi propio Amigo Secreto</Link></p>
  </main>;
}
