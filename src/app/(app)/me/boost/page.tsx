import { freeAccess } from '@/lib/features/free-access';
import { FreeBoost } from '@/components/commercial/free-boost';
import Link from 'next/link';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { isModuleEnabled } from '@/lib/features/modules';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getSupabaseServerSecret } from '@/lib/supabase/service';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { BoostPurchaseButton } from '@/components/commercial/boost-purchase-button';
import { PurchaseTracker } from '@/components/analytics/purchase-tracker';
import type { BoostDashboard } from '@/lib/commercial/types';

export const dynamic = 'force-dynamic';

const typeLabel: Record<string, string> = { paid_7d: 'Impulso pagado · 7 días', referral_3d: 'Recompensa por invitación · 3 días', admin_grant: 'Impulso operativo' };
const statusLabel: Record<string, string> = { active: 'Activo', queued: 'En cola', paused: 'Pausado, tiempo conservado', expired: 'Terminado', revoked: 'Revocado', pending: 'Pendiente' };

function remaining(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
}

function paymentMessage(value: string | undefined) {
  if (value === 'success') return { tone: 'success', text: 'Pago recibido. Tu impulso fue verificado y añadido a la cola.' };
  if (value === 'pending') return { tone: 'warn', text: 'El pago quedó pendiente de verificación. No se activará hasta que PayPal confirme la captura.' };
  if (value === 'error') return { tone: 'warn', text: 'No pudimos confirmar el pago. No se activó ningún impulso. Puedes revisar la orden o intentarlo de nuevo.' };
  if (value === 'cancelled') return { tone: 'warn', text: 'Cancelaste el pago. No se cobró nada.' };
  return null;
}

export default async function MyBoostPage({ searchParams }: { searchParams: Promise<{ payment?: string; reason?: string; order?: string }> }) {
  const params = await searchParams;
  const paymentReady = await isModuleEnabled('PAID_BOOST_ENABLED') && Boolean(getSupabaseServerSecret());
  const paypalReady = paymentReady && getPaypalReadiness().checkoutAllowed;
  const yapeReady = paymentReady && Boolean(getYapeConfiguration());
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_boost_dashboard');
  if (error) {
    return <section className="commercialPage"><div className="pageHeader"><p className="eyebrow">Mi impulso</p><h1>Centro de impulso</h1></div><div className="softPanel"><h2>Configuración pendiente</h2><p>El sistema de impulso todavía no está habilitado en esta base de datos. No se ha activado ningún cobro ni beneficio.</p><Link className="ghostButton" href="/boost">Ver producto</Link></div></section>;
  }
  let confirmedOrder: string | undefined;
  if (params.payment === 'success' && params.order && /^[a-f0-9-]{36}$/i.test(params.order)) {
    const userId = await getAuthenticatedUserId();
    if (userId) {
      const { data: order } = await supabase.from('payment_orders').select('id')
        .eq('id', params.order).eq('user_id', userId).eq('provider', 'paypal').eq('status', 'captured').maybeSingle();
      confirmedOrder = order?.id;
    }
  }
  const notice = paymentMessage(params.payment === 'success' && !confirmedOrder ? 'pending' : params.payment);
  const dashboard = data as BoostDashboard;
  const active = dashboard.active;
  const stats = dashboard.stats;
  const maxDaily = Math.max(1, ...stats.daily.map((day) => day.impressions));

  return <section className="commercialPage meBoostPage">
    {confirmedOrder && <PurchaseTracker transactionId={confirmedOrder} />}
    <div className="pageHeader"><p className="eyebrow">Mi impulso</p><h1>Tu visibilidad, con datos reales</h1><p className="muted">Aquí ves el estado de tu impulso, la cola y las impresiones verificadas. No mostramos métricas inventadas ni promesas de matches.</p></div>
    {notice ? <div className={`commercialNotice ${notice.tone}`} role="status">{notice.text}</div> : null}

    <div className="boostStatusGrid">
      <article className={`boostStatusCard${active ? ' active' : ''}`}>
        <span className="eyebrow">Estado actual</span>
        {active ? <>
          <h2>{typeLabel[active.type] ?? active.type}</h2>
          <p className="boostBigTime">{remaining(active.remainingSeconds)}</p>
          <p>Termina el {active.expiresAt ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' }).format(new Date(active.expiresAt)) : 'una fecha pendiente de confirmar'} (America/Lima).</p>
          <span className="boostWeight">Peso de recomendación · {Number(active.priorityWeight).toFixed(1)}×</span>
        </> : <>
          <h2>Sin impulso activo</h2>
          <p>Tu perfil sigue participando en recomendaciones con el peso normal. Puedes comprar 7 días o ganar 3 días invitando a una persona.</p>
          <Link className="ghostButton" href="/boost">Ver Impulso de perfil</Link>
        </>}
      </article>
      <article className="boostStatusCard">
        <span className="eyebrow">Cola</span>
        <h2>{dashboard.queued} {dashboard.queued === 1 ? 'beneficio en espera' : 'beneficios en espera'}</h2>
        <p>El impulso pagado pasa primero. Si tienes una recompensa por invitación activa, se pausa y conserva su tiempo restante.</p>
        {dashboard.next ? <p className="boostNext">Siguiente: {typeLabel[dashboard.next.type] ?? dashboard.next.type} · {statusLabel[dashboard.next.status] ?? dashboard.next.status}</p> : <p className="muted">No hay otros beneficios en cola.</p>}
        <Link className="ghostButton" href="/invitar">Invitar y ganar 3 días</Link>
      </article>
    </div>

    <div className="boostStatsHeader"><div><p className="eyebrow">Exposición verificada</p><h2>Datos del periodo</h2></div><small>Periodo: {new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' }).format(new Date(stats.periodStart))} → {new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' }).format(new Date(stats.periodEnd))}</small></div>
    {!stats.enoughData ? <div className="commercialNotice warn"><strong>Todavía no hay suficientes datos.</strong><span>Necesitamos al menos 5 impresiones verificadas para mostrar una lectura útil. El contador real ya está registrando exposiciones cuando tu tarjeta permanece visible.</span></div> : null}
    <div className="boostMetricGrid">
      <article><small>Hoy</small><strong>{stats.todayImpressions}</strong><span>impresiones</span></article>
      <article><small>Periodo</small><strong>{stats.impressions}</strong><span>impresiones válidas</span></article>
      <article><small>Personas distintas</small><strong>{stats.uniqueViewers}</strong><span>visitantes únicos</span></article>
      <article><small>Visitas al perfil</small><strong>{stats.profileVisits}</strong><span>aperturas reales</span></article>
      <article><small>Likes recibidos</small><strong>{stats.likes}</strong><span>en el periodo</span></article>
      <article><small>Matches nuevos</small><strong>{stats.matches}</strong><span>en el periodo</span></article>
    </div>

    <div className="boostChartCard">
      <div className="boostStatsHeader"><div><h3>Últimos 7 días</h3><p>Impresiones válidas por día (America/Lima).</p></div><small>{stats.previousPeriodImpressions} en el periodo comparable anterior</small></div>
      <div className="boostBars" role="img" aria-label="Impresiones verificadas de los últimos siete días">
        {stats.daily.map((day) => <div className="boostBarColumn" key={day.date}><span className="boostBarValue">{day.impressions}</span><div className="boostBarTrack"><div className="boostBarFill" style={{ height: `${Math.max(3, Math.round((day.impressions / maxDaily) * 100))}%` }} /></div><small>{new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: 'numeric', timeZone: 'America/Lima' }).format(new Date(`${day.date}T12:00:00Z`))}</small></div>)}
      </div>
    </div>

    <section className="boostPurchaseSection">
      <div><p className="eyebrow">Ampliar</p><h2>Activar otro periodo de 7 días</h2><p>El nuevo pago se añade a la cola. No se solapa con el impulso actual ni con tus recompensas gratuitas.</p></div>
      {freeAccess ? <FreeBoost/> : <BoostPurchaseButton eligibility={dashboard.purchase} paymentReady={paypalReady} compact />}
      {/* The Mercado Pago SDK needs the checkout route's document-level CSP. */}
      {!freeAccess && yapeReady && dashboard.purchase.eligible && <a className="ghostButton" href="/boost/yape">Pagar con Yape · S/6.99</a>}
    </section>

    <div className="boostHistoryCard">
      <div className="boostStatsHeader"><div><h3>Historial de impulso</h3><p>Solo pagos confirmados y recompensas aprobadas.</p></div><Link href="/reembolsos">Pagos y reembolsos</Link></div>
      <div className="adminTableWrap"><table><thead><tr><th>Tipo</th><th>Estado</th><th>Inicio</th><th>Fin</th><th>Peso</th></tr></thead><tbody>
        {dashboard.history.length ? dashboard.history.map((item) => <tr key={item.id}><td>{typeLabel[item.type] ?? item.type}</td><td>{statusLabel[item.status] ?? item.status}</td><td>{item.startAt ? new Date(item.startAt).toLocaleString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td><td>{item.expiresAt ? new Date(item.expiresAt).toLocaleString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td><td>{Number(item.priorityWeight).toFixed(1)}×</td></tr>) : <tr><td colSpan={5}>Todavía no hay impulsos registrados.</td></tr>}
      </tbody></table></div>
    </div>

    <div className="commercialFinePrint"><h2>Cómo medimos</h2><p>Una impresión válida exige que tu tarjeta haya estado al menos un 50% visible durante más de un segundo en la pantalla de otra persona adulta. No contamos consultas a la base de datos, perfiles propios, cuentas de prueba, personal interno ni recargas repetidas de la misma sesión.</p><p>Si no hay datos suficientes, lo decimos. No convertimos una muestra pequeña en un porcentaje de mejora.</p></div>
  </section>;
}
