'use client';

import { useState } from 'react';

export function ResultEmailDraft({ subject, body, attachment = false }: { subject: string; body: string; attachment?: boolean }) {
  const [address, setAddress] = useState('');
  const valid = /^[^\s@<>?,:]+@[^\s@<>?,:]+\.[^\s@<>?,:]+$/.test(address.trim());
  const href = 'mailto:' + encodeURIComponent(address.trim()).replace('%40','@') + '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(body.slice(0, 1200) + (attachment ? '\n\nAdjunta el archivo que descargaste antes de enviar.' : ''));
  return <details className="giftPanel">
    <summary>Preparar correo con mi resultado</summary>
    <p>Se abre un borrador en tu aplicación de correo para que lo revises y lo envíes.{attachment ? ' Descarga tu archivo y adjúntalo al correo.' : ''}</p>
    <label>Correo del destinatario<input type="email" maxLength={254} value={address} onChange={event=>setAddress(event.target.value)} /></label>
    {valid && <a className="ghostButton" href={href}>Abrir borrador</a>}
  </details>;
}
