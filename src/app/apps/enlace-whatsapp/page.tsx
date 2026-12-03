import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { WhatsAppLink } from '@/components/apps/whatsapp-link';

export const metadata: Metadata = publicMetadata({ title: 'Generador de enlaces WhatsApp gratis | CitaFuego Apps', description: 'Crea un enlace wa.me con tu número y un mensaje prellenado. Gratis, sin registro y en tu navegador.', path: '/apps/enlace-whatsapp' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">💬 CitaFuego Apps · Gratis.</p><h1>Generador de enlaces de WhatsApp</h1><p>Crea un enlace wa.me para que te escriban directamente con un mensaje prellenado.</p><WhatsAppLink/></main>;}
