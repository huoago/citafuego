import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { PosterGenerator } from '@/components/tools/poster-generator';

export const metadata: Metadata = publicMetadata({ title: 'Generador de pósters y carteles gratis | CitaFuego Tools', description: 'Crea pósters y carteles para compartir: título, subtítulo, pegatina y código QR. PNG en 9:16, 1:1 y 4:5. Gratis.', path: '/tools/poster' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🖼️ CitaFuego Tools · Gratis. Sin registro.</p><h1>Generador de pósters</h1><p>Crea un póster o cartel con tu mensaje, una pegatina y un código QR. Ideal para compartir en redes.</p><PosterGenerator/></main>;}
