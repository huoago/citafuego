'use client';
import { useState } from 'react';
import { widgets } from '@/lib/local-tools/widgets';

export function EmbedPage() {
  const [copied, setCopied] = useState('');
  const [error, setError] = useState('');
  return <div className="giftPanel">
    <p>Elige una herramienta e incrústala en tu sitio. Los visitantes pueden usarla sin iniciar sesión.</p>
    {widgets.map(({ title, slug }) => {
      const url = 'https://citafuego.com/tools/widget/' + slug;
      const code = `<iframe src="${url}" width="100%" height="680" style="border:0" loading="lazy" title="${title}" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe>`;
      return <section className="giftPanel" key={slug}>
        <h2>{title}</h2>
        <textarea readOnly rows={3} value={code} aria-label={'Código para ' + title}
          onFocus={event => event.currentTarget.select()}/>
        <div className="marketingActions">
          <button type="button" className="ghostButton" onClick={async () => {
            setError('');
            setCopied('');
            try { await navigator.clipboard.writeText(code); setCopied(slug); }
            catch { setError(slug); }
          }}>Copiar código</button>
          <a href={'/tools/widget/' + slug} target="_blank" rel="noopener noreferrer">Ver herramienta</a>
        </div>
        {copied === slug && <p role="status">Código copiado.</p>}
        {error === slug && <p role="status">Selecciona el código y cópialo manualmente.</p>}
      </section>;
    })}
  </div>;
}
