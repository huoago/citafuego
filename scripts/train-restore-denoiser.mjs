function trainRestore(){
 let seed=20261209;const rng=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(1e-10,rng())))*Math.cos(6.283185307179586*rng());
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const N=8,H=12;
 const W=Array.from({length:H*N},()=>normal()*.13),B=Array(H).fill(0),V=Array.from({length:H},()=>normal()*.08);let bias=0;
 function sample(cleanOnly=false){
  const base=30+rng()*195,amp=(rng()-.5)*170,angle=rng()*Math.PI,offset=(rng()-.5)*2.8;
  const rampX=(rng()-.5)*24,rampY=(rng()-.5)*24,edge=rng()<.42;
  const sigma=cleanOnly?0:2+rng()*23;
  const clean=[],observed=[];
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
   const c=clamp(base+rampX*x+rampY*y+(edge&&(Math.cos(angle)*x+Math.sin(angle)*y>offset)?amp:0),0,255);clean.push(c);observed.push(clamp(c+normal()*sigma,0,255));
  }
  const center=observed[4],input=observed.filter((_,i)=>i!==4).map(v=>(v-center)/64);
  return {input,target:(clean[4]-center)/64,center,truth:clean[4]};
 }
 function forward(input){const a=Array(H);let o=bias;for(let j=0;j<H;j++){let z=B[j];for(let k=0;k<N;k++)z+=W[j*N+k]*input[k];a[j]=Math.tanh(z);o+=V[j]*a[j];}return {a,o};}
 for(let t=0;t<100000;t++){
  const s=sample(t%10===0),{a,o}=forward(s.input),error=clamp(o-s.target,-1,1),lr=t<60000?.006:.0018;
  for(let j=0;j<H;j++){const g=error*V[j]*(1-a[j]*a[j]);for(let k=0;k<N;k++)W[j*N+k]-=lr*g*s.input[k];B[j]-=lr*g;V[j]-=lr*error*a[j];}bias-=lr*error;
 }
 // Independently seeded holdout, including clean step edges.
 seed=923123;let before=0,after=0,cleanDrift=0;
 for(let i=0;i<20000;i++){const s=sample(),p=clamp(s.center+clamp(forward(s.input).o*64,-32,32),0,255);before+=(s.center-s.truth)**2;after+=(p-s.truth)**2;}
 for(let i=0;i<3000;i++){const s=sample(true);cleanDrift+=Math.abs(clamp(s.center+clamp(forward(s.input).o*64,-32,32),0,255)-s.truth);}
 const round=a=>a.map(v=>+v.toFixed(7));return {weights:{W:round(W),B:round(B),V:round(V),bias:+bias.toFixed(7)},metrics:{samples:20000,noiseRMSEBefore:Math.sqrt(before/20000),noiseRMSEAfter:Math.sqrt(after/20000),cleanPatchMAE:cleanDrift/3000}};
}
const result=trainRestore(); console.log(JSON.stringify(result,null,2));
