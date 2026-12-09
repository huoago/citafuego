import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restorePixels} from '../public/restore-engine.mjs';

const width=64,height=64;
const make=(value:(x:number,y:number)=>number)=>{const pixels=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=value(x,y);pixels[i+3]=255;}return pixels;};
const options={strength:1,damage:1,detail:0,tone:0,denoise:0};
test('isolated dust and narrow scratch are repaired without inventing texture',()=>{
 const original=make((x,y)=>70+Math.round(x*.75+y*.25));const damaged=original.slice();
 for(let y=6;y<58;y++){const i=(y*width+31)*4;damaged[i]=damaged[i+1]=damaged[i+2]=240;}
 for(const [x,y] of [[12,12],[42,28],[51,49]]){const i=(y*width+x)*4;damaged[i]=damaged[i+1]=damaged[i+2]=0;}
 const copy=damaged.slice();const result=restorePixels(damaged,width,height,options);
 const mae=(a:Uint8ClampedArray)=>a.reduce((s,v,i)=>s+Math.abs(v-original[i]),0)/a.length;
 assert.ok(mae(result.pixels)<mae(damaged)*.2);assert.ok(result.repaired>=50);
 assert.deepEqual(damaged,copy);
});
test('step edges are not marked as scratches; zero strength preserves original',()=>{
 const edge=make(x=>x<32?40:190);
 const result=restorePixels(edge,width,height,options);
 assert.equal(result.repaired,0);assert.deepEqual(result.pixels,edge);
 assert.deepEqual(restorePixels(edge,width,height,{strength:0}).pixels,edge);
 assert.throws(()=>restorePixels(edge,0,height,options));
});
test('monochrome preset and alpha preservation',()=>{
 const p=new Uint8ClampedArray([120,70,50,128,180,130,100,255]);
 const r=restorePixels(p,2,1,{...options,monochrome:true});
 assert.equal(r.pixels[0],r.pixels[1]);assert.equal(r.pixels[1],r.pixels[2]);assert.equal(r.pixels[3],128);assert.equal(r.pixels[7],255);
});
