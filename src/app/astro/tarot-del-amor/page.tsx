import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { LoveTarot } from '@/components/astro/tarot-tool';

export const metadata: Metadata = publicMetadata({ title: 'Tarot del amor gratis: tirada de 3 cartas | CitaFuego Astro', description: 'Tirada de 3 cartas del amor con el mazo completo de 78 cartas. Entretenimiento y autorreflexión, gratis y sin registro.', path: '/astro/tarot-del-amor' });

export default function Page() {
  return <AstroToolPage title={{es:"Tarot del amor: tirada de 3 cartas",en:"Three-card love tarot",pt:"Tarô do amor: três cartas",zh:"爱情塔罗三张牌"}}
    description="Saca tres cartas sin repetición, revélalas una a una y explora el contexto, el presente y un próximo paso.">
    <LoveTarot/>
  </AstroToolPage>;
}
