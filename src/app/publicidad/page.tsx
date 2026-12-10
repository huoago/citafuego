import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { adSlots } from '@/lib/gifts/ad-slots';
import { InteriorIntro } from '@/components/public/interior-intro';
import { ContactFeedbackForm } from '@/components/contact-feedback-form';

export const dynamic='force-dynamic';
export const metadata: Metadata = publicMetadata({
  title: 'Publicidad en CitaFuego',
  description: 'Anuncia tu marca en CitaFuego: espacios publicitarios en la tienda, astrología, regalos y herramientas. Formatos de imagen, video y enlace.',
  path: '/publicidad',
});

const placements = [
  { slot: 'home', name: 'Inicio', audience: 'Tráfico general del sitio' },
  { slot: 'shop', name: 'Tienda de productos digitales', audience: 'Personas que buscan regalos, plantillas y guías descargables' },
  { slot: 'astro', name: 'Astrología y cultura', audience: 'Interés en horóscopo, tarot, numerología y cultura oriental' },
  { slot: 'gifts-hub', name: 'Centro de regalos', audience: 'Personas creando regalos y felicitaciones digitales' },
  { slot: 'gifts-navidad', name: 'Navidad', audience: 'Campaña navideña: calendario, amigo secreto, tarjetas' },
  { slot: 'sitewide', name: 'Todo el sitio', audience: 'Alcance global en todas las páginas' },
];

const formats = [
  { t: 'Imagen', d: 'jpg / png / webp' },
  { t: 'Video', d: 'mp4 / webm' },
  { t: 'Enlace + CTA', d: 'Título, texto y botón hacia tu URL' },
];

export default function PublicidadPage() {
  return <main className="legalPage publicShowcase">
    <InteriorIntro theme="studio" title="Publicidad en CitaFuego" description="Llega a personas que buscan regalos digitales, astrología y herramientas útiles, con espacios claramente señalados como publicidad."/>

    <section className="marketingCard">
      <h2>Cómo funciona</h2>
      <p>CitaFuego ofrece espacios publicitarios en páginas de alto interés. Cada espacio está marcado como «Publicidad» y separado del contenido editorial. Tú eliges el espacio, el formato y la duración.</p>
      <div className="marketingActions">
        <Link className="ctaButton" href="/anunciantes">Centro de anunciantes</Link>
        <Link className="ghostButton" href="/contacto">Hablar con el equipo</Link>
      </div>
    </section>

    <h2>Espacios disponibles</h2>
    <div className="adminTableWrap">
      <table className="adminTable">
        <thead><tr><th>Espacio</th><th>Audiencia</th></tr></thead>
        <tbody>
          {placements.map((p) => <tr key={p.slot}><td><strong>{p.name}</strong><br/><small>{p.slot}</small></td><td>{p.audience}</td></tr>)}
          {adSlots.filter(([key]) => !placements.some((p) => p.slot === key)).map(([key, name]) => <tr key={key}><td><strong>{name}</strong><br/><small>{key}</small></td><td>Página de herramienta específica</td></tr>)}
        </tbody>
      </table>
    </div>

    <h2>Formatos</h2>
    <ul>{formats.map((f) => <li key={f.t}><strong>{f.t}</strong>: {f.d}</li>)}</ul>

    <h2>Modelos de precio</h2>
    <ul>
      <li><strong>Patrocinio fijo mensual</strong>: un espacio exclusivo por un periodo.</li>
      <li><strong>CPM</strong> (coste por mil impresiones): para alcance de marca.</li>
      <li><strong>CPC</strong> (coste por clic): para campañas de respuesta directa.</li>
    </ul>
    <p>Los precios se acuerdan según el espacio, la duración y la audiencia. Escríbenos para una propuesta.</p>

    <section className="marketingCard">
      <h2>Solicita información</h2>
      <p>Cuéntanos tu marca y qué espacio te interesa. Te respondemos con disponibilidad y condiciones.</p>
      <ContactFeedbackForm/>
    </section>

    <p>La publicidad está claramente señalada y cumple la normativa aplicable. CitaFuego no publica anuncios de contenido ilegal, engañoso o que suplante identidad.</p>
  </main>;
}
