import type { Metadata } from 'next';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Ayuda y soporte CitaFuego',
  description: 'Ayuda de CitaFuego: cómo crear tu perfil personal, publicar fotos, gestionar privacidad, promociones e invitaciones.',
  path: '/ayuda',
});

const guides = [
  { href: '/guias/como-crear-un-buen-perfil-de-citas', title: 'Cómo crear un perfil personal efectivo', text: 'Fotos, presentación e intereses que muestran quién eres.' },
  { href: '/guias/seguridad-en-citas-online', title: 'Seguridad y privacidad', text: 'Cómo proteger tus datos y reconocer perfiles falsos.' },
  { href: '/boost', title: 'Promocionar tu perfil', text: 'Cómo funciona el impulso de 7 días por US$1.99.' },
  { href: '/invite', title: 'Invitar y ganar', text: 'Invita a un amigo y obtén 3 días de visibilidad gratis.' },
];

export default function AyudaPage() {
  return <main className="legalPage">
    <p className="eyebrow">Ayuda · CitaFuego</p>
    <h1>Ayuda y soporte</h1>
    <p>CitaFuego es una plataforma de perfiles personales para mayores de 18 años. Aquí encuentras las guías oficiales para crear tu página, publicar fotos y gestionar tu privacidad.</p>
    <ul>
      {guides.map((guide) => <li key={guide.href}><Link href={guide.href}><strong>{guide.title}</strong><br/><span>{guide.text}</span></Link></li>)}
    </ul>
    <h2>Contacto</h2>
    <p>Escribe a soporte a través de la <Link href="/contacto">página de contacto</Link> o consulta el <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link>.</p>
  </main>;
}
