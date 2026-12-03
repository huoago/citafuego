'use client';

import { useState } from 'react';
import { GIFT_GROWTH, giftGrowthLink, type GiftShareChannel, type GrowthTool } from '@/lib/gifts/growth';

const labels = { whatsapp: 'WhatsApp', facebook: 'Facebook', telegram: 'Telegram', email: 'Correo', native: 'Compartir enlace' };

export function GrowthActions({ tool }: { tool: GrowthTool }) {
  const { title, channels, path } = GIFT_GROWTH[tool];
  const [notice, setNotice] = useState('');
  function channelHref(channel: GiftShareChannel) {
    const url = encodeURIComponent(giftGrowthLink(tool, channel));
    const text = encodeURIComponent(title + ' · CitaFuego Gifts');
    if (channel === 'whatsapp') return 'https://wa.me/?text=' + text + '%20' + url;
    if (channel === 'facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + url;
    if (channel === 'telegram') return 'https://t.me/share/url?url=' + url + '&text=' + text;
    if (channel === 'email') return 'mailto:?subject=' + text + '&body=' + url;
    return 'https://citafuego.com' + path;
  }
  async function share() {
    const url = giftGrowthLink(tool, 'native');
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice('Enlace copiado.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setNotice('Copia el enlace desde la barra de direcciones.');
    }
  }
  return <>
    <div className="giftShareBar">
      {channels.map((channel) => channel === 'native'
        ? <button className="giftShareBtn" key={channel} onClick={share}>{labels[channel]}</button>
        : <a className="giftShareBtn" key={channel} href={channelHref(channel)}
            target={channel === 'email' ? undefined : '_blank'} rel="noreferrer">{labels[channel]}</a>)}
    </div>
    {notice && <p role="status">{notice}</p>}
  </>;
}
