'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { BoostEligibility } from '@/lib/commercial/types';
import { trackEvent } from '@/lib/analytics/client';

function newKey() {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `boost-${random}`;
}

function keyForSession() {
  const storageKey = 'cf_boost_idempotency';
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing) return existing;
    const value = newKey();
    sessionStorage.setItem(storageKey, value);
    return value;
  } catch {
    return newKey();
  }
}

const messages: Record<string, string> = {
  low_candidate_density: 'Todavía no hay suficientes personas activas compatibles en tu zona. Por ahora puedes invitar a un amigo y ganar 3 días gratis.',
  paypal_not_configured: 'El pago con PayPal todavía no está habilitado en este entorno.',
  migration_pending: 'El sistema de pagos está terminando su configuración. Inténtalo más tarde.',
  profile_inactive: 'Tu perfil debe estar activo para comprar un impulso.',
  test_account: 'Las cuentas de prueba no pueden comprar visibilidad.',
  boost_disabled: 'El impulso está temporalmente pausado por operaciones.',
  region_disabled: 'El impulso todavía no está disponible en tu región.',
  product_terms_mismatch: 'El producto cambió de condiciones y la compra fue bloqueada. No se cobró nada.',
  order_creation_failed: 'No pudimos crear la orden. Inténtalo de nuevo.',
  paypal_unavailable: 'PayPal no respondió. No se cobró nada; inténtalo de nuevo.',
  provider_order_binding_failed: 'No pudimos vincular la orden con PayPal. No se activó ningún impulso.',
};

export function BoostPurchaseButton({ eligibility, paymentReady, compact = false }: { eligibility: BoostEligibility; paymentReady: boolean; compact?: boolean }) {
  const router = useRouter();
  const [idempotencyKey] = useState(() => keyForSession());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const reason = eligibility.eligible ? '' : (messages[eligibility.reason] ?? 'La compra no está disponible para tu cuenta en este momento.');
  const disabled = busy || !eligibility.eligible || !paymentReady;

  async function buy() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/payments/paypal/create-order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ idempotencyKey }),
      });
      const data = await response.json().catch(() => ({})) as { approveUrl?: string; error?: string };
      if (response.status === 401) {
        router.push('/iniciar-sesion?next=%2Fboost');
        return;
      }
      if (!response.ok || !data.approveUrl) {
        trackEvent('payment_failed', { stage: 'create_order', reason: String(data.error ?? 'unknown') });
        setError(messages[String(data.error ?? '')] ?? 'No pudimos iniciar el pago. No se cobró nada.');
        return;
      }
      trackEvent('begin_checkout', { method: 'paypal', value: 1.99, currency: 'USD', items: 1 });
      // The destination is PayPal's external checkout, returned by the server.
      window.location.assign(data.approveUrl);
    } catch {
      setError('No hay conexión con PayPal. No se cobró nada.');
    } finally {
      setBusy(false);
    }
  }

  return <div className={`boostPurchase${compact ? ' compact' : ''}`} data-boost-purchase>
    <button type="button" className="ctaButton boostBuyButton" disabled={disabled} onClick={() => void buy()}>
      {busy ? 'Abriendo PayPal…' : 'Activar impulso por US$1.99'}
    </button>
    <small>Pago único · 7 días · Sin renovación automática</small>
    {!paymentReady ? <p className="boostNotice">PayPal se está configurando. El botón permanecerá bloqueado hasta verificar el entorno y el webhook.</p> : null}
    {!eligibility.eligible ? <div className="boostProtection" role="status"><strong>Compra protegida</strong><p>{reason}</p><Link href="/invitar">Invitar y ganar 3 días gratis →</Link></div> : null}
    {eligibility.eligible && eligibility.activeCandidates < eligibility.threshold + 5 ? <p className="boostNotice">Hay {eligibility.activeCandidates} personas activas compatibles ahora. No garantizamos likes ni matches.</p> : null}
    {error ? <p className="formError" role="alert">{error}</p> : null}
  </div>;
}
