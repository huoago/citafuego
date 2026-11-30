import Link from 'next/link';
import type { Metadata } from 'next';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export const metadata: Metadata = publicMetadata({
  title: 'Citas en Callao | Conoce gente real cerca de Lima | CitaFuego',
  description: 'Citas para adultos en Callao: conoce personas de La Punta, Bellavista, La Perla y otros distritos con controles de seguridad y privacidad.',
  path: '/callao',
});

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'CitaFuego', item: absoluteUrl('/') },
    { '@type': 'ListItem', position: 2, name: 'Citas en Perú', item: absoluteUrl('/peru') },
    { '@type': 'ListItem', position: 3, name: 'Callao', item: absoluteUrl('/callao') },
  ],
};

export default function CallaoDatingPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <p className="eyebrow">Callao · Provincia constitucional · 18+</p>
    <h1>Citas en Callao con contexto y seguridad</h1>
    <p>Callao combina zonas residenciales, el puerto, La Punta y una vida gastronómica propia. Si buscas conocer personas adultas de la zona, CitaFuego te permite filtrar por distrito aproximado e intereses sin publicar tu dirección exacta.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link>
      <GoogleContinueLink />
      <Link className="ghostButton" href="/peru">Ver Perú</Link>
    </div>

    <h2>Zonas de Callao para una primera cita</h2>
    <ul>
      <li><strong>La Punta:</strong> malecón, plazas y caminatas junto al mar; ideal para una conversación tranquila.</li>
      <li><strong>Bellavista:</strong> cafés y espacios urbanos con fácil acceso desde Lima.</li>
      <li><strong>La Perla:</strong> zona residencial junto al litoral, con opciones de café y caminata.</li>
      <li><strong>Carmen de la Legua Reynoso:</strong> alternativas locales para un café o una comida informal.</li>
    </ul>
    <p>La disponibilidad de personas activas puede ser menor que en distritos centrales de Lima. CitaFuego no inventa usuarios para llenar la zona; si hay poca densidad, la compra de impulso se bloquea y se prioriza la invitación gratuita.</p>

    <h2>Seguridad y consentimiento</h2>
    <p>Acuerda el lugar en público, llega por tu propio medio, avisa a alguien de confianza y respeta un “no” claro. No se permite acoso, suplantación, estafa, contenido íntimo sin consentimiento ni oferta de servicios sexuales. Lee el <Link href="/safety">centro de seguridad</Link> y las <Link href="/community-guidelines">normas de la comunidad</Link>.</p>
    <p><Link href="/lima">Citas en Lima</Link> · <Link href="/invite">Invita y gana 3 días</Link> · <Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/contacto">Contacto</Link></p>
  </main>;
}
