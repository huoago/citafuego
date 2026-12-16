import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('original artwork is reproducible and no external image is embedded in the new logo',()=>{
  const manifest=JSON.parse(read('assets/original-art-manifest.json')) as {assets:{path:string}[]};
  assert.equal(manifest.assets.length,34);
  assert.equal(new Set(manifest.assets.map(a=>a.path)).size,manifest.assets.length);
  for(const a of manifest.assets) assert.ok(existsSync(new URL('../'+a.path,import.meta.url)),a.path);
  assert.doesNotMatch(read('public/mascot-logo.svg'),/<image\b|data:image/);
  assert.doesNotMatch(read('src/app/page.tsx'),/esawebb\.org/);
  assert.doesNotMatch(read('scripts/prepare-original-art.mjs'),/fetch\(/);
});
