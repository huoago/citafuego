// Optional local motion input. No recording, remote inference or frame storage.
export async function motion(input:(x:number,zoom:number)=>void,signal:AbortSignal){
 const video=document.createElement('video');
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=48;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw Error();
 const stream=await navigator.mediaDevices.getUserMedia({video:{width:320,height:240},audio:false});
 let timer=0;
 function stop(){clearInterval(timer);stream.getTracks().forEach(t=>t.stop());video.srcObject=null}
 if(signal.aborted)return stop();
 signal.addEventListener('abort',stop,{once:true});
 video.muted=true;video.playsInline=true;video.srcObject=stream;
 try{await video.play()}catch{stop();throw Error()}
 if(signal.aborted)return stop();
 let last:Uint8ClampedArray|undefined,x=0,span=0;
 timer=window.setInterval(()=>{
  ctx.drawImage(video,0,0,64,48);
  const pixels=ctx.getImageData(0,0,64,48).data;
  let n=0,sum=0,min=64,max=0;
  if(last)for(let i=0;i<pixels.length;i+=4){
   if(Math.abs(pixels[i+1]-last[i+1])<38)continue;
   const col=(i/4)%64;sum+=col;min=Math.min(min,col);max=Math.max(max,col);n++;
  }
  last=pixels;
  if(n<32||n>1200){x=span=0;return}
  const next=sum/n;
  if(x)input(Math.max(-.18,Math.min(.18,(x-next)*.022)),Math.max(.94,Math.min(1.06,1+(span-(max-min))*.004)));
  x=next;span=max-min;
 },90);
}
