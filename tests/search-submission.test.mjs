import test from 'node:test';
import assert from 'node:assert/strict';
import { isIndexablePath } from '../scripts/search-indexable.mjs';

test('search submission allows public pages next to private route trees', () => {
  for (const path of ['/perfiles-destacados', '/stories-info', '/blog-info', '/citas-reales', '/gifts/album', '/gifts/amigo-secreto']) {
    assert.equal(isIndexablePath(path), true, path);
  }
  for (const path of ['/perfil', '/perfil/owner', '/stories/nuevo', '/gifts/s/private', '/gifts/%73/private', '/gifts/amigo-secreto/e/private', '/gifts/ai-music', '/gifts/ai-video', '/gifts/temas']) {
    assert.equal(isIndexablePath(path), false, path);
  }
});
