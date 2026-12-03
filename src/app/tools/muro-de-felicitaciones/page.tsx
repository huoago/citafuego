import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Muro de felicitaciones online | CitaFuego Tools', description: 'Crea un muro de felicitaciones para cumpleaños, despedidas, bodas o fiestas. Amigos y familiares dejan mensajes por un enlace. Gratis.', path: '/tools/muro-de-felicitaciones' });

const TYPES = [
  ['🎂','Cumpleaños','Mensajes para el cumpleañero','birthday_surprise_box'],
  ['👋','Despedida','Mensajes de despedida para un compañero','new_year_wish_wall'],
  ['🎓','Graduación','Felicitaciones para el graduado','new_year_wish_wall'],
  ['💍','Boda','Buenos deseos para los novios','new_year_wish_wall'],
  ['🎄','Fiesta / Navidad','Mensajes para una celebración','new_year_wish_wall'],
  ['🏢','Evento corporativo','Mensajes del equipo','new_year_wish_wall'],
] as const;

export default function Page(){return <main className="legalPage">
  <p className="eyebrow">💬 CitaFuego Tools · Gratis. Sin registro.</p>
  <h1>Muro de felicitaciones</h1>
  <p className="giftLead">Crea un muro, comparte el enlace y deja que todos dejen su mensaje. Los mensajes se abren en la fecha que elijas (o de inmediato).</p>
  <div className="giftsToolGrid">{TYPES.map(([e,n,d,tpl])=><Link key={n} className="giftsToolCard" href={`/gifts/crear?tpl=${tpl}`}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
  <h2>Qué incluye</h2>
  <ul><li>Mensajes anónimos o con nombre.</li><li>Pegatinas y (próximamente) imágenes.</li><li>Acceso privado por enlace seguro.</li><li>Fecha de apertura opcional.</li><li>Póster conmemorativo gratis.</li><li>Reportar contenido (gestión del creador).</li></ul>
  <p><Link href="/gifts">CitaFuego Gifts</Link> · <Link href="/tools/juegos-para-fiestas">Juegos para fiestas</Link></p>
</main>;}
