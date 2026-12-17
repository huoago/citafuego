import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {LAUNCH_SKUS} from '../src/lib/shop/launch-catalog.ts';
import {design} from '../src/components/showroom/models.ts';
test('every public product is mapped only to its own public preview',()=>{
 const colors=new Set<string>();
 for(const id of LAUNCH_SKUS){
  const model=design(id);
  assert.ok(model);
  assert.equal(model.url,'/samples/'+id+'.webp');
  assert.ok(existsSync('public'+model.url));
  colors.add(model.color);
 }
 assert.equal(colors.size,LAUNCH_SKUS.length);
 for(const id of ['__proto__','../private','ASTRO_PALM_COMPARISON',''])assert.equal(design(id),null);
});
