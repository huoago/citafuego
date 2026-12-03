import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Herramientas gratuitas para clases, reuniones y fiestas',
  description: 'Ideas y herramientas para repartir turnos, organizar un intercambio en la oficina o preparar una sorpresa de cumpleaños en familia.',
  path: '/gifts/ideas-para-grupos',
});

export default function GiftGroupIdeas() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Herramientas gratuitas para clases, reuniones y fiestas</h1>
    <section id="clases">
      <h2>Repartir turnos en clases y eventos</h2>
      <p>Prepara una lista de nombres o iniciales. Elige los turnos con el sorteador sin repetición o proyecta la ruleta para que el grupo vea el resultado. Los nombres se procesan en el navegador.</p>
      <p><Link href="/gifts/sorteador-de-nombres">Sortear turnos</Link> · <Link href="/gifts/ruleta-de-nombres">Abrir la ruleta</Link></p>
    </section>
    <section id="intercambios">
      <h2>Organizar un Amigo Secreto en la oficina o en familia</h2>
      <p>Acordad una fecha y un presupuesto. Comparte por WhatsApp el enlace o código QR de la invitación. Cada participante conserva su propio código para consultar el resultado después del sorteo.</p>
      <p><Link href="/gifts/amigo-secreto">Crear intercambio</Link></p>
    </section>
    <section id="celebraciones">
      <h2>Preparar una cuenta regresiva o sorpresa de cumpleaños</h2>
      <p>Elige cuándo se abren los mensajes. Invita a familiares y amistades con el enlace de tu regalo. Para Instagram o TikTok puedes descargar el póster vertical del proyecto.</p>
      <p><Link href="/gifts/crear">Crear un calendario</Link> · <Link href="/gifts/cumpleanos">Preparar una caja</Link> · <Link href="/gifts/tarjetas-navidenas">Crear una tarjeta</Link></p>
    </section>
  </main>;
}
