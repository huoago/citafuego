'use client';

import { useEffect, useRef } from 'react';

const colors=['#80f4db','#6fc9fb','#ffc185','#b9a5ff','#62e8a8','#f2a7d4'];
export const observatoryColors=colors;
type Projected={x:number;y:number;depth:number;sector:number};
type SphereProps={activity:number;selected:number;onSelect:(index:number)=>void};

export function ObservatorySphere({activity,selected,onSelect}:SphereProps) {
  const ref=useRef<HTMLCanvasElement>(null);
  const state=useRef({selected,onSelect});
  useEffect(()=>{state.current={selected,onSelect};},[selected,onSelect]);

  useEffect(()=>{
    const canvas=ref.current;
    const ctx=canvas?.getContext('2d');
    if(!canvas||!ctx)return;
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const sampleSize=1650+Math.min(350,Math.round(Math.log1p(activity)*30));
    const points=Array.from({length:sampleSize},(_,index)=>{
      const latitude=Math.asin(1-2*(index+.5)/sampleSize), longitude=index*2.39996323;
      return {latitude,longitude,sector:Math.floor(((longitude% (2*Math.PI))/(2*Math.PI))*colors.length)};
    });
    let width=1,height=1,frame=0,previous=0,visible=false,tilt=.19,yaw=0,hover=-1;
    let projected:Projected[]=[];
    let drag:{id:number;x:number;y:number;delta:number}|null=null;
    const start=performance.now();

    const resize=new ResizeObserver(([entry])=>{
      const ratio=Math.min(devicePixelRatio,1.55);
      width=entry.contentRect.width;height=entry.contentRect.height;
      canvas.width=Math.ceil(width*ratio);
      canvas.height=Math.ceil(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    });
    resize.observe(canvas);

    function hit(event:PointerEvent){
      const bounds=canvas!.getBoundingClientRect();
      const x=event.clientX-bounds.left,y=event.clientY-bounds.top;
      let index=-1,distance=19;
      for(const point of projected){
        if(point.depth<.20)continue;
        const candidate=Math.hypot(point.x-x,point.y-y);
        if(candidate<distance){index=point.sector;distance=candidate;}
      }
      return index;
    }
    function move(event:PointerEvent){
      if(drag?.id===event.pointerId){
        const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
        drag.delta+=Math.hypot(dx,dy);drag.x=event.clientX;drag.y=event.clientY;
        yaw+=dx*.009;tilt=Math.max(-1.1,Math.min(1.1,tilt+dy*.009));
      }else{
        hover=hit(event);canvas!.style.cursor=hover>=0?'pointer':'grab';
      }
    }
    function down(event:PointerEvent){
      if(!event.isPrimary||event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,delta:0};
      canvas!.setPointerCapture(event.pointerId);
      canvas!.style.cursor='grabbing';
    }
    function up(event:PointerEvent){
      if(drag?.id!==event.pointerId)return;
      if(event.type==='pointerup'&&drag.delta<7){
        const sector=hit(event);
        if(sector>=0)state.current.onSelect(sector);
      }
      drag=null;canvas!.style.cursor='grab';
    }
    function key(event:KeyboardEvent){
      const direction=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
      if(direction){event.preventDefault();yaw+=direction*.29;}
      if(event.key==='Home'){event.preventDefault();yaw=0;tilt=.19;state.current.onSelect(-1);}
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){
        event.preventDefault();
        const current=state.current.selected;
        state.current.onSelect(current<0?(event.key==='ArrowUp'?5:0):(current+(event.key==='ArrowUp'?5:1))%6);
      }
    }
    function leave(){hover=-1;}

    function draw(now:number){
      if(!visible||!ctx)return;
      frame=requestAnimationFrame(draw);
      if(width<2||height<2||now-previous<32)return;
      previous=now;
      const step=reducedMotion.matches?0:(now-start)/1000;
      const cx=width/2,cy=height/2;
      const radius=Math.min(width*.34,height*.365);
      const rotation=yaw+step*.14;
      const active=state.current.selected, emphasis=hover>=0?hover:active;
      ctx.clearRect(0,0,width,height);
      ctx.globalAlpha=1;
      const halo=ctx.createRadialGradient(cx,cy,radius*.18,cx,cy,radius*1.55);
      halo.addColorStop(0,'#19253012');halo.addColorStop(.49,'#60708014');halo.addColorStop(.67,'#acbac632');halo.addColorStop(.74,'#8fa6bb12');halo.addColorStop(1,'#08132100');
      ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
      for(const roll of [-.62,.22,.86]){
        ctx.beginPath();ctx.strokeStyle='#71819326';
        ctx.ellipse(cx,cy,radius*1.42,radius*.54,roll,0,2*Math.PI);ctx.stroke();
      }
      projected=points.map(({latitude,longitude,sector})=>{
        const equator=Math.cos(latitude);
        const x=equator*Math.cos(longitude+rotation), z=equator*Math.sin(longitude+rotation), y=Math.sin(latitude);
        const depth=y*Math.sin(tilt)+z*Math.cos(tilt);
        const scale=3.7/(3.7-depth);
        return {x:cx+radius*x*scale,y:cy+radius*(y*Math.cos(tilt)-z*Math.sin(tilt))*scale,depth,sector};
      });
      for(let i=0;i<projected.length-13;i+=3){
        const a=projected[i],b=projected[i+13];
        if(a.depth<-.35||Math.hypot(a.x-b.x,a.y-b.y)>radius*.7)continue;
        ctx.globalAlpha=a.sector===emphasis?.48:.13;
        ctx.strokeStyle=a.sector===emphasis?colors[a.sector]:'#aeb9c5';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
      for(const point of projected){
        const light=(point.depth+1)/2,featured=point.sector===emphasis;
        const silhouette=Math.pow(Math.max(0,1-Math.abs(point.depth-.22)),2.5);
        ctx.globalAlpha=(.13+.36*light+.46*silhouette)*(featured||emphasis<0?1:.49);
        ctx.fillStyle=featured?colors[point.sector]:'#dce4ed';ctx.beginPath();
        ctx.arc(point.x,point.y,.42+silhouette*.70+light*(featured?1.25:.35),0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
      canvas!.dataset.rendered='true';
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      cancelAnimationFrame(frame);
      if(visible)frame=requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointerup',up);
    canvas.addEventListener('pointercancel',up);
    canvas.addEventListener('pointerleave',leave);
    canvas.addEventListener('keydown',key);
    return()=>{
      visible=false;resize.disconnect();observer.disconnect();cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointerup',up);
      canvas.removeEventListener('pointercancel',up);
      canvas.removeEventListener('pointerleave',leave);
      canvas.removeEventListener('keydown',key);
    };
  },[activity]);

  return <canvas ref={ref} tabIndex={0} aria-label="Red de métricas. Usa las flechas para girar o seleccionar una métrica. Inicio restablece la vista."/>;
}
