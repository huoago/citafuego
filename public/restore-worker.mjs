import {restorePixels} from './restore-engine.mjs';
import {inpaintMask} from './restore-inpaint.mjs';
self.onmessage=event=>{
 try{
  const {buffer,width,height,options,mask}=event.data;
  const progress=value=>self.postMessage({progress:value});
  const input=new Uint8ClampedArray(buffer);
  const result=mask?inpaintMask(input,width,height,new Uint8Array(mask),progress):restorePixels(input,width,height,options,progress);
  self.postMessage({done:true,buffer:result.pixels.buffer,repaired:result.repaired},[result.pixels.buffer]);
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'No se pudo procesar la fotografía.'});}
};
