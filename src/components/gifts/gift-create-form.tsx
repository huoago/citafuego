'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {giftLanguages,giftsApi,setCreatorToken,sessionId,type GiftTemplate} from '@/lib/gifts/client';
import {useGiftPoster} from '@/components/gifts/gift-poster';

const THEME_META:Record<string,{emoji:string;label:string}>={
  christmas:{emoji:'🎄',label:'Clásico navideño'},
  snowflake:{emoji:'❄️',label:'Nieve'},
  gingerbread:{emoji:'🍪',label:'Jengibre'},
  newyear:{emoji:'🎆',label:'Año Nuevo'},
  fireworks:{emoji:'🎇',label:'Fuegos'},
  birthday:{emoji:'🎂',label:'Cumpleaños'},
  mystery:{emoji:'🌌',label:'Misterio'},
  romantic:{emoji:'💌',label:'Romántico'},
  warm:{emoji:'🕯️',label:'Cálido'},
  peru:{emoji:'🇵🇪',label:'Perú'},
};

export function GiftCreateForm({templates,initialTemplateId}:{templates:GiftTemplate[];initialTemplateId?:string}){
  const initialTemplate=templates.find(template=>template.id===initialTemplateId);
  const [step,setStep]=useState(initialTemplate ? 1 : 0);
  const [templateId,setTemplateId]=useState(initialTemplate?.id ?? '');
  const [nickname,setNickname]=useState('');
  const [language,setLanguage]=useState('es');
  const [timezone,setTimezone]=useState('America/Lima');
  const [slotCount,setSlotCount]=useState(initialTemplate?.defaultSlots ?? 0);
  const [startDate,setStartDate]=useState('');
  const [busy,setBusy]=useState(false);
  const submitting=useRef(false);
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');
  const [result,setResult]=useState<null|{shareUrl:string;shareSlug:string;creatorToken:string;reward?:{ok:boolean;grants?:number;reward?:string}}>(null);
  const poster=useGiftPoster();
  const tpl=templates.find(t=>t.id===templateId);

  function select(template: GiftTemplate){
    if (template.id !== templateId) {
      setTemplateId(template.id);
      setSlotCount(template.defaultSlots);
      setStartDate('');
      setError('');
    }
  }

  async function create(){
    if (submitting.current) return;
    if (!tpl || !nickname.trim()) {setError('Elige una plantilla y escribe tu nombre.');return;}
    if (!Number.isInteger(slotCount) || slotCount < tpl.minSlots || slotCount > tpl.maxSlots) {
      setError('Elige un número de casillas válido para esta plantilla.');return;
    }
    if (tpl.unlockRule === 'custom' && !startDate) {setError('Elige la fecha de apertura.');return;}
    submitting.current=true;
    setBusy(true);setError('');
    try{
      const r=await giftsApi.createProject({
        p_template:templateId,
        p_nickname:nickname.trim().slice(0,40),
        p_language:language,
        p_timezone:timezone,
        p_slot_count:slotCount,
        p_start_date:tpl.unlockRule==='instant' ? undefined : startDate||undefined,
        p_end_date:tpl.unlockRule==='custom' ? startDate : undefined,
        p_session:sessionId(),
      });
      setCreatorToken(r.shareSlug,r.creatorToken);
      setResult(r);
      setStep(2);
    }catch(cause){
      const code = cause instanceof Error ? cause.message : '';
      setError(code.includes('start_too_far') ? 'Elige una fecha dentro de los próximos doce meses.'
        : code.includes('invalid_reveal_date') ? 'Elige una fecha de apertura de hoy en adelante.'
        : 'No se pudo crear el regalo. Revisa los datos e inténtalo de nuevo.');
    }finally{submitting.current=false;setBusy(false);}
  }

  if(result)return <section className="giftPanel giftResult">
    <p className="eyebrow">✅ Creado</p>
    <h2>Tu regalo está listo</h2>
    <p><strong>Enlace para compartir:</strong></p>
    <div className="giftShareRow"><input readOnly value={`https://citafuego.com${result.shareUrl}`} onFocus={e=>e.currentTarget.select()}/><button className="ctaButton" onClick={async ()=>{
      try { await navigator.clipboard.writeText(`https://citafuego.com${result.shareUrl}`); setCopied(true); setError(''); }
      catch { setError('Selecciona el enlace y cópialo manualmente.'); }
    }}>{copied?'Enlace copiado':'Copiar'}</button></div>
    {error && <p className="formError" role="alert">{error}</p>}
    <p className="giftTokenBox">🔑 <strong>Clave de administración (guárdala):</strong> <code>{result.creatorToken}</code><br/><small>Solo con esta clave puedes borrar mensajes o archivar el calendario. No la compartas.</small></p>
    {result.reward?.ok&&Number(result.reward.grants)>0?<p className="giftRewardNotice">🎁 ¡Premio desbloqueado! {result.reward.grants} calendario(s) que ayudaste a llenar recibieron pegatinas premium de regalo. Gracias por compartir.</p>:null}
    <div className="marketingActions">
      <Link className="ctaButton" href={result.shareUrl}>Abrir mi calendario</Link>
      <Link className="ghostButton" href={`${result.shareUrl}/admin`}>Panel de administración</Link>
      <button className="ghostButton" disabled={poster.busy} onClick={()=>poster.downloadPoster({slug:result.shareSlug,title:`Calendario de ${nickname}`,ratio:'9:16'})}>{poster.busy?'Generando…':'Descargar póster'}</button>
    </div>
    {poster.notice?<p className="giftHint">{poster.notice}</p>:null}
    <p><small>Comparte el enlace por WhatsApp, Instagram, TikTok o donde quieras. Tus amigos dejan mensajes secretos sin registrarse.</small></p>
  </section>;

  if(step===1)return <section className="giftPanel">
    <p className="eyebrow">Paso 2 de 2</p>
    <h2>Configura tu {tpl?(tpl.label[language]??tpl.label.es):'calendario'}</h2>
    <label>Tu nombre o apodo<input value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={40} placeholder="Ej. Lucía"/></label>
    <div className="giftRow2">
      <label>Idioma<select value={language} onChange={e=>setLanguage(e.target.value)}>{Object.entries(giftLanguages).map(([lang,label])=><option key={lang} value={lang}>{label}</option>)}</select></label>
      <label>Zona horaria<select value={timezone} onChange={e=>setTimezone(e.target.value)}><option value="America/Lima">Lima (UTC-5)</option><option value="America/Mexico_City">Ciudad de México</option><option value="America/Bogota">Bogotá</option><option value="America/Argentina/Buenos_Aires">Buenos Aires</option><option value="America/Santiago">Santiago</option><option value="Europe/Madrid">Madrid</option><option value="America/New_York">New York</option><option value="Asia/Shanghai">Shanghái</option><option value="Europe/London">Londres</option><option value="Europe/Paris">París</option><option value="Europe/Berlin">Berlín</option><option value="Asia/Tokyo">Tokio</option><option value="Asia/Seoul">Seúl</option></select></label>
    </div>
    {tpl && <label>Número de casillas<select value={slotCount} onChange={e=>setSlotCount(Number(e.target.value))}>
      {Array.from({length:tpl.maxSlots-tpl.minSlots+1},(_,index)=>tpl.minSlots+index)
        .map(n=><option key={n} value={n}>{n}</option>)}
    </select></label>}
    {tpl?.unlockRule!=='instant' && <label>{tpl?.unlockRule==='custom' ? 'Fecha de apertura' : 'Fecha de inicio (opcional)'}
      <input type="date" required={tpl?.unlockRule==='custom'} value={startDate} onChange={e=>setStartDate(e.target.value)}/>
    </label>}
    {tpl?.unlockRule==='custom' && <p className="giftHint">Todas las casillas se abren juntas en esa fecha y zona horaria.</p>}
    {error?<p className="formError" role="alert">{error}</p>:null}
    <div className="marketingActions"><button className="ctaButton" disabled={busy} onClick={create}>{busy?'Creando…':'Crear regalo gratis'}</button><button className="ghostButton" onClick={()=>setStep(0)}>Volver</button></div>
  </section>;

  if (!templates.length) return <section className="giftPanel">
    <h2>Las plantillas están temporalmente indisponibles</h2>
    <p>Puedes diseñar una tarjeta o un álbum gratuito mientras se restablece la conexión.</p>
    <Link href="/gifts/canvas">Abrir Estudio Canvas</Link>
  </section>;

  return <section className="giftPanel">
    <p className="eyebrow">Paso 1 de 2</p>
    <h2>Elige una plantilla</h2>
    <p>Gratis, sin registro. Tus amigos dejan mensajes secretos y se abren en la fecha que elijas.</p>
    <div className="giftTemplateGrid">
      {templates.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${templateId===t.id?'selected':''}`} aria-pressed={templateId===t.id} onClick={()=>select(t)}>
        <span className="giftTemplateEmoji">{THEME_META[t.themeCss]?.emoji??'🎁'}</span>
        <strong>{t.label[language]??t.label.es}</strong>
        <small>{t.description[language]??t.description.es}</small>
        <span className="giftTemplateMeta">{t.defaultSlots} casillas · {t.unlockRule==='instant'?'se abre cuando quieras':t.unlockRule==='daily'?'una por día':'fecha personalizada'}</span>
      </button>)}
    </div>
    <div className="marketingActions"><button className="ctaButton" disabled={!templateId} onClick={()=>setStep(1)}>Continuar</button></div>
  </section>;
}
