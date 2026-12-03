'use client';

import { useState } from 'react';
import { artworkPdf, canvasBlob, downloadArtwork, GIFT_THEMES } from '@/lib/gifts/artwork';
import { renderMemoryBook } from '@/lib/gifts/memory-book';
import type { GiftMessage } from '@/lib/gifts/client';

export function useKeepsake() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function download(messages: GiftMessage[], title: string, slug: string, format: 'png' | 'pdf') {
    if (!messages.length) {
      setNotice('Aún no hay mensajes desbloqueados para el recuerdo.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      await document.fonts.ready;
      const pages = renderMemoryBook({
        title,
        date: '',
        occasion: 'Recuerdo digital',
        theme: GIFT_THEMES[0],
        entries: messages.map((message) => ({
          label: '#' + message.position + ' · ' + (message.nickname ?? 'Anónimo'),
          body: (message.sticker ? message.sticker + '  ' : '') + message.body,
        })),
      });
      if (format === 'pdf') {
        downloadArtwork(await artworkPdf(pages), 'recuerdo-' + slug + '.pdf');
      } else {
        const strip = document.createElement('canvas');
        const scale = Math.min(1080 / pages[0].width, 7900 / (pages.length * pages[0].height));
        strip.width = Math.round(pages[0].width * scale);
        const pageHeight = Math.floor(pages[0].height * scale);
        strip.height = pageHeight * pages.length;
        const context = strip.getContext('2d');
        if (!context) throw Error('canvas unavailable');
        pages.forEach((page, index) => context.drawImage(page, 0, index * pageHeight, strip.width, pageHeight));
        downloadArtwork(await canvasBlob(strip), 'recuerdo-' + slug + '.png');
      }
      setNotice('Descarga preparada.');
    } catch {
      setNotice('No se pudo generar el recuerdo. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }
  return {
    busy, notice,
    downloadKeepsake: (messages: GiftMessage[], title: string, slug: string) => download(messages, title, slug, 'png'),
    downloadPdf: (messages: GiftMessage[], title: string, slug: string) => download(messages, title, slug, 'pdf'),
  };
}
