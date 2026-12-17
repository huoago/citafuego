import type { SiteTranslation } from '../site-language';

export const astroProducts = {
  ASTRO_YEAR_REPORT: { slug: 'informe-astrologico-2027', tool: '/astro/horoscopo-2027', summary: 'Guía de 2027 y cuatro hojas trimestrales con fases lunares en hora de Lima y UTC. Consulta tu signo o añade tus datos de nacimiento para calcular el retorno solar.' },
  ASTRO_BIRTH_CHART: { slug: 'carta-astral', tool: '/astro/carta-natal', summary: 'Rueda natal, diez posiciones, ascendente, casas de signo entero y aspectos.' },
  ASTRO_COUPLE_REPORT: { slug: 'informe-pareja-astrologico', tool: '/astro/sinastria', summary: 'Aspectos entre dos cartas a partir de ambas fechas, horas y desfases UTC.' },
  ASTRO_TAROT_REPORT: { slug: 'informe-tarot-amor', tool: '/astro/tarot-del-amor', summary: 'Tres cartas de un mazo de 78, posiciones derechas o invertidas y una guía de reflexión.' },
  ASTRO_NUMEROLOGY_REPORT: { slug: 'informe-numerologia', tool: '/astro/numerologia', summary: 'Vida, expresión, vocales, consonantes y año personal, con pasos de reducción visibles.' },
  ASTRO_CHINESE_ZODIAC: { slug: 'informe-horoscopo-chino', tool: '/astro/horoscopo-chino', summary: 'Animal, elemento y polaridad por fecha civil, con el límite real del año lunar.' },
  ASTRO_BAZI_REPORT: { slug: 'informe-bazi', tool: '/astro/bazi', summary: 'Cuatro pilares por términos solares, tallos ocultos, maestro del día y cinco elementos.' },
  ASTRO_FENG_SHUI_REPORT: { slug: 'informe-feng-shui', tool: '/astro/feng-shui', summary: 'Brújula Bagua del Cielo Posterior, sector por rumbo y observación de tu espacio.' },
  ASTRO_ICHING_BOOK: { slug: 'manual-iching', tool: '/astro/iching', summary: 'Los 64 hexagramas en orden del rey Wen, trigramas y lectura con líneas móviles.' },
  ASTRO_ZI_WEI_REPORT: { slug:'informe-zi-wei', tool:'/astro/zi-wei', summary:'Doce palacios, estrellas mayores y ciclos tradicionales de Zi Wei Dou Shu.' },
  ASTRO_PALM_COMPARISON: { slug:'informe-quiromancia', tool:'/astro/quiromancia-china', summary:'Comparación de las palmas, pliegues observados, atlas y recomendaciones fotográficas.' },
  ASTRO_FACE_COMPARISON: { slug:'informe-fisonomia', tool:'/astro/fisonomia-china', summary:'Contraste de dos fotografías y proporciones de las tres secciones, con lectura histórica.' },
  ASTRO_SELF_DISCOVERY: { slug: 'manual-autoexploracion', tool: '/astro/autoexploracion', summary: 'Plan de reflexión de cuatro semanas según una meta personal elegida.' },
} as const;

export type AstroProduct = keyof typeof astroProducts;
export function isAstroProduct(sku: string): sku is AstroProduct {
  return Object.hasOwn(astroProducts, sku);
}

export const astroBack = { es: 'Astrología y cultura oriental', en: 'Astrology and East Asian culture', pt: 'Astrologia e cultura oriental', zh: '星座与东方传统文化' } satisfies SiteTranslation;
export const viewFreeTool = { es: 'Abrir herramienta gratuita', en: 'Open free tool', pt: 'Abrir ferramenta gratuita', zh: '打开免费工具' } satisfies SiteTranslation;
