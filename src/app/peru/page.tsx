import Link from 'next/link';
import type { Metadata } from 'next';
import { LIMA_DISTRICTS } from '@/lib/seo-content';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export const metadata: Metadata = publicMetadata({
  title: 'Citas en Perú | Conoce gente real gratis | CitaFuego',
  description: 'Citas en Perú para adultos: conoce gente real en Lima y Callao, conversa con contexto y usa controles de seguridad. Regístrate gratis o continúa con Google.',
  path: '/peru',
});

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'CitaFuego', item: absoluteUrl('/') },
    { '@type': 'ListItem', position: 2, name: 'Citas en Perú', item: absoluteUrl('/peru') },
  ],
};

export default function PeruDatingPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <p className="eyebrow">Citas en Perú · Solo adultos 18+</p>
    <h1>Conoce personas reales cerca de ti en Perú</h1>
    <p>CitaFuego es una plataforma de citas y conexiones para adultos que empieza en Lima y Callao. Puedes crear tu perfil gratis, explorar personas con intención y preferencias compatibles, conversar después de un like mutuo y usar herramientas de bloqueo, reporte y privacidad.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link>
      <GoogleContinueLink />
      <Link className="ghostButton" href="/boost">Impulso de perfil · US$1.99</Link>
    </div>

    <h2>Dónde está disponible CitaFuego</h2>
    <p>La operación inicial se concentra en Lima Metropolitana y Callao. No publicamos una cifra de usuarios activos que no podamos verificar. Si una zona todavía tiene poca actividad, la aplicación lo muestra y no te empuja a comprar visibilidad.</p>
    <ul>
      <li><Link href="/lima">Citas en Lima</Link> · distritos y guías de encuentro.</li>
      <li><Link href="/callao">Citas en Callao</Link> · recomendaciones para la provincia constitucional.</li>
      <li><Link href="/lima/miraflores">Miraflores</Link>, <Link href="/lima/santiago-de-surco">Surco</Link>, <Link href="/lima/san-isidro">San Isidro</Link>, <Link href="/lima/barranco">Barranco</Link> y más distritos.</li>
    </ul>

    <h2>Cómo funciona</h2>
    <ol>
      <li>Creas una cuenta y confirmas que tienes 18 años o más.</li>
      <li>Completas tu perfil, tus preferencias y, si quieres, una foto y una verificación de confianza.</li>
      <li>Descubres personas adultas con preferencias recíprocas y una distancia aproximada, nunca tu ubicación exacta.</li>
      <li>Un like mutuo abre un chat. Puedes bloquear o reportar en cualquier momento.</li>
      <li>Si quieres más visibilidad, puedes comprar 7 días por US$1.99 o invitar a una persona y ganar 3 días gratis tras la revisión.</li>
    </ol>

    <h2>Seguridad antes de una cita</h2>
    <p>Prefiere lugares públicos, avisa a una persona de confianza, conserva tu independencia y no compartas tu dirección exacta ni datos financieros. Lee el <Link href="/safety">centro de seguridad</Link>, las <Link href="/community-guidelines">normas de la comunidad</Link> y la guía para <Link href="/guias/seguridad-en-citas-online">citas online seguras</Link>.</p>

    <h2>Preguntas frecuentes</h2>
    <h3>¿CitaFuego es gratis?</h3>
    <p>Sí. El registro, la exploración, los likes y el chat básico son gratuitos. El impulso de perfil de 7 días es opcional y cuesta US$1.99 una sola vez.</p>
    <h3>¿Necesito una foto para registrarme?</h3>
    <p>Puedes empezar sin foto. Una foto aprobada mejora la confianza y es necesaria para que un impulso de pago tenga efecto en recomendaciones; nunca se usa una foto de Google sin revisión.</p>
    <h3>¿CitaFuego garantiza citas?</h3>
    <p>No. Facilitamos el descubrimiento y la conversación; no garantizamos likes, matches, respuestas ni encuentros.</p>

    <h2>Distritos de Lima con página propia</h2>
    <div className="linkCloud">{LIMA_DISTRICTS.map((district) => <Link key={district.slug} href={`/lima/${district.slug}`}>{district.name}</Link>)}</div>
    <p><Link href="/invite">Invita y gana 3 días</Link> · <Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
