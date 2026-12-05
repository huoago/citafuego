import { AstroToolPage } from '@/components/astro/tool-page';
import { publicMetadata } from '@/lib/seo';
import { SiteText } from '@/components/site-language';
import { chineseSourcesTitle } from '@/lib/astro/chinese-tool-directory';
import Link from 'next/link';

const title = 'Métodos y fuentes de CitaFuego Astro';
const description = 'Referencias de astronomía, calendarios, cartas y tradiciones utilizadas para verificar o comparar las herramientas.';
export const metadata = publicMetadata({ title, description, path:'/astro/metodos' });

const comparisons = [
  { title:'Astronomía observacional', method:'Longitudes geocéntricas aparentes, fases lunares, estaciones y máximos globales de eclipses con Astronomy Engine. El visor aplica la zona horaria elegida.', refs:[['NASA/JPL Horizons','https://ssd.jpl.nasa.gov/horizons/'],['US Naval Observatory · fases de 2027','https://aa.usno.navy.mil/calculated/moon/phases?year=2027'],['Astronomy Engine · código','https://github.com/cosinekitty/astronomy']] },
  { title:'Carta natal, retorno solar y sinastría', method:'Zodíaco tropical, casas de signo entero, diez cuerpos y cinco aspectos principales. El retorno usa la longitud natal del Sol. La sinastría compara posiciones de ambas cartas y muestra el orbe en grados.', refs:[['Astrodienst · clases de cartas','https://www.astro.com/faq/fq_fh_owtype_e.htm'],['Swiss Ephemeris · referencia técnica','https://www.astro.com/swisseph/sweph_e.htm'],['Kerykeion · referencia de diseño de cartas','https://github.com/g-battaglia/kerykeion']] },
  { title:'Calendario chino, BaZi y Zi Wei', method:'Año Nuevo Lunar para el zodíaco civil. BaZi usa términos solares en UTC+08:00 para año y mes y hora civil para día y hora. Zi Wei aplica sus propias reglas para meses intercalares y horas Zi.', refs:[['Observatorio de Hong Kong · tablas lunares','https://www.hko.gov.hk/en/gts/time/conversion.htm'],['Observatorio de Hong Kong · términos de 2027','https://www.hko.gov.hk/tc/gts/astron2027/files/2027SolarTerms24.pdf'],['lunar-typescript · código','https://github.com/6tail/lunar-typescript'],['iztro · código','https://github.com/SylarLong/iztro']] },
  { title:'I Ching y Bagua', method:'Orden recibido del rey Wen, líneas leídas de abajo arriba y método de tres monedas. El mapa de Feng Shui usa el Bagua del Cielo Posterior con ocho sectores iguales.', refs:[['Chinese Text Project · Zhou Yi','https://ctext.org/book-of-changes'],['BaZi Atlas · matriz de trigramas','https://bazi-atlas.com/hexagrams']] },
  { title:'Tarot y ejercicios simbólicos', method:'Mazo de 78, tirada sin repetición y orientaciones invertidas opcionales en la tradición interpretativa. El cuaderno personal propone ejercicios por objetivo. Numerología usa una reducción moderna explícita.', refs:[['Metropolitan Museum · historia y estructura del tarot','https://www.metmuseum.org/es/perspectives/tarot-2'],['tarot-json · referencia de estructura de mazo','https://github.com/ekeijl/tarot-json']] },
];

export default function MethodsPage() {
  return <AstroToolPage title={title} description={description}>
    <nav className="astroDirectoryNav" aria-label="Fuentes de la tradición china"><Link href="/astro/tradicion-fuentes"><SiteText copy={chineseSourcesTitle}/></Link></nav>
    <div className="astroReportSections">{comparisons.map(item => <article key={item.title} className="astroReadingCard">
      <h2>{item.title}</h2><p>{item.method}</p>
      <ul>{item.refs.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
    </article>)}</div>
    <p className="astroNote">Las posiciones y fechas astronómicas son calculables. Las interpretaciones astrológicas y tradicionales son simbólicas. <a href="/astro-calculation-licenses.txt">Licencias de las bibliotecas utilizadas</a>.</p>
  </AstroToolPage>;
}
