import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';

export const dynamic='force-dynamic';
export const metadata: Metadata={...privateMetadata,title:'Anuncios (Gifts) — Administración'};

const SLOTS=[
  ['gifts-tool-amigo-secreto','Amigo Secreto'],
  ['gifts-tool-sorteador','Sorteador de nombres'],
  ['gifts-tool-adviento','Calendario de Adviento'],
  ['gifts-tool-ruleta','Ruleta de nombres'],
  ['gifts-tool-tarjetas','Tarjetas navideñas'],
  ['gifts-tool-cumpleanos','Caja de cumpleaños'],
  ['gifts-navidad','Navidad (hub)'],
  ['gifts-hub','Centro de regalos'],
] as const;

type Ad={slot_key:string;title:string|null;body:string|null;cta_text:string|null;cta_url:string|null;image_url:string|null;active:boolean;starts_at:string|null;ends_at:string|null};

export default async function GiftsAdsAdmin(){
  const auth=await requireAdmin(['super_admin','growth','analyst']);
  if(!auth)return null;
  const supabase=await createClient();
  const {data}=await supabase.rpc('admin_list_site_ads');
  const ads=((data as {ads?:Ad[]}|null)?.ads??[]) as Ad[];
  const byKey=new Map(ads.map(a=>[a.slot_key,a]));

  async function upsert(formData:FormData){
    'use server';
    const auth2=await requireAdmin(['super_admin','growth','analyst']);
    if(!auth2)throw new Error('forbidden');
    const sb=await createClient();
    const {error}=await sb.rpc('admin_upsert_site_ad',{
      p_slot_key:String(formData.get('slot_key')??''),
      p_title:String(formData.get('title')??''),
      p_body:String(formData.get('body')??''),
      p_cta_text:String(formData.get('cta_text')??''),
      p_cta_url:String(formData.get('cta_url')??''),
      p_image_url:String(formData.get('image_url')??''),
      p_active:formData.get('active')==='on',
      p_starts_at:formData.get('starts_at')?String(formData.get('starts_at')):null,
      p_ends_at:formData.get('ends_at')?String(formData.get('ends_at')):null,
    });
    if(error)throw new Error(error.message);
    revalidatePath('/admin/gifts/ads');
  }

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Anuncios en herramientas Gifts</h1></div>
    <p className="adminHint">Cada herramienta tiene un espacio publicitario. Sin anuncio activo, la página muestra el cartel &ldquo;广告招商&rdquo; (espacio disponible).</p>
    {SLOTS.map(([key,label])=>{
      const ad=byKey.get(key);
      return <details key={key} className="adminPanel">
        <summary className="adminButton">{label} · <code>{key}</code> · {ad?.active?'🟢 activo':'⚪ sin anuncio'}</summary>
        <form action={upsert} className="adminPanel">
          <input type="hidden" name="slot_key" value={key}/>
          <div className="adminSplit">
            <div className="adminField"><label>Título</label><input name="title" defaultValue={ad?.title??''}/></div>
            <div className="adminField"><label>Texto del botón</label><input name="cta_text" defaultValue={ad?.cta_text??''}/></div>
          </div>
          <div className="adminField"><label>Descripción</label><input name="body" defaultValue={ad?.body??''}/></div>
          <div className="adminSplit">
            <div className="adminField"><label>Enlace del botón</label><input name="cta_url" defaultValue={ad?.cta_url??''} placeholder="https://"/></div>
            <div className="adminField"><label>URL de imagen</label><input name="image_url" defaultValue={ad?.image_url??''} placeholder="https://"/></div>
          </div>
          <div className="adminSplit">
            <div className="adminField"><label>Inicio</label><input name="starts_at" type="datetime-local" defaultValue={ad?.starts_at?String(ad.starts_at).slice(0,16):''}/></div>
            <div className="adminField"><label>Fin</label><input name="ends_at" type="datetime-local" defaultValue={ad?.ends_at?String(ad.ends_at).slice(0,16):''}/></div>
          </div>
          <label className="checkboxRow"><input type="checkbox" name="active" defaultChecked={ad?.active??false}/><span>Publicar anuncio</span></label>
          <button className="ctaButton">Guardar anuncio</button>
        </form>
      </details>;
    })}
  </main>;
}
