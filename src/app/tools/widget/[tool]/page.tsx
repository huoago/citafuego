import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import { GroupGenerator } from '@/components/tools/group-generator';
import { LunchPicker } from '@/components/tools/party-tools';
import { PosterGenerator } from '@/components/tools/poster-generator';
import { QrGenerator } from '@/components/tools/qr-generator';
import { RandomGenerators } from '@/components/tools/random-generators';
import { HoroscopeToday } from '@/components/astro/astro-tools';
import { LoveTarot } from '@/components/astro/tarot-tool';
import { widgets } from '@/lib/local-tools/widgets';
import styles from './widget.module.css';

export const metadata = { robots: { index: false, follow: false } };
export const dynamicParams = false;
export const generateStaticParams = () => widgets.map(({ slug }) => ({ tool: slug }));

const tools = {
  'generador-qr': QrGenerator,
  'generador-de-equipos': GroupGenerator,
  aleatorio: RandomGenerators,
  'que-comer-hoy': LunchPicker,
  poster: PosterGenerator,
  'horoscopo-hoy': HoroscopeToday,
  'tarot-del-amor': () => <LoveTarot embedded/>,
} satisfies Record<typeof widgets[number]['slug'], ComponentType>;

export default async function WidgetPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const widget = widgets.find(({ slug }) => slug === tool);
  if (!widget) notFound();
  const Tool = tools[widget.slug];
  return <main className={styles.widget} data-tool-widget lang="es">
    <h1>{widget.title}</h1>
    <Tool/>
    <p><a href={widget.original} target="_blank" rel="noopener noreferrer">Abrir en CitaFuego</a></p>
  </main>;
}
