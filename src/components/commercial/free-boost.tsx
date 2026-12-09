'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function FreeBoost() {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'pending' | 'done'>('idle');
  const [message, setMessage] = useState('');

  async function claim() {
    setState('pending');
    setMessage('');
    try {
      const response = await fetch('/api/boost', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.reason === 'already_claimed' ? 'Ya solicitaste tu impulso gratuito para este período.'
          : data.reason === 'low_candidate_density' ? 'Todavía hay pocas personas compatibles activas en tu zona.'
          : 'Revisa tu sesión y la disponibilidad del impulso para tu perfil.');
        setState('idle');
        return;
      }
      setState('done');
      setMessage('Impulso gratuito solicitado. Consulta su estado y la cola en tu centro de impulso.');
      router.refresh();
    } catch {
      setState('idle');
      setMessage('No pudimos consultar tu impulso. Inténtalo de nuevo.');
    }
  }

  return <div>
    <button type="button" className="ctaButton" disabled={state !== 'idle'} onClick={claim}>
      {state === 'pending' ? 'Solicitando…' : state === 'done' ? 'Solicitud recibida' : 'Solicitar impulso gratis'}
    </button>
    {message && <p role="status">{message}</p>}
  </div>;
}
