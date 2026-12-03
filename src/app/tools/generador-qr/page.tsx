import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { QrGenerator } from '@/components/tools/qr-generator';

export const metadata: Metadata = publicMetadata({ title: 'Generador de código QR gratis | CitaFuego Tools', description: 'Genera códigos QR estáticos gratis y sin registro: URL, texto, WhatsApp y Wi-Fi. Se generan en tu navegador y se descargan en PNG.', path: '/tools/generador-qr' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🔳 CitaFuego Tools · Gratis. Sin registro. Sin descargas.</p><h1>Generador de código QR</h1><p>Genera un QR para una URL, texto, enlace de WhatsApp o configuración Wi-Fi. Todo ocurre en tu navegador.</p><QrGenerator/></main>;}
