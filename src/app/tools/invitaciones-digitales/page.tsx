import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { InvitationGenerator } from '@/components/tools/invitation-generator';

export const metadata: Metadata = publicMetadata({ title: 'Invitaciones digitales gratis | CitaFuego Tools', description: 'Crea invitaciones digitales personalizadas (cumpleaños, boda, fiesta, empresa) y descárgalas en PNG. Gratis y sin registro.', path: '/tools/invitaciones-digitales' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">💌 CitaFuego Tools · Gratis. Sin registro.</p><h1>Invitaciones digitales</h1><p>Crea tu invitación para cumpleaños, boda, fiesta, empresa o graduación, y descárgala en PNG.</p><InvitationGenerator/></main>;}
