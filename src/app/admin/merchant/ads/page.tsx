import Link from 'next/link';
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';
import { adSlots,safeAdUrl } from '@/lib/gifts/ad-slots';
import { asLimaInput,asLimaTimestamp } from '@/lib/shop/prices';
import { SiteAdEditor } from '@/components/admin/site-ad-editor';

export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Contenido de anuncios | CitaFuego Admin'};
const root='/admin/merchant/ads';
const writeRoles=['super_admin','growth','content','finance'];

type Ad={slot_key:string;title:string|null;body:string|null;cta_text:string|null;cta_url:string|null;
 image_url:string|null;video_url:string|null;starts_at:string|null;ends_at:string|null;active:boolean};

async function save(form:FormData) {
  'use server';
  const access=await requireAdmin(writeRoles);
  if(!access) redirect(root+'?result=forbidden');
  const text=(name:string)=>String(form.get(name)??'').trim();
  const slot=text('slot'),title=text('title'),body=text('body'),cta=text('cta');
  const link=safeAdUrl(text('link')),image=safeAdUrl(text('image')),video=safeAdUrl(text('video'));
  const active=form.get('active')==='on';
  let start:string|null=null,end:string|null=null,invalidDate=false;
  try {start=asLimaTimestamp(form.get('start'));end=asLimaTimestamp(form.get('end'));}
  catch {invalidDate=true;}
  const target=root+'?slot='+encodeURIComponent(slot);
  if(!adSlots.some(([key])=>key===slot)||invalidDate||(start&&end&&start>=end)
      ||title.length>100||body.length>700||cta.length>45||Boolean(cta)!==Boolean(link)
      ||(text('link')&&!link)||(text('image')&&!image)||(text('video')&&!video)
      ||(active&&!title&&!body&&!link&&!image&&!video)) redirect(target+'&result=invalid');
  const result=await access.admin.rpc('admin_save_ad_creative',{p_slot:slot,p_title:title,p_body:body,p_cta:cta,p_link:link,
    p_image:image,p_video:video,p_active:active,p_start:start,p_end:end});
  if(!result.error) {revalidateTag('site-ads','max');revalidatePath('/');revalidatePath('/shop','layout');revalidatePath('/gifts','layout');revalidatePath('/astro');}
  redirect(target+'&result='+(result.error?'error':'saved'));
}

export default async function MerchantAds({searchParams}: {searchParams:Promise<{slot?:string;result?:string}>}) {
  const auth=await requireAdmin([...writeRoles,'analyst']);
  if(!auth) return null;
  const [{slot,result},ads]=await Promise.all([searchParams,auth.admin.rpc('admin_get_ad_creatives')]);
  const bySlot=new Map((Array.isArray(ads.data)?ads.data as Ad[]:[]).map(row=>[row.slot_key,row]));
  const writable=auth.roles.some(role=>writeRoles.includes(role));
  const notice=result==='saved'?'Anuncio guardado.':result==='invalid'?'Revisa los textos, enlaces HTTPS y fechas.':result==='error'?'No se pudo guardar el anuncio.':null;
  return <section className="adminPage">
    <div className="adminSectionHeader"><div><h1>Contenido de anuncios</h1><p>Edita el anuncio que aparece en cada página.</p></div>
      <Link className="ghostButton" href="/admin/ads">Campañas y redes</Link></div>
    {notice&&<p role="status" className={result==='saved'?'adminNotice success':'adminNotice warn'}>{notice}</p>}
    {ads.error?<p role="alert">No se pudieron cargar los anuncios.</p>:adSlots.map(([key,name])=>{
      const ad=bySlot.get(key);
      return <details className="adminPanel merchantEdit" key={key} open={slot===key}>
        <summary><strong>{name}</strong><span>{ad?.active?'Programado o publicado':'Sin publicar'}</span></summary>
        {writable?<SiteAdEditor slot={key} save={save} initial={{title:ad?.title??'',body:ad?.body??'',cta:ad?.cta_text??'',link:ad?.cta_url??'',
          image:ad?.image_url??'',video:ad?.video_url??'',start:asLimaInput(ad?.starts_at??null),end:asLimaInput(ad?.ends_at??null),active:ad?.active??false}}/>
          : <p>{ad?.title??'Sin anuncio'}</p>}
      </details>;
    })}
  </section>;
}
