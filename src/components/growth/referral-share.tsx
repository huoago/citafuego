'use client';
import Image from 'next/image';
import { useState } from 'react';
import { trackEvent } from '@/lib/analytics/client';

export function ReferralShare({ url, qrDataUrl }: { url: string; qrDataUrl?: string | null }) {
  const [message, setMessage] = useState('');
  const text = 'Únete a CitaFuego, la plataforma de citas para adultos en Lima. Personas reales, citas reales.';
  async function copy() {
    trackEvent('referral_link_click', { channel: 'copy' });
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Enlace copiado.');
    } catch {
      setMessage('Copia el enlace manualmente.');
    }
  }
  async function share() {
    trackEvent('referral_link_click', { channel: 'native' });
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CitaFuego', text, url });
        return;
      } catch {
        return;
      }
    }
    await copy();
  }
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  return <div className="referralShareCard">
    <label><span>Tu enlace de invitación</span><input readOnly value={url} aria-label="Enlace de invitación" onFocus={(event) => event.currentTarget.select()} /></label>
    <div className="referralShareActions">
      <button type="button" className="ctaButton" onClick={() => void share()}>Compartir invitación</button>
      <button type="button" className="ghostButton" onClick={() => void copy()}>Copiar enlace</button>
    </div>
    <div className="referralChannels" aria-label="Compartir en redes">
      <a href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`} target="_blank" rel="noreferrer" onClick={() => trackEvent('referral_link_click', { channel: 'whatsapp' })}>WhatsApp</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noreferrer" onClick={() => trackEvent('referral_link_click', { channel: 'facebook' })}>Facebook</a>
      <a href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`} target="_blank" rel="noreferrer" onClick={() => trackEvent('referral_link_click', { channel: 'telegram' })}>Telegram</a>
    </div>
    {qrDataUrl ? <div className="referralQr"><Image src={qrDataUrl} alt="Código QR de tu enlace de invitación" width={168} height={168} unoptimized/><small>Escanea o guarda este QR. Solo contiene tu enlace de invitación.</small></div> : null}
    {message ? <p className="whatsappStatus success" role="status">{message}</p> : null}
  </div>;
}
