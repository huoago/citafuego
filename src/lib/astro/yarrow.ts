import { resolveLines, type Line } from './iching.ts';

const roll = (max: number) => {
  const random = new Uint32Array(1);
  const upper = 2 ** 32 - 2 ** 32 % max;
  do { crypto.getRandomValues(random); } while (random[0] >= upper);
  return random[0] % max;
};

export function yarrowChange(stalks: number, left: number) {
  if (!Number.isInteger(left) || left < 1 || left > stalks - 2) throw new Error('Las pilas deben permitir retirar un tallo de la derecha.');
  const right = stalks - left;
  const leftRemainder = left % 4 || 4;
  const rightRemainder = (right - 1) % 4 || 4;
  return { stalks, left, right, leftRemainder, rightRemainder, remaining:stalks - 1 - leftRemainder - rightRemainder };
}

export function yarrowLine(pick = roll) {
  let stalks = 49;
  const changes = Array.from({length:3}, () => {
    // Choose each residue class equally, then a legal division inside it.
    // This produces the conventional 1:5:7:3 probabilities for 6,7,8,9.
    const residue = pick(4);
    const candidates = Array.from({length:stalks - 2}, (_, i) => i + 1).filter(left => left % 4 === residue);
    const change = yarrowChange(stalks, candidates[pick(candidates.length)]);
    stalks = change.remaining;
    return change;
  });
  return { value:stalks / 4 as Line, changes };
}

export function yarrowCast() {
  const details = Array.from({length:6}, () => yarrowLine());
  return { toss:resolveLines(details.map(line => line.value)), details };
}
