import {restorePixels} from './restore-engine.mjs';
self.onmessage=event=>{
 try{
  const {buffer,width,height,options}=event.data;
  const result=restorePixels(new Uint8ClampedArray(buffer),width,height,options,progress=>self.postMessage({progress}));
  self.postMessage({done:true,buffer:result.pixels.buffer,repaired:result.repaired},[result.pixels.buffer]);
 }catch{self.postMessage({error:'No se pudo procesar la fotografía.'});}
};
