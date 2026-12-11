function trainDeblur(){
 let seed=20261210;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const N=24,H=16;
 const W=Float64Array.from({length:N*H},()=> (rand()-.5)*.22),B=new Float64Array(H),V=Float64Array.from({length:H},()=> (rand()-.5)*.18);
 let bias=0;const a=new Float64Array(H);
 function sample(cleanOnly=false){
   const base=45+rand()*165,amp=(rand()-.5)*220,angle=rand()*Math.PI,offset=(rand()-.5)*3,angle2=angle+Math.PI*.5,off2=(rand()-.5)*5;
   const rx=(rand()-.5)*9,ry=(rand()-.5)*9,kind=Math.floor(rand()*5);
   const ca=Math.cos(angle),sa=Math.sin(angle),cb=Math.cos(angle2),sb=Math.sin(angle2);
   const clean=new Float64Array(81);
   for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
     const d=x*ca+y*sa-offset,d2=x*cb+y*sb-off2;
     const shape=kind===0?0:kind===1?+(d>0):kind===2?+(d>0&&d2>0):kind===3?+(Math.abs(d)<1.2):.5+.5*Math.sin(d*1.2);
     clean[(y+4)*9+x+4]=clamp(base+x*rx+y*ry+amp*shape,0,255);
   }
   const sigma=cleanOnly?0:.45+rand()*.78;
   const kernel=Float64Array.from({length:5},(_,i)=>sigma?Math.exp(-((i-2)**2)/(2*sigma*sigma)):+(i===2));
   const sum=kernel.reduce((s,v)=>s+v,0);for(let i=0;i<5;i++)kernel[i]/=sum;
   const obs=new Float64Array(25);
   const noise=cleanOnly?0:rand()*3.2;
   for(let y=0;y<5;y++)for(let x=0;x<5;x++){
     let v=0;for(let dy=0;dy<5;dy++)for(let dx=0;dx<5;dx++)v+=clean[(y+dy)*9+x+dx]*kernel[dy]*kernel[dx];
     obs[y*5+x]=clamp(v+(rand()-.5)*noise*2,0,255);
   }
   const center=obs[12],input=Float64Array.from(obs.filter((_,i)=>i!==12),v=>(v-center)/64);
   return {input,center,truth:clean[40],target:(clean[40]-center)/64};
 }
 function forward(x){let out=bias;for(let j=0;j<H;j++){let z=B[j];for(let k=0;k<N;k++)z+=W[j*N+k]*x[k];a[j]=Math.tanh(z);out+=V[j]*a[j];}return out;}
 for(let i=0;i<120000;i++){
   const s=sample(i%3===0),error=clamp(forward(s.input)-s.target,-1,1),lr=i<80000?.004:.0012;
   for(let j=0;j<H;j++){const g=error*V[j]*(1-a[j]*a[j]);for(let k=0;k<N;k++)W[j*N+k]-=lr*g*s.input[k];B[j]-=lr*g;V[j]-=lr*error*a[j];}bias-=lr*error;
 }
 const factor=.75;
 seed=912285;let before=0,after=0,cleanDrift=0;
 for(let i=0;i<10000;i++){const s=sample();const prediction=clamp(s.center+clamp(forward(s.input)*64*factor,-30,30),0,255);before+=(s.center-s.truth)**2;after+=(prediction-s.truth)**2;}
 for(let i=0;i<2000;i++){const s=sample(true);cleanDrift+=Math.abs(clamp(s.center+clamp(forward(s.input)*64*factor,-30,30),0,255)-s.truth);}
 const round=v=>Array.from(v,x=>+x.toFixed(7));
 return {weights:{W:round(W),B:round(B),V:round(V),bias:+bias.toFixed(7)},metrics:{trainSamples:120000,holdoutSamples:10000,cleanSamples:2000,rmseBefore:Math.sqrt(before/10000),rmseAfter:Math.sqrt(after/10000),cleanMAE:cleanDrift/2000}};
}
console.log(JSON.stringify(trainDeblur(),null,2));
