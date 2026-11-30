import Link from 'next/link';
import type { Metadata } from 'next';
import { LIMA_DISTRICTS } from '@/lib/seo-content';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export const metadata: Metadata = publicMetadata({
  title: 'Perfiles personales en Perú | CitaFuego',
  description: 'Descubre perfiles personales públicos en Perú: fotos, intereses y estilos de vida por ciudad y distrito. Crea tu página personal gratis.',
  path: '/peru',
});

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'CitaFuego', item: absoluteUrl('/') },
    { '@type': 'ListItem', position: 2, name: 'Perfiles personales en Perú', item: absoluteUrl('/peru') },
  ],
};

export default function PeruDirectoryPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <p className="eyebrow">Perfiles personales en Perú · Solo adultos 18+</p>
    <h1>Descubre perfiles personales en Perú</h1>
    <p>CitaFuego es una plataforma de perfiles personales para mayores de 18 años: fotos revisadas, intereses y estilos de vida por ciudad y distrito. Crea tu página personal, decide qué se muestra y quién puede verla, y promuévela de forma opcional.</p>
    <div className="marketingActions">
      <Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link>
      <GoogleContinueLink />
      <Link className="ghostButton" href="/boost">Impulso de perfil · US$1.99</Link>
    </div>

    <h2>Dónde está disponible CitaFuego</h2>
    <p>La operación inicial se concentra en Lima Metropolitana y Callao. No publicamos una cifra de usuarios activos que no podamos verificar. Si una zona todavía tiene poca actividad, la aplicación lo muestra y no te empuja a comprar visibilidad.</p>
    <ul>
      <li><Link href="/lima">Perfiles en Lima</Link> · distritos y guías.</li>
      <li><Link href="/callao">Perfiles en Callao</Link> · la provincia constitucional.</li>
      <li><Link href="/ciudades">Todas las ciudades</Link> · Arequipa, Cusco, Trujillo y más.</li>
      <li><Link href="/lima/miraflores">Miraflores</Link>, <Link href="/lima/santiago-de-surco">Surco</Link>, <Link href="/lima/san-isidro">San Isidro</Link>, <Link href="/lima/barranco">Barranco</Link> y más distritos.</li>
    </ul>

    <h2>Cómo funciona</h2>
    <ol>
      <li>Creas una cuenta y confirmas que tienes 18 años o más.</li>
      <li>Completas tu página personal: bio, intereses, ciudad, distrito y, si quieres, fotos y video de vida.</li>
      <li>Tu página entra al directorio público solo después de pasar la revisión de contenido.</li>
      <li>Tú controlas la visibilidad, qué datos se muestran y si los buscadores pueden indexarla.</li>
      <li>Puedes guardar perfiles, seguir a otras personas y promocionar tu página 7 días por US$1.99 o invitar a alguien y ganar 3 días tras la revisión.</li>
    </ol>

    <h2>Seguridad</h2>
    <p>No compartas tu dirección exacta ni datos financieros. Lee el <Link href="/safety">centro de seguridad</Link>, las <Link href="/community-guidelines">normas de la comunidad</Link> y la guía de <Link href="/guias/seguridad-en-citas-online">privacidad y seguridad</Link>.</p>

    <h2>Preguntas frecuentes</h2>
    <h3>¿CitaFuego es gratis?</h3>
    <p>Sí. Registro, página personal, fotos, guardar y seguir son gratuitos. La promoción de 7 días es opcional y cuesta US$1.99 una sola vez.</p>
    <h3>¿Necesito una foto para publicar?</h3>
    <p>Puedes empezar sin foto, pero una foto aprobada es necesaria para que tu página aparezca en el directorio y para que una promoción tenga efecto.</p>
    <h3>¿CitaFuego garantiza visitas o seguidores?</h3>
    <p>No. Mostramos tu página y medimos la exposición real; no garantizamos visitas, guardados ni seguidores.</p>

    <h2>Distritos de Lima con página propia</h2>
    <div className="linkCloud">{LIMA_DISTRICTS.map((district) => <Link key={district.slug} href={`/lima/${district.slug}`}>{district.name}</Link>)}</div>
    <p><Link href="/invite">Invita y gana 3 días</Link> · <Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
