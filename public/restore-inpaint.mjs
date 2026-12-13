// Masked local repair. Interpolates only explicitly painted pixels, never generates a face.
export function inpaintMask(data,width,height,mask,report=()=>{}){
 const n=width*height;
 if(!(data instanceof Uint8ClampedArray)||!(mask instanceof Uint8Array)||data.length!==n*4||mask.length!==n||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>4000000)throw Error('Invalid mask');
 const out=data.slice(),unknown=new Uint8Array(n);let count=0;
 for(let i=0;i<n;i++)if(mask[i]>0){unknown[i]=1;count++;}
 if(count>n*.18)throw Error('Selecciona una zona más pequeña (máximo 18% de la foto).');
 if(!count)return {pixels:out,repaired:0};
 const todo=new Int32Array(count);let tail=0,head=0;
 const neighbors=(i)=>{const x=i%width,y=Math.floor(i/width);return [x?i-1:-1,x+1<width?i+1:-1,y?i-width:-1,y+1<height?i+width:-1];};
 for(let i=0;i<n;i++)if(unknown[i]&&neighbors(i).some(j=>j>=0&&!unknown[j])){todo[tail++]=i;unknown[i]=2;}
 while(head<tail){
  const i=todo[head++],near=neighbors(i);let k=0,s0=0,s1=0,s2=0;
  for(const j of near)if(j>=0&&unknown[j]===0){k++;s0+=out[j*4];s1+=out[j*4+1];s2+=out[j*4+2];}
  if(!k)continue;
  out[i*4]=s0/k;out[i*4+1]=s1/k;out[i*4+2]=s2/k;unknown[i]=0;
  for(const j of near)if(j>=0&&unknown[j]===1){unknown[j]=2;todo[tail++]=j;}
 }
 if(head!==count||unknown.some(v=>v!==0))throw Error('No se pudo rellenar la zona.');
 // Relax the interpolated region with fixed boundary values.
 for(let pass=0;pass<22;pass++){
  for(let q=0;q<count;q++){const i=todo[q],near=neighbors(i);let k=0,a=0,b=0,c=0;for(const j of near)if(j>=0){k++;a+=out[j*4];b+=out[j*4+1];c+=out[j*4+2];}if(k){out[i*4]=a/k;out[i*4+1]=b/k;out[i*4+2]=c/k;}}
  if(pass%5===0)report(60+pass);
 }
 return {pixels:out,repaired:count};
}
