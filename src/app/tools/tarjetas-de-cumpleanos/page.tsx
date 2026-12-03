import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { BirthdayCard } from '@/components/tools/birthday-card';

export const metadata: Metadata = publicMetadata({ title: 'Tarjetas de cumpleaños gratis | CitaFuego Tools', description: 'Crea y descarga tarjetas de cumpleaños personalizadas: 6 plantillas, mensaje, foto y QR. Gratis y en tu navegador.', path: '/tools/tarjetas-de-cumpleanos' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🎂 CitaFuego Tools · Gratis. Sin registro.</p><h1>Tarjetas de cumpleaños</h1><p>Crea tu tarjeta de cumpleaños personalizada y descárgala en PNG.</p><BirthdayCard/></main>;}
