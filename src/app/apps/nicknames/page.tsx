import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { NicknameGenerator } from '@/components/apps/social-text-tools';

export const metadata: Metadata = publicMetadata({ title: 'Generador de nicknames y nombres | CitaFuego Apps', description: 'Genera nicknames, nombres de bebé y nombres de mascota al azar. Gratis, sin registro.', path: '/apps/nicknames' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">😎 CitaFuego Apps · Gratis.</p><h1>Generador de nicknames y nombres</h1><p>Nicknames para juegos y redes, nombres de bebé con significado y nombres de mascota.</p><NicknameGenerator/></main>;}
