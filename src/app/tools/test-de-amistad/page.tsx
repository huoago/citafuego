import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { FriendshipQuiz } from '@/components/tools/friendship-quiz';

export const metadata: Metadata = publicMetadata({ title: 'Test de amistad: ¿cuánto se conocen? | CitaFuego Tools', description: 'Responde preguntas sobre tu amigo y descubre cuánto se conocen. Juego de entretenimiento gratis y sin registro.', path: '/tools/test-de-amistad' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🤝 CitaFuego Tools · Gratis. Sin registro.</p><h1>Test de amistad</h1><p>Responde qué elegiría tu amigo y descubre cuánto se conocen. Solo por diversión.</p><FriendshipQuiz/></main>;}
