import Link from 'next/link';
import { InterfaceTile } from '@/components/interface/tile';
import type { InterfaceIconName } from '@/components/interface/icon';
import { publicMetadata } from '@/lib/seo';
import { InteriorIntro } from '@/components/public/interior-intro';
import { astroBack } from '@/lib/astro/report-catalog';
import { SiteText } from '@/components/site-language';
import { chineseSourcesTitle, chineseToolCategory, chineseTools } from '@/lib/astro/chinese-tool-directory';

export const metadata = publicMetadata({
  title: 'Astrología y cultura oriental: carta BaZi, Zi Wei y carta natal | CitaFuego Astro',
  description: 'Calcula tu BaZi, carta natal y Zi Wei Dou Shu. Consulta el calendario lunar, el tarot y el I Ching. Genera y descarga informes culturales.',
  path: '/astro',
});

type Tool = [icon: InterfaceIconName, name: string, description: string, href: string];
const groups: { id: string; title: string; tools: Tool[] }[] = [
  { id: 'cielo', title: 'Astronomía observacional', tools: [
    ['calendar', 'Calendario astronómico', 'Fases lunares, estaciones y eclipses por año', '/astro/cielo'],
    ['book', 'Métodos y fuentes', 'Referencias, convenciones y proyectos de código abierto', '/astro/metodos'],
  ] },
  { id: 'informes', title: 'Cartas e informes personalizados', tools: [
    ['calendar', 'Carta BaZi', 'Cuatro pilares, maestro del día y cinco elementos · PDF', '/astro/bazi'],
    ['star', 'Carta natal occidental', 'Planetas, rueda, ascendente, aspectos y casas · PDF', '/astro/carta-natal'],
    ['wheel', 'Zi Wei Dou Shu', 'Doce palacios y estrellas principales · PDF', '/astro/zi-wei'],
    ['people', 'Sinastría', 'Aspectos y orbes entre dos cartas natales', '/astro/sinastria'],
  ] },
  { id: 'tradicion', title: 'Calendario y tradiciones de Asia oriental', tools: [
    ['calendar', 'Calendario lunar chino', 'Conversión de fechas y 24 términos solares', '/astro/calendario-lunar'],
    ['book', 'I Ching (易经)', 'Explora 64 hexagramas', '/astro/iching'],
    ['wheel', 'Cinco elementos (五行)', 'Ciclos y asociaciones culturales', '/astro/cinco-elementos'],
    ['wheel', 'Feng Shui y brújula Bagua', 'Encuentra el sector según el rumbo medido', '/astro/feng-shui'],
    ['star', 'Horóscopo chino', 'Encuentra tu animal del zodíaco', '/astro/horoscopo-chino'],
  ] },
  { id: 'lecturas', title: 'Tarot, horóscopos y numerología', tools: [
    ['heart', 'Tarot del amor', 'Tirada de tres cartas', '/astro/tarot-del-amor'],
    ['people', 'Compatibilidad de signos', 'Zodíaco occidental y chino', '/astro/compatibilidad-de-signos'],
    ['star', 'Horóscopo de hoy', 'Lectura diaria por signo', '/astro/horoscopo-hoy'],
    ['calendar', 'Horóscopo 2027', 'Lectura anual por signo', '/astro/horoscopo-2027'],
    ['shuffle', 'Numerología', 'Número de vida y del nombre', '/astro/numerologia'],
    ['write', 'Cuaderno de autoexploración', 'Cuatro semanas de ejercicios con fechas', '/astro/autoexploracion'],
  ] },
];

export default function AstroHome() {
  return <main className="legalPage astroPage publicShowcase">
    <InteriorIntro title={astroBack} description={{es:'Calendario astronómico, cartas de nacimiento y tradiciones culturales. Herramientas gratuitas sin registro.',en:'Astronomical calendar, birth charts, and cultural traditions. Free tools with no account required.',pt:'Calendário astronômico, mapas natais e tradições culturais. Ferramentas grátis sem cadastro.',zh:'查询天象、排出生星盘，或体验八字、易经与生肖等传统文化工具。免费使用，无需注册。'}}/>
    <nav className="astroDirectoryNav" aria-label="Categorías de astrología">
      <Link href="#cielo">Astronomía</Link><Link href="#informes">Cartas e informes</Link><Link href="#tradicion">Tradiciones</Link><Link href="#tradicion-china"><SiteText copy={chineseToolCategory}/></Link><Link href="#lecturas">Tarot y horóscopos</Link><Link href="/shop#astro">Informes PDF de la tienda</Link>
    </nav>
    {groups.map(group => <section className="interfaceCategory" id={group.id} key={group.id} aria-labelledby={`${group.id}-title`}>
      <h2 id={`${group.id}-title`}>{group.title}</h2>
      <div className="interfaceTiles">{group.tools.map(([icon, name, description, href]) =>
        <InterfaceTile key={href} href={href} icon={icon} name={name} description={description} />)}
      </div>
      {group.id === 'tradicion' && <section className="interfaceCategory oracleSource" id="tradicion-china" aria-labelledby="tradicion-china-title">
        <h2 id="tradicion-china-title"><SiteText copy={chineseToolCategory}/></h2>
        <div className="interfaceTiles">{Object.values(chineseTools).map(tool => <InterfaceTile key={tool.path} href={tool.path} icon={tool.icon}
          name={<SiteText copy={tool.title}/>} description={<SiteText copy={tool.description}/>}/>)}</div>
        <p className="astroNote"><Link href="/astro/tradicion-fuentes"><SiteText copy={chineseSourcesTitle}/></Link></p>
      </section>}
    </section>)}
    <p className="astroNote">Las interpretaciones se ofrecen como tradición cultural, entretenimiento y reflexión personal. <Link href="/astro-calculation-licenses.txt">Fuentes de cálculo y licencias</Link>.</p>
  </main>;
}
