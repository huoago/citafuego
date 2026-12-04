'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { isDesignEdition, STUDIO_VIDEO } from '@/lib/shop/studio-products';

const labels: Record<string, string> = {
  unavailable: 'No pudimos consultar tu edición. Vuelve a abrir esta página.',
  invalid_brief: 'Revisa los campos y vuelve a intentarlo.',
  provider_unavailable: 'El proveedor está temporalmente fuera de servicio. Puedes volver a esta orden más tarde.',
  temporarily_unavailable: 'No se pudo completar la consulta. Vuelve a abrir la orden para verificar el estado.',
  needs_review: 'Estamos revisando esta edición. Contacta a soporte con el número de orden si necesitas ayuda.',
  music_requested: 'Tu encargo está en preparación. Vuelve a esta orden para descargar la canción cuando esté lista.',
};

export function StudioEditionForm({ order, sku }: { order: string; sku: string }) {
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const endpoint = '/shop/edition/' + order + '/' + sku;
  const design = isDesignEdition(sku);
  const pendingVideo = sku === STUDIO_VIDEO && ['video_running', 'video_submitting', 'finalizing'].includes(state);

  useEffect(() => {
    const signal = new AbortController();
    fetch(endpoint, { signal: signal.signal }).then((response) => response.json())
      .then((result) => setState(result.state))
      .catch(() => { if (!signal.signal.aborted) setState('unavailable'); });
    return () => signal.abort();
  }, [endpoint]);

  useEffect(() => {
    if (!pendingVideo) return;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const response = await fetch(endpoint, { method: 'POST', signal: controller.signal });
        if (response.ok) {
          const result = await response.json();
          setState(result.state);
          setNotice('');
        } else {
          setNotice(labels.temporarily_unavailable);
        }
      } catch {
        if (!controller.signal.aborted) setNotice(labels.temporarily_unavailable);
      }
      if (!controller.signal.aborted) timeout = setTimeout(refresh, 7000);
    }
    timeout = setTimeout(refresh, 7000);
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [endpoint, pendingVideo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (!fields.date) delete fields.date;
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) });
      const result = await response.json();
      if (!response.ok) {
        setNotice(labels[result.state] ?? labels.unavailable);
      } else if (result.state === 'check_status') {
        const receipt = await fetch(endpoint);
        setState((await receipt.json()).state);
      } else {
        setState(result.state);
      }
    } catch { setNotice(labels.unavailable); }
    finally { setBusy(false); }
  }

  if (state === 'design_ready' || state === 'media_ready') {
    return <a href={endpoint + '?download=1'} className="ctaButton">Descargar mi edición</a>;
  }
  if (pendingVideo) return <p role="status">{notice || 'Tu video se está preparando. Puedes cerrar esta página y volver a la orden.'}</p>;
  if (state !== 'empty') return <p role="status">{state === 'loading' ? 'Consultando tu orden…' : labels[state] ?? labels.unavailable}</p>;

  return <form onSubmit={submit} className="adminForm">
    <fieldset disabled={busy}>
      {design ? <>
        <label>Nombre o título<input name="recipient" maxLength={42} required /></label>
        <label>Dedicatoria<textarea name="message" maxLength={180} rows={4} required /></label>
        <label>Fecha o lugar (opcional)<input name="date" maxLength={32} /></label>
        <label>Estilo<select name="style">
          <option value="calido">Cálido</option><option value="nocturno">Nocturno</option><option value="botanico">Botánico</option>
        </select></label>
      </> : <>
        <label>{sku === STUDIO_VIDEO ? 'Describe la escena, el movimiento y el estilo' : 'Describe la historia, el ambiente y el estilo'}
          <textarea name="prompt" minLength={15} maxLength={900} rows={6} required />
        </label>
        <p>Se usará esta descripción para crear tu pedido. Evita incluir información personal sensible.</p>
      </>}
      <p>Revisa tu texto antes de confirmar. Cada pedido se guarda como una edición.</p>
      <button className="ctaButton" type="submit">{busy ? 'Guardando…' : 'Confirmar mi edición'}</button>
    </fieldset>
    {notice && <p role="alert">{notice}</p>}
  </form>;
}
