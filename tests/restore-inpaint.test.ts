import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inpaintMask} from '../public/restore-inpaint.mjs';
test('painted damage is interpolated, unmasked pixels and alpha are preserved',()=>{
 const w=64,h=48,original=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;original.set([80+x,90+y,110,255],i*4);if(x>=29&&x<=34&&y>=15&&y<30)mask[i]=1;}
 const damaged=original.slice();for(let i=0;i<mask.length;i++)if(mask[i])damaged.set([250,250,250,255],i*4);
 const result=inpaintMask(damaged,w,h,mask);
 assert.equal(result.repaired,90);
 let error=0;for(let i=0;i<mask.length;i++){if(mask[i])for(let c=0;c<3;c++)error+=Math.abs(result.pixels[i*4+c]-original[i*4+c]);else assert.deepEqual(result.pixels.slice(i*4,i*4+4),original.slice(i*4,i*4+4));assert.equal(result.pixels[i*4+3],255);}
 assert.ok(error/(90*3)<6);
 assert.throws(()=>inpaintMask(damaged,w,h,new Uint8Array(w*h).fill(1)),/18%/);
 assert.deepEqual(inpaintMask(damaged,w,h,new Uint8Array(w*h)).pixels,damaged);
});
