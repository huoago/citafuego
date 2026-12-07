import type { SiteTranslation } from '@/lib/site-language';

export const chineseToolCategory = {zh:'中国传统卦术与相术',es:'Adivinación y atlas de la tradición china',en:'Chinese divination and historical atlases',pt:'Adivinhação e atlas da tradição chinesa'};
export const chineseTools = {
  liuYao: {
    path:'/astro/liu-yao', icon:'coins',
    title:{zh:'六爻纳甲排盘',es:'Liu Yao · I Ching de seis líneas',en:'Liu Yao · Six-line I Ching',pt:'Liu Yao · I Ching de seis linhas'},
    description:{zh:'铜钱、蓍草或手工起卦。查看本卦、变卦、纳甲、世应、六亲和六神。',es:'Consulta con monedas, milenrama o seis líneas manuales. Revisa los ocho palacios, Na Jia y cada línea.',en:'Cast with coins, yarrow stalks, or manual lines. Explore the eight palaces, Na Jia, and each line.',pt:'Use moedas, varetas ou seis linhas manuais. Consulte os oito palácios, Na Jia e cada linha.'},
  },
  meiHua: {
    path:'/astro/mei-hua', icon:'blossom',
    title:{zh:'梅花易数',es:'Mei Hua Yi Shu · Oráculo del ciruelo',en:'Mei Hua Yi Shu · Plum Blossom oracle',pt:'Mei Hua Yi Shu · Oráculo da ameixeira'},
    description:{zh:'按农历年月日时或两数起卦，查看本、互、变三卦，并复现经典观梅占。',es:'Calcula tres hexagramas con fecha lunar o dos números y reproduce el ejemplo clásico del ciruelo.',en:'Calculate primary, nuclear, and changed hexagrams by lunar date or two numbers. Recreate the classic plum blossom case.',pt:'Calcule três hexagramas por data lunar ou dois números. Reproduza o exemplo clássico da ameixeira.'},
  },
  palm: {
    path:'/astro/quiromancia-china', icon:'palm',
    title:{zh:'传统手相图谱',es:'Atlas histórico de quiromancia china',en:'Historical Chinese palmistry atlas',pt:'Atlas histórico de quiromancia chinesa'},
    description:{zh:'拍摄左右手，对照五个掌纹部位并生成报告预览。',es:'Compara fotos de las dos manos y genera una vista previa con cinco zonas del atlas.',en:'Compare photos of both hands and preview a report using five atlas zones.',pt:'Compare fotos das duas mãos e veja uma prévia com cinco áreas do atlas.'},
  },
  face: {
    path:'/astro/fisonomia-china', icon:'portrait',
    title:{zh:'传统面相图谱',es:'Atlas histórico de fisonomía china',en:'Historical Chinese face-reading atlas',pt:'Atlas histórico de fisionomia chinesa'},
    description:{zh:'对照两张正面照并标注四点，查看三停比例、古籍术语和报告预览。',es:'Marca cuatro puntos en dos retratos y compara las tres secciones con el atlas histórico.',en:'Mark four points on two portraits and compare the three sections against the historical atlas.',pt:'Marque quatro pontos em dois retratos e compare as três seções com o atlas histórico.'},
  },
} as const;

export const chineseSourcesTitle: SiteTranslation = {zh:'传统卦术与相术 · 方法与古籍',es:'Tradición china · Métodos y fuentes',en:'Chinese traditions · Methods and sources',pt:'Tradições chinesas · Métodos e fontes'};
