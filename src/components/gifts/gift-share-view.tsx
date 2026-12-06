'use client';
import {useEffect,useState,useCallback,useRef} from 'react';
import Link from 'next/link';
import {giftsApi,type GiftPublic,type GiftMessage} from '@/lib/gifts/client';
import {useGiftPoster} from '@/components/gifts/gift-poster';
import {useKeepsake} from '@/components/gifts/gift-keepsake';

const STICKERS=['🎄','⭐','🎁','❤️','✨','🎅','☃️','🕯️','🎶','🍪','🦌','🌟','💚','❄️','🥂','🎉'];

function Countdown({unlockAt}:{unlockAt:string}){
  const [now,setNow]=useState<number|null>(null);
  useEffect(()=>{
    const t=setInterval(()=>setNow(Date.now()),1000);
    const kick=setTimeout(()=>setNow(Date.now()),0);
    return()=>{clearInterval(t);clearTimeout(kick);};
  },[]);
  if(now===null)return <span className="giftCountdown">…</span>;
  const diff=new Date(unlockAt).getTime()-now;
  if(diff<=0)return <span className="giftUnlocked">Desbloqueado</span>;
  const d=Math.floor(diff/864e5),h=Math.floor(diff%864e5/36e5),m=Math.floor(diff%36e5/6e4),s=Math.floor(diff%6e4/1e3);
  return <span className="giftCountdown">{d>0?`${d}d `:''}{h}h {m}m {s}s</span>;
}

export function GiftShareView({slug}:{slug:string}){
  const [data,setData]=useState<GiftPublic|null>(null);
  const [messages,setMessages]=useState<GiftMessage[]>([]);
  const [theme,setTheme]=useState<string|null>(null);
  const [rewards,setRewards]=useState<string[]>([]);
  const [error,setError]=useState('');
  const [open,setOpen]=useState<number|null>(null);
  const [form,setForm]=useState({nickname:'',body:'',anonymous:false,sticker:STICKERS[0]});
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const sidRef=useRef<string>('');
  const [copied,setCopied]=useState(false);
  const poster=useGiftPoster();
  const keepsake=useKeepsake();

  const load=useCallback(async()=>{
    try{
      const [d,m,r,paidTheme]=await Promise.all([giftsApi.getPublic(slug),giftsApi.viewUnlocked(slug),giftsApi.getRewards(slug),giftsApi.getPaidTheme(slug).catch(()=>null)]);
      setTheme(paidTheme);
      setData(d);setMessages(m.messages??[]);setRewards((r.rewards??[]).map(x=>x.kind));
    }catch(e){setError(String((e as Error).message));}
  },[slug]);
  useEffect(()=>{
    try{
      let s=window.localStorage.getItem('cf-gift-session');
      if(!s){s=(crypto.randomUUID?.()??Math.random().toString(36).slice(2));window.localStorage.setItem('cf-gift-session',s);}
      sidRef.current=s;
    }catch{sidRef.current='anon';}
    const kick=setTimeout(()=>{load();},0);
    giftsApi.trackClick(slug).catch(()=>{});
    return()=>clearTimeout(kick);
  },[load,slug]);

  async function submit(){
    if(!open)return;
    if(!form.nickname.trim()||!form.body.trim()){setNotice('Escribe tu nombre y tu mensaje.');return;}
    setBusy(true);setNotice('');
    try{
      await giftsApi.submitMessage({p_slug:slug,p_position:open,p_nickname:form.nickname.trim().slice(0,40),p_body:form.body.trim().slice(0,200),p_anonymous:form.anonymous,p_sticker:form.sticker,p_session:sidRef.current});
      setOpen(null);setForm({nickname:'',body:'',anonymous:false,sticker:STICKERS[0]});await load();
    }catch(e){setNotice(String((e as Error).message));}
    finally{setBusy(false);}
  }

  async function share(channel:string){
    const url=`https://citafuego.com/gifts/s/${slug}`;
    const text=`Te invito a dejar un mensaje secreto en mi calendario 🎁 ${url}`;
    await giftsApi.trackShare(slug,channel).catch(()=>{});
    const enc=encodeURIComponent;
    const links:Record<string,string>={
      whatsapp:`https://wa.me/?text=${enc(text)}`,
      facebook:`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
      messenger:`https://www.facebook.com/dialog/send?link=${enc(url)}&app_id=`,
      telegram:`https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`,
      x:`https://twitter.com/intent/tweet?text=${enc(text)}`,
    };
    if(links[channel])window.open(links[channel],'_blank','noopener');
    if(channel==='copy'){await navigator.clipboard?.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2000);}
    if(channel==='native'&&navigator.share){await navigator.share({title:'Calendario de regalos',text,url}).catch(()=>{});}
  }

  if(error)return <main className="legalPage"><p className="eyebrow">CitaFuego Gifts</p><h1>No se pudo cargar este regalo</h1><p className="formError">{error}</p><p><Link href="/gifts">Ver todos los regalos</Link></p></main>;
  if(!data)return <main className="legalPage"><p className="eyebrow">CitaFuego Gifts</p><h1>Cargando regalo…</h1></main>;
  if(!data.found)return <main className="legalPage"><p className="eyebrow">CitaFuego Gifts</p><h1>Este regalo no existe</h1><p>El enlace puede estar mal escrito o el calendario fue archivado.</p><p><Link className="ctaButton" href="/gifts/crear">Crear mi propio regalo gratis</Link></p></main>;

  return <main className="giftPage" data-paid-theme={theme ?? undefined} data-gift-share>
    <p className="eyebrow">🎁 CitaFuego Gifts · {data.templateId}</p>
    <h1>El calendario de {data.creatorNickname}</h1>
    {rewards.length>0?<p className="giftRewardNotice">✨ Premios desbloqueados: {rewards.map(r=>r==='premium_stickers'?'pegatinas premium':r==='golden_trim'?'marco dorado':'tema extra').join(', ')}.</p>:null}
    <p>Deja un mensaje secreto en una casilla libre. {data.creatorNickname} solo podrá leerlo cuando llegue su fecha.</p>
    <div className="giftShareBar">
      <button className="giftShareBtn" onClick={()=>share('whatsapp')}>WhatsApp</button>
      <button className="giftShareBtn" onClick={()=>share('facebook')}>Facebook</button>
      <button className="giftShareBtn" onClick={()=>share('messenger')}>Messenger</button>
      <button className="giftShareBtn" onClick={()=>share('telegram')}>Telegram</button>
      <button className="giftShareBtn" onClick={()=>share('x')}>X</button>
      <button className="giftShareBtn" onClick={()=>share('native')}>Compartir</button>
      <button className="giftShareBtn" onClick={()=>share('copy')}>{copied?'✓ Copiado':'Copiar enlace'}</button>
      <button className="giftShareBtn" disabled={poster.busy} onClick={()=>poster.downloadPoster({slug,title:`Calendario de ${data.creatorNickname}`,ratio:'9:16'})}>{poster.busy?'Generando…':'Póster 9:16'}</button>
      <button className="giftShareBtn" disabled={poster.busy} onClick={()=>poster.downloadPoster({slug,title:`Calendario de ${data.creatorNickname}`,ratio:'1:1'})}>Póster 1:1</button>
    </div>
    {poster.notice?<p className="giftHint">{poster.notice}</p>:null}
    {keepsake.notice?<p className="giftHint">{keepsake.notice}</p>:null}
    <div className="giftGrid">
      {data.slots?.map(s=>{
        const msg=messages.find(m=>m.position===s.position);
        const filled=Boolean(msg)||s.filled;
        return <button key={s.position} className={`giftDoor ${filled?'filled':''} ${msg?'unlocked':'locked'}`} disabled={filled} onClick={()=>setOpen(s.position)}>
          <span className="giftDoorNumber">{s.position}</span>
          {filled&&msg?<span className="giftDoorContent">{msg.sticker??'💌'}<span className="giftDoorText">{msg.nickname??'Anónimo'}: {msg.body.slice(0,60)}{msg.body.length>60?'…':''}</span></span>
            :filled?<span className="giftDoorContent">🎁<span className="giftDoorText">Regalo recibido{s.anonymous?' · Anónimo':''}</span></span>
            :<span className="giftDoorContent">?</span>}
          <span className="giftDoorMeta">{filled? (msg?'Desbloqueado':`Se abre el ${new Date(s.unlockAt).toLocaleDateString('es-PE',{day:'numeric',month:'short'})}`):s.locked?<Countdown unlockAt={s.unlockAt}/>:'Disponible'}</span>
        </button>;
      })}
    </div>
    <p className="giftHint">{data.filledCount}/{data.slotCount} casillas llenas · Cada persona puede llenar hasta 3 casillas por calendario.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href="/gifts/crear">Crear mi propio regalo gratis</Link>
      <Link className="ghostButton" href="/gifts">Ver todos los regalos</Link>
      <button className="ghostButton" disabled={keepsake.busy} onClick={()=>keepsake.downloadKeepsake(messages,`Recuerdos de ${data.creatorNickname}`,slug)}>{keepsake.busy?'Generando…':'Descargar recuerdo (PNG)'}</button>
      <button className="ghostButton" disabled={keepsake.busy} onClick={()=>keepsake.downloadPdf(messages,`Recuerdos de ${data.creatorNickname}`,slug)}>{keepsake.busy?'Generando…':'Descargar PDF (A4)'}</button>
    </div>

    {open!==null&&<div className="giftModal" role="dialog" aria-modal="true">
      <div className="giftModalCard">
        <h3>Casilla {open} · mensaje secreto</h3>
        <label>Tu nombre<input value={form.nickname} onChange={e=>setForm(f=>({...f,nickname:e.target.value}))} maxLength={40}/></label>
        <label className="checkboxRow"><input type="checkbox" checked={form.anonymous} onChange={e=>setForm(f=>({...f,anonymous:e.target.checked}))}/><span>Mensaje anónimo</span></label>
        <label>Tu mensaje (máx. 200)<textarea value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value.slice(0,200)}))} rows={4} maxLength={200}/></label>
        <div className="giftStickerRow">{STICKERS.map(s=><button key={s} type="button" className={form.sticker===s?'selected':''} onClick={()=>setForm(f=>({...f,sticker:s}))}>{s}</button>)}</div>
        {notice?<p className="formError">{notice}</p>:null}
        <div className="marketingActions"><button className="ctaButton" disabled={busy} onClick={submit}>{busy?'Guardando…':'Guardar mensaje'}</button><button className="ghostButton" onClick={()=>setOpen(null)}>Cancelar</button></div>
      </div>
    </div>}
  </main>;
}
