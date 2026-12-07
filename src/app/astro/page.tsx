import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
import Link from 'next/link';
import { InterfaceTile } from '@/components/interface/tile';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { publicMetadata } from '@/lib/seo';
import { InteriorIntro } from '@/components/public/interior-intro';
import { astroBack } from '@/lib/astro/report-catalog';
import { SiteText } from '@/components/site-language';
import { chineseSourcesTitle, chineseToolCategory, chineseTools } from '@/lib/astro/chinese-tool-directory';

export const metadata = publicMetadata({
  title: 'Astrología y cultura oriental: carta BaZi, Zi Wei y carta natal | CitaFuego Astro',
  description: 'Calcula tu BaZi, carta natal y Zi Wei Dou Shu. Consulta el calendario lunar, el tarot y el I Ching. Explora una vista previa gratuita y descarga el informe cultural completo tras la compra.',
  path: '/astro',
});

type Tool = [icon: InterfaceIconName, name: string, description: string, href: string];
const groups: { id: string; title: string; tools: Tool[] }[] = [
  { id: 'cielo', title: 'Astronomía observacional', tools: [
    ['moon', 'Calendario astronómico', 'Fases lunares, estaciones y eclipses por año', '/astro/cielo'],
    ['book', 'Métodos y fuentes', 'Referencias, convenciones y proyectos de código abierto', '/astro/metodos'],
  ] },
  { id: 'informes', title: 'Cartas e informes personalizados', tools: [
    ['pillars', 'Carta BaZi', 'Cuatro pilares, maestro del día y cinco elementos · PDF', '/astro/bazi'],
    ['orbit', 'Carta natal occidental', 'Planetas, rueda, ascendente, aspectos y casas · PDF', '/astro/carta-natal'],
    ['constellation', 'Zi Wei Dou Shu', 'Doce palacios y estrellas principales · PDF', '/astro/zi-wei'],
    ['people', 'Sinastría', 'Aspectos y orbes entre dos cartas natales', '/astro/sinastria'],
  ] },
  { id: 'tradicion', title: 'Calendario y tradiciones de Asia oriental', tools: [
    ['calendar', 'Calendario lunar chino', 'Conversión de fechas y 24 términos solares', '/astro/calendario-lunar'],
    ['hexagram', 'I Ching (易经)', 'Muestra del índice y tirada de tres monedas', '/astro/iching'],
    ['elements', 'Cinco elementos (五行)', 'Ciclos y asociaciones culturales', '/astro/cinco-elementos'],
    ['compass', 'Feng Shui y brújula Bagua', 'Encuentra el sector según el rumbo medido', '/astro/feng-shui'],
    ['paw', 'Horóscopo chino', 'Encuentra tu animal del zodíaco', '/astro/horoscopo-chino'],
  ] },
  { id: 'lecturas', title: 'Tarot, horóscopos y numerología', tools: [
    ['cards', 'Tarot del amor', 'Tirada de tres cartas', '/astro/tarot-del-amor'],
    ['people', 'Compatibilidad de signos', 'Zodíaco occidental y chino', '/astro/compatibilidad-de-signos'],
    ['sun', 'Horóscopo de hoy', 'Lectura diaria por signo', '/astro/horoscopo-hoy'],
    ['star', 'Horóscopo 2027', 'Lectura anual por signo', '/astro/horoscopo-2027'],
    ['numbers', 'Numerología', 'Número de vida y del nombre', '/astro/numerologia'],
    ['write', 'Cuaderno de autoexploración', 'Cuatro semanas de ejercicios con fechas', '/astro/autoexploracion'],
  ] },
];

export default function AstroHome() {
  return <main className="legalPage astroPage publicShowcase">
    <InteriorIntro title={astroBack} description={{es:'Calendario astronómico y herramientas culturales. Consulta avances gratis y compra informes PDF completos.',en:'Astronomy and cultural tools. Preview reports for free and purchase complete PDFs.',pt:'Calendário astronômico e ferramentas culturais. Veja a prévia gratuita e compre relatórios PDF completos.',zh:'天象与传统文化工具免费体验。个性化报告可先看部分内容，付款后下载完整 PDF。'}}/>
    <GiftAdSlot slotKey="astro" showVacancy={false}/>
    <nav className="astroDirectoryNav" aria-label="Categorías de astrología">
      <Link href="#cielo"><InterfaceIcon name="moon"/> Astronomía</Link><Link href="#informes"><InterfaceIcon name="file"/> Cartas e informes</Link><Link href="#tradicion"><InterfaceIcon name="elements"/> Tradiciones</Link><Link href="#tradicion-china"><InterfaceIcon name="hexagram"/> <SiteText copy={chineseToolCategory}/></Link><Link href="#lecturas"><InterfaceIcon name="cards"/> Tarot y horóscopos</Link><Link href="/shop#astro"><InterfaceIcon name="bag"/> Informes PDF de la tienda</Link>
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
