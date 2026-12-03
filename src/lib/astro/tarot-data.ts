// Complete 78-card tarot dataset (entertainment/cultural use).
// 22 Major Arcana fully described (es). 56 Minor Arcana: 4 suits × 14 ranks
// with systematic rank meanings — real card names/numbers, original short
// cultural-descriptive meanings (not professional divination).

export type TarotCard = { id: string; num: number; name: string; en: string; up: string; rev: string };

const MAJORS: readonly [string, string, string, string][] = [
  ['El Loco', 'The Fool', 'Nuevos comienzos, espontaneidad, libertad', 'Impulsividad, descuido, miedo a lo nuevo'],
  ['El Mago', 'The Magician', 'Habilidad, iniciativa, recursos', 'Manipulación, talento sin usar'],
  ['La Sacerdotisa', 'The High Priestess', 'Intuición, misterio, sabiduría interior', 'Secretos, desconexión de la intuición'],
  ['La Emperatriz', 'The Empress', 'Abundancia, cuidado, creatividad', 'Dependencia, bloqueo creativo'],
  ['El Emperador', 'The Emperor', 'Estructura, autoridad, estabilidad', 'Rigidez, control excesivo'],
  ['El Hierofante', 'The Hierophant', 'Tradición, aprendizaje, guía', 'Rebeldía, dogmatismo'],
  ['Los Enamorados', 'The Lovers', 'Unión, elección, armonía', 'Desequilibrio, decisiones difíciles'],
  ['El Carro', 'The Chariot', 'Voluntad, dirección, victoria', 'Falta de rumbo, obstáculos'],
  ['La Fuerza', 'Strength', 'Valor, paciencia, compasión', 'Inseguridad, agotamiento'],
  ['El Ermitaño', 'The Hermit', 'Reflexión, soledad, búsqueda', 'Aislamiento, exceso de retiro'],
  ['La Rueda de la Fortuna', 'Wheel of Fortune', 'Cambio, ciclos, destino', 'Resistencia al cambio, mala racha pasajera'],
  ['La Justicia', 'Justice', 'Equidad, verdad, consecuencia', 'Injusticia, evasión de responsabilidad'],
  ['El Colgado', 'The Hanged Man', 'Pausa, perspectiva, entrega', 'Estancamiento, indecisión'],
  ['La Muerte', 'Death', 'Transformación, cierre, renacimiento', 'Miedo al cambio, apego'],
  ['La Templanza', 'Temperance', 'Equilibrio, moderación, paciencia', 'Exceso, impaciencia'],
  ['El Diablo', 'The Devil', 'Ataduras, tentación, sombra', 'Liberación, romper cadenas'],
  ['La Torre', 'The Tower', 'Sacudida, revelación, cambio abrupto', 'Evitar la verdad, crisis evitada'],
  ['La Estrella', 'The Star', 'Esperanza, inspiración, sanación', 'Desaliento, falta de fe'],
  ['La Luna', 'The Moon', 'Intuición, ilusión, sueños', 'Confusión, miedo a lo oculto'],
  ['El Sol', 'The Sun', 'Alegría, éxito, vitalidad', 'Tristeza pasajera, optimismo forzado'],
  ['El Juicio', 'Judgement', 'Despertar, renovación, llamado', 'Autocrítica, duda'],
  ['El Mundo', 'The World', 'Plenitud, logro, integración', 'Cierre incompleto, demora'],
] as const;

const SUITS: readonly [string, string][] = [['Bastos', 'Wands'], ['Copas', 'Cups'], ['Espadas', 'Swords'], ['Oros', 'Pentacles']] as const;
const RANKS: readonly [string, string][] = [['As', 'Ace'], ['Dos', 'Two'], ['Tres', 'Three'], ['Cuatro', 'Four'], ['Cinco', 'Five'], ['Seis', 'Six'], ['Siete', 'Seven'], ['Ocho', 'Eight'], ['Nueve', 'Nine'], ['Diez', 'Ten'], ['Sota', 'Page'], ['Caballero', 'Knight'], ['Reina', 'Queen'], ['Rey', 'King']] as const;

function minorMeaning(rank: string, suit: string): { up: string; rev: string } {
  const base: Record<string, string> = {
    As: 'Inicio, potencial, chispa', Dos: 'Equilibrio y elección', Tres: 'Expresión y crecimiento', Cuatro: 'Estabilidad y pausa', Cinco: 'Conflicto y ajuste', Seis: 'Armonía tras la prueba', Siete: 'Evaluación y estrategia', Ocho: 'Movimiento y avance', Nueve: 'Casi logro y resiliencia', Diez: 'Culminación y cierre', Sota: 'Curiosidad y mensaje', Caballero: 'Impulso y acción', Reina: 'Madurez y cuidado', Rey: 'Dominio y liderazgo',
  };
  return { up: `${base[rank]} en el plano de ${suit}`, rev: `${base[rank]} en ${suit}, con retraso o exceso` };
}

export const TAROT_DECK: readonly TarotCard[] = [
  ...MAJORS.map(([name, en, up, rev], i) => ({ id: `m${i}`, num: i, name, en, up, rev })),
  ...SUITS.flatMap(([suitEs, suitEn], si) => RANKS.map(([rankEs, rankEn], ri) => {
    const { up, rev } = minorMeaning(rankEs, suitEs);
    return { id: `s${si}r${ri}`, num: 22 + si * 14 + ri, name: `${rankEs} de ${suitEs}`, en: `${rankEn} of ${suitEn}`, up, rev };
  })),
];
