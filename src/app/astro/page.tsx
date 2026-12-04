import Link from 'next/link';
import { InterfaceTile } from '@/components/interface/tile';
import type { InterfaceIconName } from '@/components/interface/icon';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Astrología y cultura oriental: carta BaZi, Zi Wei y carta natal | CitaFuego Astro',
  description: 'Calcula tu BaZi, carta natal y Zi Wei Dou Shu. Consulta el calendario lunar, el tarot y el I Ching. Genera y descarga informes culturales.',
  path: '/astro',
});

type Tool = [icon: InterfaceIconName, name: string, description: string, href: string];
const groups: { id: string; title: string; tools: Tool[] }[] = [
  { id: 'informes', title: 'Cartas e informes personalizados', tools: [
    ['calendar', 'Carta BaZi', 'Cuatro pilares, maestro del día y cinco elementos · PDF', '/astro/bazi'],
    ['star', 'Carta natal occidental', 'Planetas, rueda, ascendente, aspectos y casas · PDF', '/astro/carta-natal'],
    ['wheel', 'Zi Wei Dou Shu', 'Doce palacios y estrellas principales · PDF', '/astro/zi-wei'],
  ] },
  { id: 'tradicion', title: 'Calendario y tradiciones de Asia oriental', tools: [
    ['calendar', 'Calendario lunar chino', 'Conversión de fechas y 24 términos solares', '/astro/calendario-lunar'],
    ['book', 'I Ching (易经)', 'Explora 64 hexagramas', '/astro/iching'],
    ['wheel', 'Cinco elementos (五行)', 'Ciclos y asociaciones culturales', '/astro/cinco-elementos'],
    ['star', 'Horóscopo chino', 'Encuentra tu animal del zodíaco', '/astro/horoscopo-chino'],
  ] },
  { id: 'lecturas', title: 'Tarot, horóscopos y numerología', tools: [
    ['heart', 'Tarot del amor', 'Tirada de tres cartas', '/astro/tarot-del-amor'],
    ['people', 'Compatibilidad de signos', 'Zodíaco occidental y chino', '/astro/compatibilidad-de-signos'],
    ['star', 'Horóscopo de hoy', 'Lectura diaria por signo', '/astro/horoscopo-hoy'],
    ['calendar', 'Horóscopo 2027', 'Lectura anual por signo', '/astro/horoscopo-2027'],
    ['shuffle', 'Numerología', 'Número de vida y del nombre', '/astro/numerologia'],
  ] },
];

export default function AstroHome() {
  return <main className="legalPage astroPage publicShowcase">
    <h1>Astrología y cultura oriental</h1>
    <p className="giftLead">Calcula una carta con tus datos de nacimiento, explora calendarios y tradiciones o elige una lectura para reflexionar. Las herramientas son gratuitas y funcionan sin registro.</p>
    <nav className="astroDirectoryNav" aria-label="Categorías de astrología">
      <Link href="#informes">Informes</Link><Link href="#tradicion">Tradiciones</Link><Link href="#lecturas">Tarot y horóscopos</Link>
    </nav>
    {groups.map(group => <section className="interfaceCategory" id={group.id} key={group.id} aria-labelledby={`${group.id}-title`}>
      <h2 id={`${group.id}-title`}>{group.title}</h2>
      <div className="interfaceTiles">{group.tools.map(([icon, name, description, href]) =>
        <InterfaceTile key={href} href={href} icon={icon} name={name} description={description} />)}
      </div>
    </section>)}
    <p className="astroNote">Las interpretaciones se ofrecen como tradición cultural, entretenimiento y reflexión personal. <Link href="/astro-calculation-licenses.txt">Fuentes de cálculo y licencias</Link>.</p>
  </main>;
}
