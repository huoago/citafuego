import Link from 'next/link';
import type { Metadata } from 'next';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export const metadata: Metadata = publicMetadata({
  title: 'Perfiles personales en Callao | CitaFuego',
  description: 'Descubre perfiles personales públicos en Callao: La Punta, Bellavista, La Perla y más distritos. Crea tu página personal gratis.',
  path: '/callao',
});

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'CitaFuego', item: absoluteUrl('/') },
    { '@type': 'ListItem', position: 2, name: 'Perfiles personales en Perú', item: absoluteUrl('/peru') },
    { '@type': 'ListItem', position: 3, name: 'Callao', item: absoluteUrl('/callao') },
  ],
};

export default function CallaoDirectoryPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <p className="eyebrow">Callao · Provincia constitucional · 18+</p>
    <h1>Perfiles personales en Callao</h1>
    <p>Callao combina zonas residenciales, el puerto, La Punta y una vida gastronómica propia. Si buscas descubrir perfiles personales de la zona, CitaFuego te permite filtrar por distrito e intereses sin publicar tu dirección exacta.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link>
      <GoogleContinueLink />
      <Link className="ghostButton" href="/peru">Ver Perú</Link>
    </div>

    <h2>Zonas de Callao</h2>
    <ul>
      {[
        ['la-punta','La Punta','malecón, plazas y caminatas junto al mar.'],
        ['bellavista','Bellavista','cafés y espacios urbanos con fácil acceso desde Lima.'],
        ['la-perla','La Perla','zona residencial junto al litoral.'],
        ['carmen-de-la-legua','Carmen de la Legua Reynoso','alternativas locales para un café o una comida informal.'],
        ['callao-cercado','Callao Cercado','centro histórico, plazas y el puerto.'],
        ['ventanilla','Ventanilla','zona residencial al norte con salidas hacia Lima Norte.'],
        ['mi-peru','Mi Perú','zona residencial al norte de Ventanilla con comercio de cercanía.'],
      ].map(([slug,label,text])=><li key={slug}><Link href={`/callao/${slug}`}><strong>{label}:</strong></Link> {text}</li>)}
    </ul>
    <p>La disponibilidad de perfiles puede ser menor que en distritos centrales de Lima. CitaFuego no inventa usuarios para llenar la zona; si hay poca densidad, la compra de impulso se bloquea y se prioriza la invitación gratuita.</p>

    <h2>Seguridad</h2>
    <p>No se permite acoso, suplantación, estafa, contenido íntimo sin consentimiento ni oferta de servicios sexuales. Lee el <Link href="/safety">centro de seguridad</Link> y las <Link href="/community-guidelines">normas de la comunidad</Link>.</p>
    <p><Link href="/lima">Perfiles en Lima</Link> · <Link href="/invite">Invita y gana 3 días</Link> · <Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/contacto">Contacto</Link></p>
  </main>;
}
