// CitaFuego Restore: original deterministic restoration pipeline. No external model weights.
import {learnedResidual} from './restore-neural.mjs';
import {deblurResidual} from './restore-deblur.mjs';
export function restorePixels(data,width,height,options={},report=()=>{}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>4000000||!(data instanceof Uint8ClampedArray)||data.length!==n*4)throw Error('Invalid image');
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const amount=(v,fallback)=>Number.isFinite(v)?clamp(v,0,1):fallback;
 const strength=amount(options.strength,.65),damage=amount(options.damage,.65),detail=amount(options.detail,.6),tone=amount(options.tone,.55),denoise=amount(options.denoise,.55);
 const mono=options.monochrome===true, out=new Uint8ClampedArray(data);
 if(strength===0)return {pixels:out,repaired:0};
 const lum=new Float32Array(n), mask=new Uint8Array(n), repair=new Uint8ClampedArray(data);
 for(let i=0;i<n;i++){const p=i*4;lum[i]=.299*data[p]+.587*data[p+1]+.114*data[p+2];}
 report(12);
 let repaired=0;
 // Narrow isolated impulses or linear defects: opposing samples must agree, and
 // a line defect must continue in the perpendicular direction. Never bridge an edge.
 if(damage>0&&width>=7&&height>=7){
  const threshold=62-27*damage;
  for(let y=3;y<height-3;y++)for(let x=3;x<width-3;x++){
   const i=y*width+x,p=i*4;if(data[p+3]<250)continue;
   const l=lum[i];
   let best=0,axis=0,dist=0;
   for(let a=0;a<2;a++){
    const d=a===0?1:width, t=a===0?width:1;
    for(let k=2;k<=3;k++){
     const left=lum[i-k*d],right=lum[i+k*d],mean=(left+right)*.5,dev=l-mean;
     if(Math.abs(left-right)>14+damage*10||Math.abs(dev)<threshold)continue;
     const prev=lum[i-t]-(lum[i-t-k*d]+lum[i-t+k*d])*.5;
     const next=lum[i+t]-(lum[i+t-k*d]+lum[i+t+k*d])*.5;
     if(prev*dev<=0||next*dev<=0||Math.min(Math.abs(prev),Math.abs(next))<threshold*.72)continue;
     // Retain natural edges when either side of the alleged scratch is textured.
     const variation=Math.abs(lum[i-(k+0)*d+t]-left)+Math.abs(lum[i+k*d-t]-right);
     if(variation>42)continue;
     const score=Math.abs(dev)-Math.abs(left-right)-variation*.4;
     if(score>best){best=score;axis=d;dist=k;}
    }
   }
   if(best>0){
    for(let c=0;c<3;c++){repair[p+c]=Math.round((data[(i-axis*dist)*4+c]+data[(i+axis*dist)*4+c])*.5);}
    mask[i]=1;repaired++;continue;
   }
   const a=lum[i-1],b=lum[i+1],c=lum[i-width],d=lum[i+width];
   const mean=(a+b+c+d)*.25;
   if(Math.max(a,b,c,d)-Math.min(a,b,c,d)<16&&Math.abs(l-mean)>threshold+12){
    for(let k=0;k<3;k++)repair[p+k]=Math.round((data[(i-1)*4+k]+data[(i+1)*4+k]+data[(i-width)*4+k]+data[(i+width)*4+k])*.25);
    mask[i]=1;repaired++;
   }
  }
 }
 report(40);
 const hist=new Uint32Array(256);
 for(let i=0;i<n;i++){const p=i*4;if(mask[i])for(let c=0;c<3;c++)out[p+c]=data[p+c]+(repair[p+c]-data[p+c])*strength;lum[i]=.299*out[p]+.587*out[p+1]+.114*out[p+2];hist[Math.round(lum[i])]++;}
 let lo=0,hi=255,count=0;while(lo<255&&(count+=hist[lo])<n*.015)lo++;count=0;while(hi>0&&(count+=hist[hi])<n*.015)hi--;
 const mid=(lo+hi)*.5,gain=Math.min(1.55,255/Math.max(hi-lo,48));
 const smooth=new Float32Array(n), patch=new Float32Array(8);
 const learned=options.neural===true;const deblur=options.deblur===true,blurPatch=new Float32Array(24);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,l=lum[i],left=x?lum[i-1]:l,right=x+1<width?lum[i+1]:l,up=y?lum[i-width]:l,down=y+1<height?lum[i+width]:l;
  let sum=l*4,w=4;const range=12+denoise*22;
  for(const v of [left,right,up,down]){const delta=Math.abs(v-l);const weight=delta<range?1-delta/range:0;sum+=weight*v;w+=weight;}
  if(deblur&&x>1&&x<width-2&&y>1&&y<height-2){let k=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx||dy)blurPatch[k++]=(lum[i+dy*width+dx]-l)/64;smooth[i]=clamp(l+deblurResidual(blurPatch)*strength,0,255);}
  else if(learned&&x>0&&x+1<width&&y>0&&y+1<height){
    let k=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)patch[k++]=(lum[i+dy*width+dx]-l)/64;
    smooth[i]=clamp(l+learnedResidual(patch)*denoise*strength,0,255);
  }else smooth[i]=l+(sum/w-l)*denoise*strength*.9;
 }
 report(72);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,p=i*4,l=lum[i],v=smooth[i],neighbors=((x?smooth[i-1]:v)+(x+1<width?smooth[i+1]:v)+(y?smooth[i-width]:v)+(y+1<height?smooth[i+width]:v))*.25;
  const high=v-neighbors;
  const boost=clamp(high*detail*strength*1.35,-18,18)*(Math.abs(high)<2?.25:1);
  const target=clamp(v+(127.5+(v-mid)*gain-v)*tone*strength*.7+boost,0,255);
  for(let c=0;c<3;c++)out[p+c]=mono?out[p+c]+(target-out[p+c])*strength:out[p+c]+target-l;
 }
 report(100);return {pixels:out,repaired};
}
