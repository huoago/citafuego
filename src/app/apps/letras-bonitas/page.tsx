import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { ArtText } from '@/components/apps/social-text-tools';

export const metadata: Metadata = publicMetadata({ title: 'Letras bonitas y símbolos para copiar | CitaFuego Apps', description: 'Texto artístico con Unicode, símbolos especiales y letras bonitas para WhatsApp, Instagram y TikTok. Gratis.', path: '/apps/letras-bonitas' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">✨ CitaFuego Apps · Gratis.</p><h1>Letras bonitas y símbolos</h1><p>Convierte tu texto en letras artísticas y copia símbolos especiales para tus redes.</p><ArtText/></main>;}
