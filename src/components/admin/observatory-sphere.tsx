'use client';
import { useEffect, useRef } from 'react';

export function ObservatorySphere({ activity }: { activity:number }) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=canvasRef.current,context=canvas?.getContext('2d');
    if(!canvas||!context)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const density=Math.min(620,250+Math.round(Math.log1p(activity)*24));
    const points=Array.from({length:density},(_,i)=>{
      const y=1-2*(i+.5)/density, length=Math.sqrt(1-y*y), angle=i*2.39996323;
      return { x:Math.cos(angle)*length,y,z:Math.sin(angle)*length, i };
    });
    let width=1,height=1, frame=0, targetX=0,targetY=0,tiltX=0,tiltY=0;
    const start=performance.now();
    const resize=new ResizeObserver(([entry])=>{
      const size=entry.contentRect,ratio=Math.min(devicePixelRatio,1.7);
      width=size.width;height=size.height;
      canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
      context.setTransform(ratio,0,0,ratio,0,0);
    });
    resize.observe(canvas);
    function draw(now:number){
      if(!canvas||!context)return;
      context.clearRect(0,0,width,height);
      const t=motion.matches?0:(now-start)/1000;
      tiltX+=(targetX-tiltX)*.055;tiltY+=(targetY-tiltY)*.055;
      const centerX=width/2,centerY=height/2;
      const radius=Math.min(width,height)*(.297+Math.sin(t*.90)*.009);
      const glow=context.createRadialGradient(centerX,centerY,4,centerX,centerY,radius*1.29);
      glow.addColorStop(0,'rgba(60,145,255,.14)');glow.addColorStop(.73,'rgba(36,104,201,.12)');glow.addColorStop(1,'rgba(3,11,29,0)');
      context.fillStyle=glow;context.fillRect(0,0,width,height);
      for(let i=0;i<3;i++){
        context.save();context.translate(centerX,centerY);context.rotate((i-1)*.62+t*.028);context.beginPath();
        context.ellipse(0,0,radius*(1.29+i*.12),radius*(.64+i*.15),0,0,Math.PI*2);
        context.strokeStyle=['rgba(77,218,255,.26)','rgba(70,128,240,.32)','rgba(106,160,233,.19)'][i];
        context.setLineDash(i===2?[4,7]:[]);context.stroke();context.restore();
      }
      const turn=t*.21+tiltX*.75, pitch=.25+tiltY*.65;
      const projected=points.map(point=>{
        const x=point.x*Math.cos(turn)-point.z*Math.sin(turn), rz=point.x*Math.sin(turn)+point.z*Math.cos(turn);
        const y=point.y*Math.cos(pitch)-rz*Math.sin(pitch), z=point.y*Math.sin(pitch)+rz*Math.cos(pitch);
        const scale=4/(4-z);
        return {x:centerX+x*radius*scale,y:centerY+y*radius*scale,z,i:point.i};
      });
      for(let index=0;index<projected.length-8;index+=6){
        const p=projected[index],q=projected[index+8];
        if(p.z<-.28||Math.hypot(p.x-q.x,p.y-q.y)>radius*.42)continue;
        context.strokeStyle='rgba(96,183,255,.15)';context.beginPath();context.moveTo(p.x,p.y);context.lineTo(q.x,q.y);context.stroke();
      }
      projected.sort((a,b)=>a.z-b.z).forEach(point=>{
        const light=(point.z+1)/2;
        context.fillStyle=point.i%23===0?'rgba(235,249,255,.94)':`rgba(103,202,255,${.22+.74*light})`;
        context.beginPath();context.arc(point.x,point.y,.62+light*.72+(point.i%23===0?.7:0),0,Math.PI*2);context.fill();
      });
      frame=requestAnimationFrame(draw);
    }
    const observer=new IntersectionObserver(([e])=>{cancelAnimationFrame(frame);if(e.isIntersecting)frame=requestAnimationFrame(draw);});
    observer.observe(canvas);
    function move(event:PointerEvent){const rect=canvas!.getBoundingClientRect();targetX=(event.clientX-rect.left)/rect.width-.5;targetY=(event.clientY-rect.top)/rect.height-.5;}
    function reset(){targetX=0;targetY=0;}
    canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',reset);
    return()=>{resize.disconnect();observer.disconnect();cancelAnimationFrame(frame);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',reset);};
  },[activity]);
  return <canvas ref={canvasRef} aria-hidden="true"/>;
}
