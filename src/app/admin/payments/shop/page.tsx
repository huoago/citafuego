import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';
const statuses = ['created', 'captured', 'failed', 'refunded', 'disputed'] as const;
const statusLabels = {
  created: 'Pendiente', captured: 'Pagada', failed: 'Fallida', refunded: 'Reembolsada', disputed: 'En disputa',
};
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Lima' });

export default async function ShopOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!await requireAdmin(['super_admin', 'finance', 'analyst'])) {
    return <section className="adminPanel"><h2>Órdenes de tienda</h2><p>Acceso restringido a los roles de pagos.</p></section>;
  }
  const { status } = await searchParams;
  const filter = statuses.find((item) => item === status);
  let rows: { id: string; provider: string; amount_minor: number; currency: string; status: keyof typeof statusLabels; created_at: string }[] = [];
  let failed = false;
  const delivery = new Map<string,string>();
  try {
    const query = createServiceClient().from('gift_orders').select('id,provider,amount_minor,currency,status,created_at')
      .eq('product_id', 'SHOP_CART').order('created_at', { ascending: false }).limit(100);
    const result = await (filter ? query.eq('status', filter) : query);
    failed = Boolean(result.error);
    rows = result.data ?? [];
    if(rows.length){
      const db=createServiceClient();
      const ids=rows.map(r=>r.id);
      const [lines,rights]=await Promise.all([
        db.from('shop_order_items').select('order_id,sku').in('order_id',ids),
        db.from('shop_entitlements').select('order_id,sku,id').eq('status','active').in('order_id',ids)
      ]);
      if(!lines.error && !rights.error) {
        const active=rights.data??[];
        const issued=active.length ? await db.from('shop_issued_reports').select('entitlement_id').in('entitlement_id',active.map(r=>r.id)) : {data:[],error:null};
        for(const row of rows) {
          const items=lines.data.filter(line=>line.order_id===row.id);
          const owned=active.filter(r=>r.order_id===row.id);
          if(row.status!=='captured') {
            delivery.set(row.id,owned.length?'Revisar permisos':'Sin acceso');
          } else if(!items.length || items.length!==owned.length || !items.every(line=>owned.some(r=>r.sku===line.sku))) {
            delivery.set(row.id,'Revisar permisos');
          } else {
            const count=owned.filter(r=>issued.data?.some(pdf=>pdf.entitlement_id===r.id)).length;
            delivery.set(row.id,issued.error?'Permisos activos · emisión sin verificar':'Permisos activos · PDF emitidos: '+count);
          }
        }
      }
    }
  } catch { failed = true; }
  return <section>
    <div className="adminSectionHeader"><h2>Órdenes de tienda</h2><Link className="adminButton" href="/admin/payments">Pagos</Link></div>
    <form className="adminFilters" method="get">
      <label>Estado <select name="status" defaultValue={filter ?? ''}>
        <option value="">Todos los estados</option>
        {statuses.map((item) => <option value={item} key={item}>{statusLabels[item]}</option>)}
      </select></label>
      <button type="submit">Filtrar</button>
    </form>
    {failed ? <p className="adminNotice danger" role="alert">No se pudieron consultar las órdenes.</p> : <div className="adminTableWrap">
      <table className="adminTable">
        <caption>Últimas 100 órdenes del carrito. La emisión de un PDF no confirma su descarga.</caption>
        <thead><tr><th scope="col">Orden</th><th scope="col">Fecha</th><th scope="col">Proveedor</th><th scope="col">Importe</th><th scope="col">Estado</th><th scope="col">Entrega</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <td><code>{row.id}</code></td><td>{dateFormat.format(new Date(row.created_at))}</td><td>{row.provider === 'yape' ? 'Yape' : row.provider}</td>
          <td>{new Intl.NumberFormat('es-PE', { style: 'currency', currency: row.currency }).format(row.amount_minor / 100)}</td>
          <td><span className="adminBadge">{statusLabels[row.status] ?? row.status}</span></td><td>{delivery.get(row.id) ?? 'Sin verificar'}</td>
        </tr>)}
        {!rows.length && <tr><td className="adminEmpty" colSpan={6}>No hay órdenes con este filtro.</td></tr>}</tbody>
      </table>
    </div>}
  </section>;
}
