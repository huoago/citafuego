'use client';

import { useState } from 'react';

export function ShareProfileButton({ label = 'Compartir' }: { label?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: document.title, url });
        return;
      }
    } catch {
      // user cancelled the native share sheet; fall through to copy
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard unavailable; nothing else to do
    }
  }

  return (
    <button type="button" className="favoriteButton" onClick={share}>
      <span aria-hidden="true">↗</span> {copied ? 'Enlace copiado' : label}
    </button>
  );
}
