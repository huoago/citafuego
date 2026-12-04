import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';
import { InterfaceIcon } from '@/components/interface/icon';

export const dynamic = 'force-dynamic';
const candidates = [
  {name: 'Antom China', status: 'Admisión recomendada', details: 'AntomCN admite entidades de China continental y cobra a compradores de Alipay en CNY. Las funciones de citas en línea requieren una evaluación de riesgo adicional.', url: 'https://docs.antom.com/ac/antomop/alipay_cn?lang=zh-cn'},
  {name: 'Waffo', status: 'Requiere alta del comercio', details: 'Alipay figura en su catálogo. Confirma con Waffo si acepta el dominio, la categoría de productos digitales y la cuenta de liquidación.', url: 'https://waffo.com/en/payment-methods'},
  {name: 'Alipay para comercios', status: 'Requiere contratación', details: 'Ofrece pago web para escritorio y móvil. El contrato del comercio determina el alcance y las condiciones del sitio.', url: 'https://b.alipay.com/signing/productScene.htm?navKey=wysk&sceneId=wysk'},
] as const;

export default async function AlipayChannels() {
  const auth = await requireAdmin(['super_admin', 'finance']);
  if (!auth) return <section className="adminPanel"><h2>Canales de Alipay</h2><p>Acceso restringido a los roles de pagos.</p></section>;
  const { data, error } = await auth.admin.rpc('get_public_operator_profile');
  const published = (data as { published?: boolean } | null)?.published === true;
  return <section>
    <div className="adminSectionHeader"><h2>Canales de Alipay</h2><Link className="adminButton" href="/admin/payments">Pagos</Link></div>
    <p className="adminNotice warn">La tienda todavía no tiene un canal Alipay operativo. El proveedor debe aprobar el dominio, el comercio y las categorías de productos.</p>
    {error ? <p className="adminNotice" role="status">No se pudo verificar el operador legal publicado.</p> : !published &&
      <p className="adminNotice warn">Falta publicar el operador legal de la tienda.
        {auth.roles.includes('super_admin') && <> <Link href="/admin/legal">Operador legal</Link></>}</p>}
    <div className="adminCardGrid">
      {candidates.map((candidate) => <article key={candidate.name} className="adminPanel">
        <InterfaceIcon name="payment"/>
        <h3>{candidate.name}</h3>
        <span className="adminStatus warn">{candidate.status}</span>
        <p>{candidate.details}</p>
        <a className="adminButton" href={candidate.url} target="_blank" rel="noreferrer">Requisitos oficiales</a>
      </article>)}
    </div>
  </section>;
}
