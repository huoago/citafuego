import { TAROT_DECK } from './tarot-data.ts';
import type { CulturalReport } from './cultural-reports.ts';

export const tarotPositions = ['Contexto', 'Presente', 'Próximo paso'] as const;
const prompts = [
  'Escribe un hecho que da contexto a lo que sientes y distingue de él tu interpretación.',
  'Identifica qué necesitas expresar y qué podrías preguntar para escuchar a la otra persona.',
  'Elige un gesto o una conversación pequeña, concreta y respetuosa.',
];

export function drawLoveTarot() {
  const remaining = TAROT_DECK.slice();
  return tarotPositions.map((position, index) => {
    const input = new Uint32Array(1);
    const limit = 2 ** 32 - (2 ** 32 % remaining.length);
    do { crypto.getRandomValues(input); } while (input[0] >= limit);
    const [card] = remaining.splice(input[0] % remaining.length, 1);
    const reversed = Boolean(crypto.getRandomValues(input)[0] & 1);
    return { position, card, reversed, prompt: prompts[index] };
  });
}

export function drawFromCards(cards: {card: typeof TAROT_DECK[number]; reversed: boolean}[]) {
  return cards.map((item,index)=>({...item,position:tarotPositions[index],prompt:prompts[index]}));
}

export function tarotReport(draw: ReturnType<typeof drawLoveTarot>): CulturalReport {
  return { title: 'Tirada cultural de tarot', subtitle: 'Contexto · presente · próximo paso', slug: 'tarot', sections: [
    ...draw.map(({position, card, reversed, prompt}) => ({ title: `${position}: ${card.name}`, lines: [reversed ? 'Invertida' : 'Derecha', reversed ? card.rev : card.up, prompt] })),
    { title: 'Método', lines: ['Tres cartas al azar sin reemplazo. Se permite orientación invertida. Usa la lectura para formular preguntas y contrastarlas con lo que realmente observas.'] },
  ] };
}
