export const photoLimit=3_500_000;
export const photoPixels=4_000_000;
export function enhancePhoto(data:Uint8ClampedArray,width:number,height:number,strength=.65){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>photoPixels||data.length!==n*4)throw Error('Invalid image');
 const s=Math.max(0,Math.min(1,strength));
 const result=new Uint8ClampedArray(data);
 if(s===0)return result;
 const hist=new Uint32Array(256),luma=new Float32Array(n);
 for(let i=0;i<n;i++){const p=i*4;const l=.299*data[p]+.587*data[p+1]+.114*data[p+2];luma[i]=l;hist[Math.round(l)]++;}
 let lo=0,hi=255,count=0;while(lo<255&&(count+=hist[lo])<n*.015)lo++;
 count=0;while(hi>0&&(count+=hist[hi])<n*.015)hi--;
 const range=Math.max(hi-lo,48),gain=Math.min(1.65,255/range);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const i=y*width+x,p=i*4,l=luma[i];let sum=l*4,weight=4;
 for(const j of [x>0?i-1:i,x+1<width?i+1:i,y>0?i-width:i,y+1<height?i+width:i]){
 const w=Math.abs(luma[j]-l)<20?1:.12;sum+=luma[j]*w;weight+=w;
 }
 const smooth=sum/weight;const clean=l+(smooth-l)*s*.64;
 const stretched=(clean-(lo+hi)/2)*gain+127.5;
 const target=clean+(stretched-clean)*s*.62+(l-smooth)*s*.48;
 const delta=target-l;
 for(let c=0;c<3;c++)result[p+c]=data[p+c]+delta;
 }
 return result;
}
