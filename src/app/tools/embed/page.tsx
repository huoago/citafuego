import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { EmbedPage } from '@/components/tools/embed-page';

export const metadata: Metadata = publicMetadata({ title: 'Incrusta herramientas gratis en tu web | CitaFuego Tools', description: 'Componentes embebibles gratis: QR, equipos, moneda, verdad o reto, pósters y astrología. Copia el iframe y pégalo en tu sitio.', path: '/tools/embed' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🔗 CitaFuego Tools · Gratis.</p><h1>Incrusta herramientas en tu web</h1><p>Copia el código iframe y añade estas herramientas gratuitas a tu sitio.</p><EmbedPage/></main>;}
