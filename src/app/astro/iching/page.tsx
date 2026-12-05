import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { IChingToss } from '@/components/astro/eastern-tools';
import { chineseTools } from '@/lib/astro/chinese-tool-directory';
import { SiteText } from '@/components/site-language';
import Link from 'next/link';

export const metadata: Metadata = publicMetadata({ title: 'I Ching online: tres monedas | CitaFuego Astro', description: 'Consulta del I Ching (易经) con el método de las tres monedas: calcula la 本卦 y la 变卦. Entretenimiento cultural, gratis.', path: '/astro/iching' });

export default function Page() {
  return <AstroToolPage title={{es:"I Ching: tirada de tres monedas",en:"I Ching",pt:"I Ching",zh:"易经六十四卦"}}
    description="Calcula el hexagrama principal y resultante y consulta los 64 hexagramas en orden del rey Wen.">
    <nav className="astroDirectoryNav" aria-label="Métodos de consulta">{[chineseTools.liuYao,chineseTools.meiHua].map(tool => <Link key={tool.path} href={tool.path}><SiteText copy={tool.title}/></Link>)}</nav>
    <IChingToss/>
  </AstroToolPage>;
}
