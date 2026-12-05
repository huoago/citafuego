import { AstroToolPage } from '@/components/astro/tool-page';
import { SiteText } from '@/components/site-language';
import { chineseSourcesTitle } from '@/lib/astro/chinese-tool-directory';
import { publicMetadata } from '@/lib/seo';

const description = {zh:'核对底本、历法与排盘细则，复现卦例。',es:'Ediciones de referencia, reglas de cálculo y ejemplos reproducibles.',en:'Source editions, calculation rules, and reproducible examples.',pt:'Edições de referência, regras de cálculo e exemplos reproduzíveis.'};
export const metadata = publicMetadata({title:chineseSourcesTitle.es,description:description.es,path:'/astro/tradicion-fuentes'});

const collection = 'https://zh.wikisource.org/wiki/欽定古今圖書集成/博物彙編/藝術典';
const copy = (zh: string, es: string) => ({zh,es,en:es,pt:es});
const sources = [
  {id:'liu-yao', title:copy('六爻、纳甲与蓍草','Liu Yao, Na Jia y milenrama'),
    description:copy('依京房八宫次序排世应，按内、外卦纳干支。六亲以本宫为基准，变爻仍用本宫。UTC+08:00 立春换年、节气换月、午夜换日。蓍草分堆模拟保留老阴、少阳、少阴、老阳 1:5:7:3 的传统概率，各爻可查看三变的运算过程。','Los ocho palacios fijan las posiciones de las líneas. Na Jia asigna troncos y ramas según los trigramas interior y exterior. Se conserva el elemento del palacio original. En UTC+08:00, el año cambia en Lichun, el mes por término solar y el día a medianoche. La simulación de milenrama conserva la distribución 1:5:7:3 y muestra las tres operaciones de cada línea.'),
    refs:[['《周易集解》卷十四 · 大衍之数','https://zh.wikisource.org/zh-hans/周易集解_(李鼎祚)/卷十四'],['《京氏易传》','https://zh.wikisource.org/zh-hans/京氏易传'],['《增刪卜易》','https://zh.wikisource.org/zh/增刪卜易'],['GitHub · wang01116/liuyao','https://github.com/wang01116/liuyao'],['GitHub · Brhiza/mingyu','https://github.com/Brhiza/mingyu']],
  },
  {id:'mei-hua',title:copy('梅花易数与历法','Mei Hua Yi Shu y calendario'),
    description:copy('《梅花易数》卷一以年支、农历月、日求上卦，加时支求下卦和动爻，动爻所在为用。闰月取同月数。两数起卦采用另列的现代简法。「观梅占」复现辰年十二月十七日申时的卦例，使用与该日期组合相符的现代公历日期。','El tomo I documenta el cálculo con la rama anual, mes, día y hora. El trigrama móvil se considera la aplicación. El mes intercalar conserva el mismo número. El método de dos números es una variante moderna. El ejemplo del ciruelo usa una fecha actual equivalente a la combinación lunar registrada.'),
    refs:[['《梅花易數》卷一','https://zh.wikisource.org/zh-hans/梅花易数/卷一'],['中国国家图书馆《梅花易数》影印本','https://commons.wikimedia.org/wiki/File:NLC416-12jh005426-44577_梅花易數.pdf'],['香港天文台 · 2025 年公历与农历对照','https://www.weather.gov.hk/tc/gts/time/calendar/pdf/files/2025.pdf'],['GitHub · 6tail/lunar-typescript','https://github.com/6tail/lunar-typescript'],['GitHub · xiaoy-sec/MeihuaYISHU','https://github.com/xiaoy-sec/MeihuaYISHU']],
  },
  {id:'xiangshu',title:copy('掌纹、三停和面相十二宫','Palma, tres secciones y doce palacios'),
    description:copy('手相参考卷 640《相手》《论掌纹》《论手背纹》和《玉掌图》。天、人、地的古籍上中下命名采用现代图形辅助定位。面相按卷 631《十二宫诀》编排，田宅取两眼。同卷《十二宫总诀》另记父母宫，部分定位有不同传本。','Para la palma se consultan cuatro secciones del tomo 640. El esquema moderno sitúa los trazos que el texto llama cielo, humano y tierra. El rostro sigue el tomo 631, que sitúa Tianzhai en ambos ojos. Otra fórmula del mismo volumen incluye un palacio de los padres.'),
    refs:[['《古今圖書集成 · 藝術典》卷 631',`${collection}/第631卷`],['《古今圖書集成 · 藝術典》卷 640',`${collection}/第640卷`],['佐藤實 · 《麻衣相法》的版本研究','https://www.jstage.jst.go.jp/article/hcs/2021/31/2021_461/_article'],['中央研究院历史语言研究所 · 相术史研究','https://www11.ihp.sinica.edu.tw/storage/w2_file/2746EpRBVJN.pdf']],
  },
];

export default function Page() {
  return <AstroToolPage title={chineseSourcesTitle} description={description}>
    <div className="astroReportSections">{sources.map(source => <article className="astroReadingCard oracleSource" id={source.id} key={source.id}>
      <h2><SiteText copy={source.title}/></h2>
      <p><SiteText copy={source.description}/></p>
      <ul>{source.refs.map(([label,href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
    </article>)}</div>
    <p className="astroNote"><SiteText copy={copy('卦术与相术有不同的历史源流。排盘用来复现规则，图谱用来查阅文献。','La consulta del I Ching y los atlas faciales y de la palma tienen historias diferentes. Aquí sirven para reproducir reglas y consultar documentos.')}/></p>
  </AstroToolPage>;
}
