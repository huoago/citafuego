'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useRef, useState, type FormEvent } from 'react';

type MercadoPagoSdk = new (publicKey: string, options: { locale: string }) => {
  yape: (input: { otp: string; phoneNumber: string }) => { create: () => Promise<{ id?: string }> };
};

const storageKey = 'cf_yape_attempt';
type PaymentResult = { orderId?: string; status?: string; error?: string };

export function YapePaymentForm({ publicKey }: { publicKey: string }) {
  const submitting = useRef(false);
  const key = useRef<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [checking, setChecking] = useState(false);

  function attemptKey() {
    if (key.current) return key.current;
    const generatedKey = crypto.randomUUID();
    try {
      const savedKey = sessionStorage.getItem(storageKey);
      if (savedKey) {
        key.current = savedKey;
        return savedKey;
      }
      sessionStorage.setItem(storageKey, generatedKey);
    } catch { /* The current tab can still retry with the in-memory key. */ }
    key.current = generatedKey;
    return generatedKey;
  }

  function clearAttempt() {
    key.current = null;
    try {
      sessionStorage.removeItem(storageKey);
    } catch { /* No browser storage. */ }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sdkReady || submitting.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const sdk = (window as Window & { MercadoPago?: MercadoPagoSdk }).MercadoPago;
    if (!sdk) return;
    submitting.current = true;
    setWorking(true);
    setMessage('');
    setResult(null);
    try {
      const mp = new sdk(publicKey, { locale: 'es-PE' });
      const { id: token } = await mp.yape({
        otp: String(fields.get('otp') ?? ''),
        phoneNumber: String(fields.get('phone') ?? ''),
      }).create().catch(() => ({ id: undefined }));
      if (!token) {
        setMessage('Yape no aceptó el código. Revisa el celular y genera un código nuevo en tu aplicación.');
        return;
      }

      const response = await fetch('/api/payments/yape/create-payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, email: fields.get('email'), idempotencyKey: attemptKey() }),
      });
      const payment: PaymentResult = await response.json();
      setResult(payment);
      if (payment.status === 'captured') {
        clearAttempt();
        setMessage('Pago confirmado. Tu impulso está disponible en el centro de impulso.');
      } else if (payment.status === 'failed') {
        clearAttempt();
        setMessage('Yape rechazó el pago. Puedes intentarlo de nuevo con otro código.');
      } else if (payment.status === 'refunded' || payment.status === 'chargeback') {
        clearAttempt();
        setMessage('El proveedor informó que el pago fue revertido.');
      } else if (payment.status === 'processing') {
        setMessage('Estamos verificando el pago con Mercado Pago. Consulta la orden antes de volver a pagar.');
      } else {
        setMessage('No pudimos iniciar el pago. Revisa que tu perfil pueda comprar un impulso.');
      }
    } catch {
      setMessage('No pudimos confirmar la solicitud. Si ya ves un cargo en Yape, consulta soporte antes de volver a pagar.');
    } finally {
      const otp = form.elements.namedItem('otp');
      if (otp instanceof HTMLInputElement) otp.value = '';
      submitting.current = false;
      setWorking(false);
    }
  }

  async function checkOrder() {
    if (!result?.orderId || checking) return;
    setChecking(true);
    try {
      const response = await fetch(`/api/payments/orders/${encodeURIComponent(result.orderId)}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('status_unavailable');
      const payload = await response.json() as { order?: { status?: string } };
      const status = payload.order?.status;
      if (status === 'captured') {
        clearAttempt();
        setResult({ ...result, status });
        setMessage('Pago confirmado. Tu impulso está disponible en el centro de impulso.');
      } else if (status === 'failed' || status === 'refunded' || status === 'chargeback') {
        clearAttempt();
        setResult({ ...result, status });
        setMessage(status === 'failed' ? 'Yape rechazó el pago. Puedes intentarlo de nuevo.' : 'El pago fue revertido.');
      } else {
        setMessage('El pago sigue pendiente de confirmación.');
      }
    } catch {
      setMessage('No pudimos consultar el pago. Usa el número de orden para consultar con soporte.');
    } finally {
      setChecking(false);
    }
  }

  const terminal = result?.status === 'captured' || result?.status === 'processing';
  return <>
    <Script src="https://sdk.mercadopago.com/js/v2" strategy="afterInteractive"
      onReady={() => setSdkReady(true)}
      onError={() => setMessage('No pudimos cargar Mercado Pago. Vuelve a abrir esta página.')} />
    {!terminal && <form className="softPanel" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={working || !sdkReady}>
        <label>Celular afiliado a Yape<input name="phone" type="tel" autoComplete="tel-national"
          inputMode="numeric" pattern="[0-9]{9}" maxLength={9} required /></label>
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>Código de aprobación de Yape<input name="otp" type="password" autoComplete="off"
          inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
        <button type="submit" className="ctaButton">{working ? 'Verificando…' : 'Pagar S/6.99 con Yape'}</button>
      </fieldset>
    </form>}
    {message && <p role="status" className="commercialNotice">{message}</p>}
    {result?.orderId && <p>Orden <code>{result.orderId}</code></p>}
    {result?.status === 'processing' && <button type="button" className="ghostButton" disabled={checking}
      onClick={() => void checkOrder()}>Consultar estado del pago</button>}
    {terminal && <Link href="/me/boost">Ir al centro de impulso</Link>}
  </>;
}
