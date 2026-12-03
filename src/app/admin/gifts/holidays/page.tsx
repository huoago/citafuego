import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';

export const dynamic='force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'Festividades — CitaFuego Gifts' };

type Holiday={slug:string;name:Record<string,string>;country:string;date_on:string;date_type:string;timezone:string;category:string;status:string;source:string|null;verified_at:string|null;template_hints:string[]|null};

export default async function AdminHolidaysPage(){
  const auth=await requireAdmin(['super_admin','growth','analyst','seo','content']);
  if(!auth)return null;
  const supabase=await createClient();
  const {data,error}=await supabase.rpc('gift_admin_list_holidays',{p_status:null,p_limit:300});
  if(error)return <main className="adminPage"><div className="pageHeader"><p className="eyebrow">Administración</p><h1>Festividades</h1></div><div className="adminNotice danger">{error.message}</div></main>;
  const holidays=((data as {holidays?:Holiday[]}|null)?.holidays??[]) as Holiday[];
  const countries=new Set(holidays.map(h=>h.country));

  async function upsert(formData:FormData){
    'use server';
    const auth2=await requireAdmin(['super_admin','growth','analyst','seo','content']);
    if(!auth2)throw new Error('forbidden');
    const sb=await createClient();
    const nameEs=String(formData.get('name_es')??'');
    const hints=(String(formData.get('template_hints')??'')||'').split(',').map(s=>s.trim()).filter(Boolean);
    const {error:saveError}=await sb.rpc('gift_admin_upsert_holiday',{
      p_slug:String(formData.get('slug')??''),
      p_name:{es:nameEs,en:String(formData.get('name_en')??nameEs)},
      p_country:String(formData.get('country')??'PE').toUpperCase(),
      p_date_on:String(formData.get('date_on')??''),
      p_date_type:String(formData.get('date_type')??'fixed'),
      p_timezone:String(formData.get('timezone')??'America/Lima'),
      p_category:String(formData.get('category')??'cultural'),
      p_source:String(formData.get('source')??'public holiday calendar'),
      p_cultural_note:{es:String(formData.get('note')??'')},
      p_template_hints:hints,
      p_seo_keywords:[],
      p_status:String(formData.get('status')??'draft'),
    });
    if(saveError)throw new Error(saveError.message);
    revalidatePath('/admin/gifts/holidays');
    revalidatePath('/events');
    revalidatePath('/events/peru');
  }

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Festividades globales</h1></div>
    <p className="adminHint">{holidays.length} registros · {countries.size} países. Fechas móviles marcadas como floating; la fuente debe ser un calendario público verificable.</p>
    <details className="adminPanel"><summary className="adminButton">Nueva festividad</summary>
      <form action={upsert} className="adminPanel">
        <div className="adminSplit">
          <div className="adminField"><label>Slug</label><input name="slug" placeholder="pe-navidad-2028" required minLength={4}/></div>
          <div className="adminField"><label>País (ISO)</label><input name="country" defaultValue="PE" maxLength={2} required/></div>
        </div>
        <div className="adminSplit">
          <div className="adminField"><label>Nombre (es)</label><input name="name_es" required/></div>
          <div className="adminField"><label>Name (en)</label><input name="name_en"/></div>
        </div>
        <div className="adminSplit">
          <div className="adminField"><label>Fecha</label><input name="date_on" type="date" required/></div>
          <div className="adminField"><label>Tipo</label><select name="date_type" defaultValue="fixed"><option value="fixed">Fija</option><option value="floating">Móvil</option></select></div>
        </div>
        <div className="adminSplit">
          <div className="adminField"><label>Categoría</label><select name="category" defaultValue="cultural"><option value="legal">Legal</option><option value="cultural">Cultural</option><option value="commercial">Comercial</option></select></div>
          <div className="adminField"><label>Estado</label><select name="status" defaultValue="draft"><option value="draft">Borrador</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></div>
        </div>
        <div className="adminField"><label>Plantillas (ids separados por coma)</label><input name="template_hints" placeholder="advent_christmas_24,new_year_wish_wall"/></div>
        <div className="adminField"><label>Nota cultural</label><input name="note"/></div>
        <button className="ctaButton">Guardar festividad</button>
      </form>
    </details>
    <div className="adminTableWrap"><table className="adminTable">
      <thead><tr><th>Fecha</th><th>Nombre</th><th>País</th><th>Tipo</th><th>Estado</th><th>Verificado</th></tr></thead>
      <tbody>{holidays.map(h=><tr key={h.slug}>
        <td>{h.date_on}</td>
        <td><b>{h.name?.es??h.slug}</b><br/><small className="adminCode">{h.slug}</small></td>
        <td>{h.country}</td>
        <td>{h.date_type}</td>
        <td><span className="adminBadge">{h.status}</span></td>
        <td>{h.verified_at?new Date(h.verified_at).toLocaleDateString('es-PE'):'—'}</td>
      </tr>)}</tbody>
    </table></div>
  </main>;
}
