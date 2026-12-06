import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';
import { formatPEN } from '@/lib/shop/catalog';
import { asLimaInput,asLimaTimestamp,minimumDigitalPrice,readPenInput } from '@/lib/shop/prices';

export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Precios y ofertas | CitaFuego Admin'};
const read=['super_admin','finance','analyst'];
const write=['super_admin','finance'];
const root='/admin/merchant/products';

type Row={sku:string;name:string;active:boolean;baseMinor:number;amountMinor:number;offerMinor:number|null;startsAt:string|null;endsAt:string|null};

async function savePrice(form:FormData) {
  'use server';
  const auth=await requireAdmin(write);
  if(!auth) redirect(root+'?result=forbidden');
  const sku=String(form.get('sku') ?? '');
  const base=readPenInput(form.get('base'));
  const offerField=String(form.get('offer') ?? '').trim();
  const offer=offerField ? readPenInput(offerField) : null;
  let start:string|null=null,end:string|null=null;
  let invalidDate=false;
  try { start=asLimaTimestamp(form.get('start'));end=asLimaTimestamp(form.get('end')); } catch { invalidDate=true; }
  if(invalidDate || !/^[A-Z0-9_]{3,64}$/.test(sku) || base===null || base<minimumDigitalPrice ||
      (offerField && (offer===null || offer<minimumDigitalPrice || offer>=base))
      || (!offerField && (start||end)) || (start&&end&&start>=end)) redirect(root+'?result=invalid&sku='+encodeURIComponent(sku));
  const result=await auth.admin.rpc('admin_set_digital_price',{p_sku:sku,p_base:base,p_offer:offer,p_start:start,p_end:end});
  revalidatePath(root);
  revalidatePath('/shop','layout');
  revalidatePath('/gifts');
  redirect(root+'?result='+(result.error?'error':'saved')+'&sku='+encodeURIComponent(sku));
}

export default async function ProductPrices({searchParams}: {searchParams:Promise<{q?:string;result?:string;sku?:string}>}) {
  const auth=await requireAdmin(read);
  if(!auth) return null;
  const [{q,result,sku},data]=await Promise.all([searchParams,auth.admin.rpc('admin_list_digital_prices')]);
  const canWrite=auth.roles.some(role=>write.includes(role));
  const items=Array.isArray(data.data) ? data.data as Row[] : [];
  const filter=String(q??'').trim().slice(0,80).toLowerCase();
  const rows=items.filter(item=>!filter || (item.sku+' '+item.name).toLowerCase().includes(filter));
  const notice=result==='saved'?'Precio guardado.':result==='invalid'?'Revisa importes y fechas. El mínimo es S/ 5.00 y la oferta debe ser menor al precio habitual.':result==='error'?'No se pudo guardar el precio.':null;
  return <section className="adminPage">
    <div className="adminSectionHeader"><div><h1>Precios y ofertas</h1><p>Importes en soles. Horarios de Lima.</p></div><Link className="ghostButton" href="/admin/analytics">Ver panel de tienda</Link></div>
    <form method="get" className="marketingActions">
      <label htmlFor="price-search">Buscar producto</label><input id="price-search" name="q" maxLength={80} defaultValue={filter}/>
      <button className="ghostButton">Buscar</button>
    </form>
    {notice && <p role="status" className={result==='saved'?'adminNotice success':'adminNotice warn'}>{notice}</p>}
    {data.error && <p role="alert">No se pudieron consultar los precios.</p>}
    {!data.error && rows.length===0 && <p>No hay productos para esta búsqueda.</p>}
    {rows.map(item=><details key={item.sku} className="adminPanel merchantEdit" open={sku===item.sku}>
      <summary><strong>{item.name}</strong><span>{item.amountMinor>0 ? formatPEN(item.amountMinor) : 'Sin precio'}</span>
        <small>{item.active?'Activo en catálogo':'Inactivo en catálogo'} · {item.sku}</small></summary>
      {canWrite ? <form action={savePrice} className="adminForm">
        <input type="hidden" name="sku" value={item.sku}/>
        <div className="adminSplit">
          <label>Precio habitual (S/)<input name="base" required inputMode="decimal" maxLength={8} defaultValue={item.baseMinor>0?(item.baseMinor/100).toFixed(2):''}/></label>
          <label>Precio de oferta (S/)<input name="offer" inputMode="decimal" maxLength={8} defaultValue={item.offerMinor===null?'':(item.offerMinor/100).toFixed(2)}/></label>
          <label>Inicio de oferta<input type="datetime-local" name="start" defaultValue={asLimaInput(item.startsAt)}/></label>
          <label>Fin de oferta<input type="datetime-local" name="end" defaultValue={asLimaInput(item.endsAt)}/></label>
        </div>
        <button className="ctaButton">Guardar precio</button>
      </form> : <p>Precio habitual {formatPEN(item.baseMinor)}{item.offerMinor!==null ? ' · Oferta ' + formatPEN(item.offerMinor) : ''}</p>}
    </details>)}
  </section>;
}
