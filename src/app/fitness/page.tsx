import type { Metadata } from 'next';
import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
import { publicMetadata } from '@/lib/seo';
import { FitnessStudio } from './fitness-studio';
import styles from './fitness.module.css';

export const metadata: Metadata = publicMetadata({
  title: 'Fitness y running: conquista tu ruta | CitaFuego',
  description: 'Registra una carrera con GPS, cierra un circuito para conquistar territorio y sigue planes gratuitos de running, fuerza y movilidad.',
  path: '/fitness',
});

export default function FitnessPage() {
  return <main className={styles.shell}>
    <FitnessStudio />
    <div className={styles.ad}><GiftAdSlot slotKey="sitewide" /></div>
  </main>;
}
