import assert from 'node:assert/strict';
import test from 'node:test';
import { editionFilename, editionNumber } from '../src/lib/shop/edition-number.ts';
import { wordSearch } from '../src/lib/shop/party-puzzle.ts';

test('each purchase line has an unshortened, stable number and filename', () => {
  const id = '9ccb739a-8cd5-40ca-af53-000000000001';
  const serial = editionNumber('S', id);
  assert.equal(serial, 'CF-S-9CCB739A8CD540CAAF53000000000001');
  assert.equal(editionNumber('S', id), serial);
  assert.notEqual(editionNumber('G', id), serial);
  assert.notEqual(editionNumber('S', id.replace(/1$/, '2')), serial);
  assert.equal(editionFilename('mi.album.pdf', serial), 'mi.album-' + serial + '.pdf');
  assert.equal(editionFilename('vista-previa.png'), 'vista-previa.png');
});

test('the printable word search matches the edition and each recorded solution', () => {
  const words = ['FIESTA','AMIGOS','MUSICA','BAILE','REGALO','GLOBOS','PASTEL','RISAS','JUEGOS','NOCHE'];
  const puzzle = wordSearch(words, 'CF-S-ONE');
  assert.deepEqual(wordSearch(words, 'CF-S-ONE'), puzzle);
  assert.notDeepEqual(wordSearch(words, 'CF-S-TWO').grid, puzzle.grid);
  assert.deepEqual(puzzle.answers.map(({ word, x, y, dx, dy }) =>
    [...word].map((_, i) => puzzle.grid[y + i * dy][x + i * dx]).join('')), words);
});
