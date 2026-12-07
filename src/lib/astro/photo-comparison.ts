import { facePalaces, faceThirds, palmEntries } from './chinese-atlas.ts';
import type { CulturalReport } from './cultural-reports.ts';
import type { ReportFields } from './report-input.ts';

export type PhotoKind = 'palm' | 'face';
export const photoProducts = { palm:'ASTRO_PALM_COMPARISON', face:'ASTRO_FACE_COMPARISON' } as const;
export const palmStates = [
  {es:'Sin marcar',zh:'未标注'}, {es:'Visible y continuo',zh:'可见且连续'}, {es:'Interrumpido o con ramificaciones',zh:'断续或有分叉'},
  {es:'Zona parcialmente cubierta',zh:'部位有遮挡'}, {es:'No se distingue',zh:'无法辨认'},
] as const;
export const faceMarks = [
  {es:'Nacimiento del cabello',zh:'发际线'}, {es:'Altura de las cejas',zh:'眉部水平'},
  {es:'Base de la nariz',zh:'鼻底'}, {es:'Borde inferior del mentón',zh:'下巴底缘'},
] as const;

const integerList = (value: string | undefined) => (value ?? '').split(',').map(token => /^\d{1,4}$/.test(token) ? Number(token) : NaN);

export function faceProportions(points: readonly number[]) {
  if (points.length !== 4 || points.some(p=>!Number.isInteger(p) || p<0 || p>1000)) return null;
  const [start,brows,nose,end]=points;
  const distances=[brows-start,nose-brows,end-nose];
  const height=end-start;
  if (height<200 || distances.some(d=>d<25)) return null;
  return distances.map(distance=>100*distance/height);
}

function palmPair(values: string | undefined) {
  const positions=integerList(values);
  if (positions.length!==palmEntries.length || positions.some(value=>!Number.isInteger(value) || value<0 || value>=palmStates.length)
      || positions.filter(Boolean).length<2) throw new Error('Registra dos zonas como mínimo en cada mano.');
  return positions;
}

export function buildPhotoReport(kind: PhotoKind, fields: ReportFields): CulturalReport {
  const source={title:'Fuentes y alcance',lines:[
    'Gujin Tushu Jicheng, Yishudian, tomo 631 para las secciones del rostro y tomo 640 para la palma.',
    'El atlas de CitaFuego identifica pasajes y variantes en citafuego.com/astro/tradicion-fuentes#xiangshu.',
    'Comparación guiada por las marcas del lector. Los nombres históricos se usan para localizar zonas y contextualizar la tradición cultural.',
  ]};
  if(kind==='face') {
    const first=faceProportions(integerList(fields.a)), second=faceProportions(integerList(fields.b));
    if(!first || !second) throw new Error('Marca los cuatro puntos de arriba abajo en los dos retratos.');
    const format=(value:number)=>value.toFixed(1);
    const largest=Math.max(...first.map((value,i)=>Math.abs(second[i]-value)));
    return {title:'Comparación fotográfica del rostro',subtitle:'Dos retratos · Tres secciones · Anotación manual',slug:'fisonomia',sections:[
      {title:'Resumen de tus marcas',lines:[`Mayor diferencia vertical entre las dos tomas: ${format(largest)} puntos porcentuales.`,
        'Se compara la fracción vertical de cada sección dentro de la altura total marcada en cada fotografía.']},
      {title:'Medición por sección',lines:faceThirds.map((entry,i)=>{
        const delta=second[i]-first[i];
        return `${entry.es}: foto A ${format(first[i])} % · foto B ${format(second[i])} % · cambio ${delta>=0?'+':''}${format(delta)} pp. ${entry.zone[1]}.`;
      })},
      {title:'Comprobación de la toma',lines:[
        'Repite ambos retratos con la cámara a la altura de los ojos, a la misma distancia y con luz frontal suave.',
        'Mantén la cabeza vertical y una expresión neutra. Comprueba que el cabello no cubre el punto superior.',
        'Las diferencias pueden reflejar el encuadre, el gesto o las marcas. Una diferencia grande merece repetir la toma.',
        'El porcentaje se refiere a una imagen bidimensional. Evita comparar un retrato frontal con uno girado.']},
      {title:'Atlas histórico de las tres secciones',lines:faceThirds.map(entry=>`${entry.es}. ${entry.note[1]}`)},
      {title:'Vocabulario de los doce palacios',lines:facePalaces.map(entry=>`${entry.es}: ${entry.zone[1]}. ${entry.note[1]}`)},
      source,
    ]};
  }
  const left=palmPair(fields.a),right=palmPair(fields.b);
  const comparable=palmEntries.filter((_,i)=>left[i]>0 && left[i]<3 && right[i]>0 && right[i]<3);
  const differing=comparable.filter(entry=>left[palmEntries.indexOf(entry)]!==right[palmEntries.indexOf(entry)]);
  return {title:'Comparación fotográfica de las palmas',subtitle:'Izquierda y derecha · Cinco zonas históricas · Anotación manual',slug:'quiromancia',sections:[
    {title:'Resumen de tus anotaciones',lines:[`${comparable.length} de 5 zonas comparables. En ${differing.length} registraste un aspecto distinto entre ambas manos.`,
      'Cada zona compara registros de ambos lados. Las zonas tapadas, sin marcar o poco nítidas quedan como lectura pendiente.']},
    {title:'Comparación por zona',lines:palmEntries.map((entry,i)=>
      `${entry.es}: izquierda — ${palmStates[left[i]].es}; derecha — ${palmStates[right[i]].es}. ${entry.zone[1]}.`)},
    {title:'Zonas para volver a comprobar',lines:[
      ...palmEntries.filter(entry=>!comparable.includes(entry)).map(entry=>`${entry.es}: repite la foto o marca de nuevo con luz más uniforme.`),
      ...(comparable.length===palmEntries.length?['Las cinco zonas tienen observaciones comparables en las dos manos.']:[]),
      'Fotografía cada palma abierta e incluye el pulgar y el comienzo de la muñeca. Usa la misma orientación y distancia.']},
    {title:'Atlas de los pliegues y referencias',lines:palmEntries.map(entry=>`${entry.es}. ${entry.note[1]}`)},
    {title:'Ejercicio personal de observación',lines:[
      '¿Qué pliegues distingues con luz difusa y cuáles aparecen sólo cuando inclinas la mano?',
      'Vuelve a marcar las mismas zonas en una segunda sesión y compara si tus anotaciones coinciden.']},
    source,
  ]};
}
