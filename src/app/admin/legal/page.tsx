import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';

export const dynamic='force-dynamic';
export const metadata: Metadata={...privateMetadata,title:'Operador legal — Administración CitaFuego'};

type OperatorProfile={exists?:boolean;legalName?:string|null;ruc?:string|null;address?:string|null;city?:string|null;country?:string|null;supportEmail?:string|null;supportPhone?:string|null;businessHours?:string|null;privacyEmail?:string|null;claimsEmail?:string|null;isPublished?:boolean;updatedAt?:string|null};

const s=(v:string|null|undefined)=>v??'';
const b=(v:boolean|null|undefined)=>v===true;

export default async function AdminLegalPage(){
  const auth=await requireAdmin(['super_admin']);
  if(!auth)return null;
  const supabase=await createClient();
  const {data,error}=await supabase.rpc('admin_get_operator_profile');
  if(error)return <main className="adminPage"><div className="pageHeader"><p className="eyebrow">Administración</p><h1>Operador legal</h1></div><div className="adminNotice danger">No se pudo leer el perfil del operador: {error.message}</div></main>;
  const p=(data??{}) as OperatorProfile;

  async function saveProfile(formData:FormData){
    'use server';
    const auth2=await requireAdmin(['super_admin']);
    if(!auth2)throw new Error('forbidden');
    const sb=await createClient();
    const {error:saveError}=await sb.rpc('admin_upsert_operator_profile',{
      p_legal_name:String(formData.get('legal_name')??''),
      p_ruc:String(formData.get('ruc')??''),
      p_address:String(formData.get('address')??''),
      p_city:String(formData.get('city')??''),
      p_country:String(formData.get('country')??'PE').trim().toUpperCase(),
      p_support_email:String(formData.get('support_email')??''),
      p_support_phone:String(formData.get('support_phone')??''),
      p_business_hours:String(formData.get('business_hours')??''),
      p_privacy_email:String(formData.get('privacy_email')??''),
      p_claims_email:String(formData.get('claims_email')??''),
      p_is_published:formData.get('is_published')==='on',
    });
    if(saveError)throw new Error(saveError.message);
    revalidatePath('/admin/legal');
    revalidatePath('/contacto');
    revalidatePath('/libro-de-reclamaciones');
    revalidatePath('/reembolsos');
  }

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Operador legal</h1></div>
    <div className="adminNotice warn">
      Introduce los datos del titular que opera la tienda. Usa el RUC si la entidad es peruana o el código unificado de crédito social si es de China continental. El sitio muestra estos datos al publicar el perfil.
    </div>
    <form className="adminPanel" action={saveProfile}>
      <div className="adminSplit">
        <div className="adminField"><label>Razón social / titular</label><input name="legal_name" defaultValue={s(p.legalName)} placeholder="Ej. Nombre S.A.C." /></div>
        <div className="adminField"><label htmlFor="operator-tax-code">Identificación fiscal</label><input id="operator-tax-code" name="ruc" defaultValue={s(p.ruc)} placeholder="RUC o código de registro" maxLength={32} /></div>
      </div>
      <div className="adminField"><label>Domicilio fiscal</label><input name="address" defaultValue={s(p.address)} /></div>
      <div className="adminSplit">
        <div className="adminField"><label>Ciudad</label><input name="city" defaultValue={s(p.city)} /></div>
        <div className="adminField"><label htmlFor="operator-country">País</label><input id="operator-country" name="country" defaultValue={s(p.country)||'PE'} maxLength={2} pattern="[A-Za-z]{2}" list="operator-country-options"/>
          <datalist id="operator-country-options"><option value="PE">Perú</option><option value="CN">China</option></datalist></div>
      </div>
      <div className="adminSplit">
        <div className="adminField"><label>Correo de soporte</label><input name="support_email" type="email" defaultValue={s(p.supportEmail)} /></div>
        <div className="adminField"><label>Teléfono de atención</label><input name="support_phone" defaultValue={s(p.supportPhone)} /></div>
      </div>
      <div className="adminField"><label>Horario de atención</label><input name="business_hours" defaultValue={s(p.businessHours)} /></div>
      <div className="adminSplit">
        <div className="adminField"><label>Correo de privacidad</label><input name="privacy_email" type="email" defaultValue={s(p.privacyEmail)} /></div>
        <div className="adminField"><label>Correo de reclamaciones</label><input name="claims_email" type="email" defaultValue={s(p.claimsEmail)} /></div>
      </div>
      <label className="checkboxRow"><input type="checkbox" name="is_published" defaultChecked={b(p.isPublished)} /><span>Publicar estos datos en el sitio (solo cuando sean reales y verificados)</span></label>
      <button className="ctaButton">Guardar perfil del operador</button>
    </form>
    <p className="adminHint">Estado actual: {b(p.isPublished)?'publicado':'no publicado'}{p.updatedAt?` · actualizado ${p.updatedAt}`:''}</p>
  </main>;
}
