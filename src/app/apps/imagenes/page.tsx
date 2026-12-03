import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { ImageTools } from '@/components/apps/image-tools';

export const metadata: Metadata = publicMetadata({ title: 'Comprimir y convertir imágenes gratis | CitaFuego Apps', description: 'Comprime, redimensiona, convierte (JPG/PNG/WebP) y pasa imágenes a PDF. Todo en tu navegador, sin subir tus fotos.', path: '/apps/imagenes' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🖼️ CitaFuego Apps · Gratis. Sin registro.</p><h1>Comprimir y convertir imágenes</h1><p>Comprime, redimensiona, convierte formatos y genera PDF. Tus fotos se procesan localmente y no se suben a ningún servidor.</p><ImageTools/></main>;}
