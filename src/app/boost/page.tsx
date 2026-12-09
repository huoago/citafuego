import { freeAccess } from '@/lib/features/free-access';
import { FreeBoost } from '@/components/commercial/free-boost';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { isModuleEnabled } from '@/lib/features/modules';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getSupabaseServerSecret } from '@/lib/supabase/service';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { publicMetadata } from '@/lib/seo';
import { BoostPurchaseButton } from '@/components/commercial/boost-purchase-button';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';
import type { BoostDashboard, BoostEligibility } from '@/lib/commercial/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = publicMetadata({
  title: 'Impulso de perfil – 7 días',
  description: freeAccess ? 'Impulso de perfil gratuito de siete días para perfiles elegibles.' : 'Aumenta tu visibilidad en CitaFuego durante 7 días por S/6.99. Pago único, sin renovación automática y sin garantía de likes o matches.',
  path: '/boost',
});

const fallbackEligibility: BoostEligibility = {
  eligible: false,
  reason: 'migration_pending',
  activeCandidates: 0,
  threshold: 30,
  priceMinor: 699,
  currency: 'PEN',
  durationHours: 168,
  currentWeight: 1,
  activeEntitlement: null,
};

const productJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: 'Impulso de perfil – 7 días',
  description: 'Siete días de mayor visibilidad dentro de candidatos compatibles. Pago único, sin renovación automática. No garantiza likes ni matches.',
  brand: { '@type': 'Brand', name: 'CitaFuego' },
  offers: {
    '@type': 'Offer',
    price: '6.99',
    priceCurrency: 'PEN',
    url: 'https://citafuego.com/boost',
  },
};

export default async function BoostPage() {
  const userId = await getAuthenticatedUserId();
  if (freeAccess) return <main className="commercialPage boostPage">
    <section className="commercialHero">
      <h1>Impulso de perfil gratis</h1>
      <p className="commercialLead">Solicita siete días de mayor visibilidad entre perfiles compatibles. Disponible para perfiles elegibles una vez cada 30 días.</p>
      {userId ? <FreeBoost/> : <Link className="ctaButton" href="/iniciar-sesion?next=%2Fboost">Iniciar sesión para activar</Link>}
      <Link className="ghostButton" href="/me/boost">Ver mi centro de impulso</Link>
    </section>
  </main>;
  const moduleEnabled = await isModuleEnabled('PAID_BOOST_ENABLED');
  const paymentReady = moduleEnabled && Boolean(getSupabaseServerSecret());
  const paypalReady = paymentReady && getPaypalReadiness().checkoutAllowed;
  const yapeReady = paymentReady && Boolean(getYapeConfiguration());
  let dashboard: BoostDashboard | null = null;
  if (userId) {
    const supabase = await createClient();
    const { data } = await supabase.rpc('get_my_boost_dashboard');
    if (data) dashboard = data as BoostDashboard;
  }
  const eligibility = dashboard?.purchase ?? fallbackEligibility;
  const active = dashboard?.active ?? null;

  return <main className="commercialPage boostPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
    <section className="commercialHero">
      <p className="eyebrow">Más visibilidad cuando importa</p>
      <h1>Impulso de perfil – 7 días</h1>
      <p className="commercialLead">Tu perfil entra con prioridad en las recomendaciones de personas que ya cumplen tus preferencias recíprocas. Sin saltar filtros, bloqueos ni controles de seguridad.</p>
      <div className="commercialPrice"><strong>S/6.99</strong><span>pago único · 168 horas</span></div>
      <p className="commercialPaymentMethod">Pago con Yape mediante Mercado Pago.</p>
      <ul className="commercialBenefits">
        <li>7 días de mayor visibilidad.</li>
        <li>Prioridad en recomendaciones compatibles.</li>
        <li>Estadísticas reales de exposición.</li>
        <li>Pago único.</li>
        <li>Sin renovación automática.</li>
        <li>No garantiza likes ni matches.</li>
      </ul>
      {active ? <div className="commercialActive" role="status"><strong>Impulso activo</strong><span>{active.type === 'paid_7d' ? 'Impulso pagado' : 'Impulso por invitación'} · termina {active.expiresAt ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' }).format(new Date(active.expiresAt)) : 'en una fecha pendiente de confirmar'}</span><Link href="/me/boost">Ver estadísticas y cola →</Link></div> : null}
      {userId ? <BoostPurchaseButton eligibility={eligibility} paymentReady={paypalReady} /> : <div className="commercialGuestCta"><Link className="ctaButton" href="/iniciar-sesion?next=%2Fboost">Iniciar sesión para activar</Link><GoogleContinueLink/><Link className="ghostButton" href="/registro">Crear cuenta</Link><small>Solo personas adultas (18+).</small></div>}
      {/* The Mercado Pago SDK needs the checkout route's document-level CSP. */}
      {yapeReady && (!userId || eligibility.eligible) && <a className="ghostButton" href="/boost/yape">Pagar con Yape · S/6.99</a>}
    </section>

    <section className="commercialExplain">
      <article><h2>Qué cambia</h2><p>El impulso multiplica el peso de tu perfil dentro de la lista de candidatos elegibles. No crea personas nuevas, no inventa actividad y no altera la compatibilidad ni la seguridad.</p></article>
      <article><h2>Qué no prometemos</h2><p>No vendemos likes, matches, visitas ni una cantidad fija de impresiones. La exposición depende de cuántas personas activas y compatibles usan CitaFuego en tu zona.</p></article>
      <article><h2>Cuándo no se habilita</h2><p>Si en los últimos 7 días hay menos de {eligibility.threshold} personas activas compatibles en tu zona, la compra se bloquea y te ofrecemos la vía gratuita de invitación.</p></article>
    </section>

    <section className="commercialFinePrint">
      <h2>Condiciones claras</h2>
      <p>El beneficio dura 168 horas desde su activación. Si ya tienes un impulso pagado, la nueva compra se encola y no pierdes el tiempo restante. Si tienes una recompensa por invitación activa, el impulso pagado pasa primero y tu tiempo gratuito se conserva.</p>
      <p>El impulso cuesta S/6.99 con Yape. La opción disponible se muestra antes de iniciar el pago.</p>
      <p>Puedes revisar el estado, la cola y las estadísticas reales en <Link href="/me/boost">tu centro de impulso</Link>. Las recompensas por invitación se revisan con un periodo de observación y límites mensuales.</p>
      <p><Link href="/invitar">Invita a un amigo y gana 3 días gratis</Link> · <Link href="/reembolsos">Política de pagos y reembolsos</Link></p>
    </section>
  </main>;
}
