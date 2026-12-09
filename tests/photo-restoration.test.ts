import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enhancePhoto} from '../src/lib/photo-restoration.ts';
test('photo enhancement preserves input and alpha, and zero strength is identity',()=>{
 const src=new Uint8ClampedArray([100,100,100,255,110,110,110,255,120,120,120,128,130,130,130,255]);const copy=src.slice();
 assert.deepEqual(enhancePhoto(src,2,2,0),src);
 const out=enhancePhoto(src,2,2,1);
 assert.notDeepEqual(out,src);assert.deepEqual(src,copy);assert.equal(out[11],128);
 assert.throws(()=>enhancePhoto(src,0,2,1));assert.throws(()=>enhancePhoto(src,2,3,1));
});
