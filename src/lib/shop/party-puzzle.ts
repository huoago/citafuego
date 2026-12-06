function randomFor(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return (limit: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 2 ** 32 * limit);
  };
}

export function wordSearch(words: readonly string[], seed: string) {
  const size = 14;
  const random = randomFor(seed);
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(''));
  const directions = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]] as const;
  const answers: { word: string; x: number; y: number; dx: number; dy: number }[] = [];
  for (const word of words) {
    const choices: { x: number; y: number; dx: number; dy: number }[] = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      for (const [dx,dy] of directions) {
        if ([...word].every((letter,i) => {
          const cell = grid[y+i*dy]?.[x+i*dx];
          return cell === '' || cell === letter;
        })) choices.push({x,y,dx,dy});
      }
    }
    if (!choices.length) throw new Error('No se pudo preparar la sopa de letras.');
    const placement = choices[random(choices.length)];
    const {x,y,dx,dy} = placement;
    [...word].forEach((letter,i) => { grid[y+i*dy][x+i*dx] = letter; });
    answers.push({word,...placement});
  }
  return { grid: grid.map((row) => row.map((cell) => cell || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[random(26)])), answers };
}
