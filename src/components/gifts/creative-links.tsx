import Link from 'next/link';

export function CreativeLinks() {
  return <section aria-label="Estudio creativo">
    <h2>Estudio creativo</h2>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/gifts/canvas"><strong>Estudio Canvas</strong><small>Diseña tarjetas y pósteres en tu navegador. Gratis.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/album"><strong>Álbum de recuerdos</strong><small>Ordena fotos y mensajes y descarga un PDF o imágenes.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/ai-music"><strong>Música con IA</strong><small>Suno · Servicio aún no disponible.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/ai-video"><strong>Video con IA</strong><small>Seedance · Servicio aún no disponible.</small></Link>
    </div>
  </section>;
}
