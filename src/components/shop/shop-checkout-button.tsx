'use client';
import { useState } from 'react';
import Script from 'next/script';

declare global { interface Window { MercadoPago?: unknown } }
const SDK = 'https://sdk.mercadopago.com/js/v2';

export function ShopCheckoutButton({ sku, priceLabel }: { sku: string; priceLabel: string }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  function buy() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError('Escribe un correo para el comprobante.'); return; }
    setBusy(true); setError(''); setOk('');
    const mp = window.MercadoPago as { checkout?: (opts: unknown) => void } | undefined;
    if (!mp?.checkout) { setError('Mercado Pago no cargó. Recarga la página.'); setBusy(false); return; }
    mp.checkout({
      paymentMethods: { yape: 'yape' } as never,
      autoOpen: true,
      render: { container: '.shop-cho-container', label: 'Pagar' } as never,
      callbacks: {
        onReady: () => setBusy(false),
        onError: () => { setError('No se pudo iniciar el pago con Yape.'); setBusy(false); },
        onToken: async (token: string) => {
          try {
            const res = await fetch('/api/shop/checkout/create-payment', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sku, email, token, idempotencyKey: crypto.randomUUID(), session: 'shop' }) });
            const j = await res.json().catch(() => null);
            if (res.ok) setOk('Pago enviado. Confirma en tu app Yape. Tras confirmar, tu descarga se habilita aquí.');
            else setError(j?.error === 'yape_provider_unavailable' ? 'No se pudo procesar el pago.' : 'Pago no procesado: ' + (j?.error ?? 'error'));
          } catch { setError('Error de red al procesar el pago.'); }
          finally { setBusy(false); }
        },
      } as never,
    });
  }

  return <div className="giftCheckout">
    <Script src={SDK} strategy="afterInteractive" />
    <div className="shop-cho-container" />
    <label>Correo (comprobante)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
    <button className="ctaButton" disabled={busy} onClick={buy}>{busy ? 'Abriendo Yape…' : `Comprar por ${priceLabel} (Yape)`}</button>
    {ok ? <p className="giftHint">{ok}</p> : null}
    {error ? <p className="giftHint">{error}</p> : null}
  </div>;
}
