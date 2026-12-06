'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Script from 'next/script';

type Product = { sku: string; amountMinor: number; amountLabel: string; enabled: boolean };
type Config = { configured: boolean; publicKey: string | null; products: Product[] };
type MercadoPago = new (key: string, options: { locale: string }) => {
  yape: (options: { phoneNumber: string; otp: string }) => { create: () => Promise<{ id?: string }> };
};

export function GiftCheckoutButton({ sku, projectId, creatorToken, session, onCaptured }: {
  sku: string; projectId: string; creatorToken: string; session: string; onCaptured: () => void;
}) {
  const [config, setConfig] = useState<Config | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/gifts/payments/yape/config', { signal: controller.signal }).then((r) => r.json()).then(setConfig)
      .catch(() => { if (!controller.signal.aborted) setConfig({ configured: false, publicKey: null, products: [] }); });
    return () => controller.abort();
  }, []);

  const product = config?.products.find((item) => item.sku === sku);

  async function buy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !product?.enabled || !config?.publicKey) return;
    const sdk = (window as Window & { MercadoPago?: MercadoPago }).MercadoPago;
    if (!sdk) { setNotice('No se pudo cargar Yape. Recarga la página.'); return; }
    const form = event.currentTarget;
    const values = new FormData(form);
    inFlight.current = true;
    setBusy(true);
    setNotice('');
    try {
      const mp = new sdk(config.publicKey, { locale: 'es-PE' });
      const token = await mp.yape({ phoneNumber: String(values.get('phone')), otp: String(values.get('otp')) }).create();
      if (!token.id) { setNotice('Revisa el celular y el código de Yape.'); return; }
      const response = await fetch('/api/gifts/payments/yape/create-payment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku, projectId, creatorToken, session, token: token.id,
          email: values.get('email'), expectedAmountMinor: product.amountMinor, idempotencyKey: crypto.randomUUID() }),
      });
      const result = await response.json();
      if (!response.ok) {
        setNotice(result.error === 'price_mismatch' ? 'El precio cambió. Recarga y revisa el importe.'
          : 'Consulta la compra antes de volver a pagar.');
      } else if (result.status === 'captured') {
        setNotice('Pago confirmado.');
        onCaptured();
      } else {
        setNotice(result.status === 'failed' ? 'Yape rechazó el pago. Revisa el código en la aplicación.'
          : 'Pago en verificación. Usa «Consultar compras» para comprobar la entrega.');
      }
    } catch { setNotice('Consulta la compra antes de volver a pagar.'); }
    finally {
      const otp = form.elements.namedItem('otp');
      if (otp instanceof HTMLInputElement) otp.value = '';
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (!config) return <p role="status">Consultando Yape…</p>;
  if (!config.configured || !product?.enabled) return <p role="status">Pago con Yape temporalmente indisponible.</p>;

  return <>
    <Script src="https://sdk.mercadopago.com/js/v2" strategy="afterInteractive"
      onReady={() => setLoaded(true)} onError={() => setNotice('No se pudo cargar Yape.')}/>
    <form className="giftCheckout" onSubmit={buy}>
      <fieldset disabled={!loaded || busy}>
        <label>Celular Yape<input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{9}" maxLength={9} required/></label>
        <label>Correo del pago<input name="email" type="email" maxLength={254} required/></label>
        <label>Código de aprobación<input name="otp" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required/></label>
        <button className="ctaButton">{busy ? 'Verificando…' : 'Pagar ' + product.amountLabel + ' con Yape'}</button>
      </fieldset>
    </form>
    {notice && <p role="status">{notice}</p>}
  </>;
}
