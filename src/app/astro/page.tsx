import Link from 'next/link';
import { SceneView } from '@/components/immersive/scene-view';
import immersive from '@/components/immersive/immersive.module.css';
import '../immersive-fonts.css';
import { InterfaceTile } from '@/components/interface/tile';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { publicMetadata } from '@/lib/seo';
import { InteriorIntro } from '@/components/public/interior-intro';
import { astroBack } from '@/lib/astro/report-catalog';
import { SiteText } from '@/components/site-language';
import { chineseSourcesTitle, chineseToolCategory, chineseTools } from '@/lib/astro/chinese-tool-directory';

export const metadata = publicMetadata({
  title: 'Astrología y cultura oriental: carta BaZi, Zi Wei y carta natal | CitaFuego Astro',
  description: 'Calcula tu BaZi, carta natal y Zi Wei Dou Shu. Consulta el calendario lunar, el tarot y el I Ching. Genera y descarga informes culturales gratuitos.',
  path: '/astro',
});

const groupCopy = {
  lecturas: { es: 'Tarot, horóscopos y numerología', en: 'Tarot, horoscopes and numerology', pt: 'Tarô, horóscopos e numerologia', zh: '塔罗、星座运势与数字命理' },
  informes: { es: 'Cartas e informes personalizados', en: 'Personalized charts and reports', pt: 'Mapas e relatórios personalizados', zh: '个性星盘与报告' },
  tradicion: { es: 'Calendario y tradiciones de Asia oriental', en: 'East Asian calendars and traditions', pt: 'Calendário e tradições do Leste Asiático', zh: '历法与东亚传统' },
  cielo: { es: 'Astronomía observacional', en: 'Observational astronomy', pt: 'Astronomia observacional', zh: '天象观测' },
};
const reportShop = { es: 'Informes PDF de la tienda', en: 'PDF reports in the shop', pt: 'Relatórios PDF da loja', zh: '商城 PDF 报告' };

type Tool = [icon: InterfaceIconName, name: string, description: string, href: string];
const groups: { id: keyof typeof groupCopy; tools: Tool[] }[] = [
  { id: 'lecturas', tools: [
    ['cards', 'Tarot del amor', 'Tirada de tres cartas', '/astro/tarot-del-amor'],
    ['people', 'Compatibilidad de signos', 'Zodíaco occidental y chino', '/astro/compatibilidad-de-signos'],
    ['sun', 'Horóscopo de hoy', 'Lectura diaria por signo', '/astro/horoscopo-hoy'],
    ['star', 'Horóscopo 2027', 'Lectura anual por signo', '/astro/horoscopo-2027'],
    ['numbers', 'Numerología', 'Número de vida y del nombre', '/astro/numerologia'],
    ['write', 'Cuaderno de autoexploración', 'Cuatro semanas de ejercicios con fechas', '/astro/autoexploracion'],
  ] },
  { id: 'informes', tools: [
    ['pillars', 'Carta BaZi', 'Cuatro pilares, maestro del día y cinco elementos · PDF', '/astro/bazi'],
    ['orbit', 'Carta natal occidental', 'Planetas, rueda, ascendente, aspectos y casas · PDF', '/astro/carta-natal'],
    ['constellation', 'Zi Wei Dou Shu', 'Doce palacios y estrellas principales · PDF', '/astro/zi-wei'],
    ['people', 'Sinastría', 'Aspectos y orbes entre dos cartas natales', '/astro/sinastria'],
  ] },
  { id: 'tradicion', tools: [
    ['calendar', 'Calendario lunar chino', 'Conversión de fechas y 24 términos solares', '/astro/calendario-lunar'],
    ['hexagram', 'I Ching (易经)', 'Muestra del índice y tirada de tres monedas', '/astro/iching'],
    ['elements', 'Cinco elementos (五行)', 'Ciclos y asociaciones culturales', '/astro/cinco-elementos'],
    ['compass', 'Feng Shui y brújula Bagua', 'Encuentra el sector según el rumbo medido', '/astro/feng-shui'],
    ['paw', 'Horóscopo chino', 'Encuentra tu animal del zodíaco', '/astro/horoscopo-chino'],
  ] },
  { id: 'cielo', tools: [
    ['moon', 'Calendario astronómico', 'Fases lunares, estaciones y eclipses por año', '/astro/cielo'],
    ['book', 'Métodos y fuentes', 'Referencias, convenciones y proyectos de código abierto', '/astro/metodos'],
  ] },
];

export default function AstroHome() {
  return <main className="legalPage astroPage publicShowcase editorialDirectory">
    <InteriorIntro title={astroBack} description={{es:'Calendario astronómico y herramientas culturales. Consulta avances gratis y compra informes PDF completos.',en:'Astronomy and cultural tools. Preview reports for free and purchase complete PDFs.',pt:'Calendário astronômico e ferramentas culturais. Veja a prévia gratuita e compre relatórios PDF completos.',zh:'天象与传统文化工具免费体验。个性化报告可先看部分内容，付款后下载完整 PDF。'}}/>

    <div className={immersive.universe}>
      <section className={immersive.module} data-tone="astral" aria-labelledby="astro-wheel-title">
        <div className={immersive.moduleCopy}><h2 id="astro-wheel-title">Rueda zodiacal</h2><p>Arrastra la rueda o elige un signo para consultar sus fechas y su tradición.</p></div>
        <div className={immersive.moduleVisual}><SceneView kind="zodiac"/></div>
      </section>
    </div>
    <nav className="editorialCategoryNav" aria-label="Categorías de astrología">
      <Link href="#lecturas"><InterfaceIcon name="cards"/><SiteText copy={groupCopy.lecturas}/></Link>
      <Link href="#informes"><InterfaceIcon name="file"/><SiteText copy={groupCopy.informes}/></Link>
      <Link href="#tradicion"><InterfaceIcon name="elements"/><SiteText copy={groupCopy.tradicion}/></Link>
      <Link href="#tradicion-china"><InterfaceIcon name="hexagram"/><SiteText copy={chineseToolCategory}/></Link>
      <Link href="#cielo"><InterfaceIcon name="moon"/><SiteText copy={groupCopy.cielo}/></Link>
      <Link href="/shop#astro"><InterfaceIcon name="bag"/><SiteText copy={reportShop}/></Link>
    </nav>
    {groups.map(group => <section className="interfaceCategory" id={group.id} key={group.id} aria-labelledby={`${group.id}-title`}>
      <h2 id={`${group.id}-title`}><SiteText copy={groupCopy[group.id]}/></h2>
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
