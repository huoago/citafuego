import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { BoostConfigForm } from '@/components/admin/boost-config-form';

export const dynamic = 'force-dynamic';

type ConfigItem = { key: string; value: unknown; description: string; immutable?: boolean };

function money(minor: unknown, currency = 'USD') {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(Number(minor ?? 0) / 100);
}

export default async function RevenueAdmin() {
  const auth = await requireAdmin(['super_admin', 'finance', 'analyst', 'growth']);
  if (!auth) return null;
  const [dashboardResult, configResult, ordersResult] = await Promise.all([
    auth.admin.rpc('admin_get_commercial_dashboard', { p_days: 30 }),
    auth.admin.rpc('admin_get_boost_config'),
    auth.admin.from('payment_orders').select('id,user_id,product_id,provider,amount_minor,currency,status,created_at,captured_at,provider_order_id').order('created_at', { ascending: false }).limit(50),
  ]);
  if (dashboardResult.error || configResult.error) {
    return <section><div className="adminSectionHeader"><div><p className="eyebrow">Comercial · impulso</p><h2>Ingresos y visibilidad</h2></div></div><div className="adminNotice danger"><strong>Migración comercial pendiente</strong><span>Las tablas y RPC de impulso todavía no están aplicadas en esta base de datos. No hay cobros ni beneficios activos. Aplica la migración <code>20261130190000_commercial_boost_referrals_v1.sql</code> antes de usar este panel.</span></div></section>;
  }
  const m = dashboardResult.data as Record<string, any>;
  const config = (configResult.data as { config?: ConfigItem[] })?.config ?? [];
  const orders = ordersResult.data ?? [];
  const readiness = getPaypalReadiness();
  const revenue = m.revenue ?? {};
  const yapeRevenue = m.yapeRevenue ?? {};
  const yape = getYapeConfiguration();
  const ordersData = m.orders ?? {};
  const entitlements = m.entitlements ?? {};
  const referrals = m.referrals ?? {};
  const recommendations = m.recommendations ?? {};
  const anomalies = m.anomalies ?? {};

  return <section>
    <div className="adminSectionHeader"><div><p className="eyebrow">Comercial · impulso</p><h2>Ingresos y visibilidad</h2><p className="muted">Órdenes reales de PayPal y Yape, ingresos, reembolsos, recompensas por invitación, densidad y cumplimiento. Ningún importe se estima como ingreso si no tiene una captura confirmada.</p></div><div className="adminInlineActions"><Link className="ghostButton" href="/admin/payments">Centro de pagos</Link><Link className="ghostButton" href="/admin/integrations">Integraciones</Link></div></div>

    <div className={`adminNotice ${readiness.configured && readiness.webhookConfigured ? '' : 'warn'}`}>
      <b>PayPal:</b> {readiness.configured ? `configurado en ${readiness.environment}` : 'sin credenciales'} · webhook {readiness.webhookConfigured ? 'configurado' : 'pendiente'} · producción {readiness.livePaymentAllowed ? 'habilitada' : 'bloqueada'}.
      {!readiness.webhookConfigured ? ' No se debe aceptar dinero real sin verificación de webhook.' : null}
    </div>

    <div className={`adminNotice ${yape ? '' : 'warn'}`}>
      <b>Yape:</b> {yape ? `configurado en ${yape.live ? 'producción' : 'pruebas'}` : 'configuración o aprobación pendiente'}.
    </div>

    <div className="adminMetricGrid">
      <article><small>Órdenes hoy</small><strong>{ordersData.today ?? 0}</strong></article>
      <article><small>Órdenes 30d</small><strong>{ordersData.total ?? 0}</strong></article>
      <article><small>Capturadas</small><strong>{ordersData.captured ?? 0}</strong></article>
      <article><small>Éxito de pago</small><strong>{ordersData.successRate == null ? '—' : `${ordersData.successRate}%`}</strong></article>
      <article><small>Ingreso bruto</small><strong>{money(revenue.grossMinor)}</strong><span>{money(yapeRevenue.grossMinor, 'PEN')}</span></article>
      <article><small>Reembolsos</small><strong>{money(revenue.refundedMinor)}</strong><span>{money(yapeRevenue.refundedMinor, 'PEN')}</span></article>
      <article><small>Contracargos</small><strong>{money(revenue.chargebackMinor)}</strong><span>{money(yapeRevenue.chargebackMinor, 'PEN')}</span></article>
      <article><small>Neto registrado</small><strong>{money(revenue.netMinor)}</strong><span>{money(yapeRevenue.netMinor, 'PEN')}</span></article>
    </div>

    <div className="adminNotice warn"><b>Comisiones PayPal:</b> todavía no hay una fuente de comisiones por transacción conectada. El campo de comisiones se mantiene <b>desconocido</b> en lugar de inventar un porcentaje. El neto mostrado es cobros confirmados menos reembolsos y contracargos, no beneficio contable.</div>

    <div className="adminSplit">
      <div className="adminPanel"><h3>Impulsos</h3><div className="adminSignalList"><span>Activos <b>{entitlements.active ?? 0}</b></span><span>Pagados activos <b>{entitlements.paidActive ?? 0}</b></span><span>Invitación activos <b>{entitlements.referralActive ?? 0}</b></span><span>En cola <b>{entitlements.queued ?? 0}</b></span><span>Pagados sin impresiones <b>{entitlements.zeroImpressionPaid ?? 0}</b></span></div></div>
      <div className="adminPanel"><h3>Invitaciones · 30d</h3><div className="adminSignalList"><span>Total <b>{referrals.total ?? 0}</b></span><span>Válidas <b>{referrals.qualified ?? 0}</b></span><span>Pendientes <b>{referrals.pending ?? 0}</b></span><span>Rechazadas <b>{referrals.rejected ?? 0}</b></span><span>Fraude <b>{referrals.fraud ?? 0}</b></span><span>Conversión <b>{referrals.conversionRate == null ? '—' : `${referrals.conversionRate}%`}</b></span></div></div>
    </div>

    <div className="adminSplit">
      <div className="adminPanel"><h3>Recomendación</h3><div className="adminSignalList"><span>Impresiones medias pagadas <b>{recommendations.avgPaidImpressions ?? 0}</b></span><span>Impresiones medias invitación <b>{recommendations.avgReferralImpressions ?? 0}</b></span><span>Impresiones medias normales <b>{recommendations.avgNormalImpressions ?? 0}</b></span><span>Likes / 1.000 impresiones <b>{recommendations.likesPer1000 ?? '—'}</b></span><span>Matches / 1.000 impresiones <b>{recommendations.matchesPer1000 ?? '—'}</b></span><span>Umbral de candidatos <b>{recommendations.activeCandidateThreshold ?? 0}</b></span></div></div>
      <div className={`adminPanel ${Number(anomalies.activePaidWithoutImpressions ?? 0) > 0 ? 'adminNotice danger' : ''}`}><h3>Alertas</h3><div className="adminSignalList"><span>Pagados sin impresiones <b>{anomalies.activePaidWithoutImpressions ?? 0}</b></span><span>Webhooks fallidos · 24h <b>{anomalies.failedWebhooks24h ?? 0}</b></span><span>Órdenes pendientes &gt; 1h <b>{anomalies.pendingOrdersOlderThan1h ?? 0}</b></span></div><p className="muted">Una alerta de cero impresiones no significa fraude: puede ser falta de candidatos o un fallo de instrumentación. Requiere revisión humana.</p></div>
    </div>

    <div className="adminTableWrap"><h3>Densidad por distrito</h3><table className="adminTable"><thead><tr><th>Distrito</th><th>Perfiles activos</th><th>Con foto aprobada</th></tr></thead><tbody>{(m.districts ?? []).map((row: { district: string; activeProfiles: number; withApprovedPhoto: number }) => <tr key={row.district}><td>{row.district}</td><td>{row.activeProfiles}</td><td>{row.withApprovedPhoto}</td></tr>)}{!(m.districts ?? []).length ? <tr><td colSpan={3} className="adminEmpty">Sin datos de distrito.</td></tr> : null}</tbody></table></div>

    <div className="adminTableWrap"><h3>Órdenes recientes</h3><table className="adminTable"><thead><tr><th>Fecha</th><th>Usuario</th><th>Producto</th><th>Canal</th><th>Importe</th><th>Estado</th><th>Referencia</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td>{new Date(order.created_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</td><td><code>{String(order.user_id).slice(0, 8)}…</code></td><td>{order.product_id}</td><td>{order.provider}</td><td>{money(order.amount_minor, order.currency)}</td><td><span className="adminBadge">{order.status}</span></td><td><code>{order.provider_order_id ? `${String(order.provider_order_id).slice(0, 8)}…` : '—'}</code></td></tr>)}{!orders.length ? <tr><td colSpan={7} className="adminEmpty">Todavía no hay órdenes.</td></tr> : null}</tbody></table></div>

    <div className="adminTableWrap"><h3>Configuración operativa</h3><table className="adminTable"><thead><tr><th>Parámetro</th><th>Valor</th><th>Descripción</th><th>Tipo</th></tr></thead><tbody>{config.map((item) => <tr key={item.key}><td><code>{item.key}</code></td><td>{JSON.stringify(item.value)}</td><td>{item.description}</td><td>{item.immutable ? 'Inmutable' : 'Editable'}</td></tr>)}</tbody></table></div>
    <BoostConfigForm items={config} />

    <p className="muted">Las bajas, devoluciones y contracargos se procesan solo por webhook o API verificada. Este panel no simula pagos. Los días gratis no se suman como pesos separados: se encolan después del impulso pagado.</p>
  </section>;
}
