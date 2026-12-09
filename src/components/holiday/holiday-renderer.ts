import {blend, clamp, ease} from './holiday-timeline';

const TAU=Math.PI*2;
type Point=[number,number];
type Vector=[number,number,number];
type Frame={seconds:number;ambient:number;pointerX:number;pointerY:number};
const palette=['#ff99d5','#ffc6e6','#fff1e6','#ee72b9','#d49aff','#ffe0ed'];

function randomSource(seed:number) {
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}
function path(ctx:CanvasRenderingContext2D,points:Point[]) {
  ctx.beginPath();
  points.forEach(([x,y],index)=>index===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
}
function polygon(ctx:CanvasRenderingContext2D,points:Point[],fill:string,stroke?:string){
  path(ctx,points);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
}
function sprite(color:string) {
  const surface=document.createElement('canvas');
  surface.width=48;surface.height=48;
  const ctx=surface.getContext('2d');
  if(!ctx)return surface;
  const gradient=ctx.createRadialGradient(24,24,1,24,24,24);
  gradient.addColorStop(0,color);
  gradient.addColorStop(.17,color+'dc');
  gradient.addColorStop(.39,color+'53');
  gradient.addColorStop(1,color+'00');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,48,48);
  return surface;
}

export function createHolidayScene(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return null;
  let width=1,height=1,compact=false;
  const rng=randomSource(202612);
  const sprites=palette.map(sprite);
  const aura=sprite('#f69dcd');
  const flakes=Array.from({length:138},()=>({x:rng(),y:rng(),z:rng(),speed:rng(),phase:rng()*TAU}));
  const particles=Array.from({length:2600},(_,i)=>{
    const fraction=rng(),tier=Math.floor(fraction*7),within=fraction*7-tier;
    const angle=i*2.39996323+rng()*.52;
    const radius=(.055+1.04*fraction)*(1-within*.29)*(.52+rng()*.50);
    return {
      point:[Math.cos(angle)*radius,1-fraction,Math.sin(angle)*radius] as Vector,
      scatter:[(rng()-.5)*3.8,rng()*1.83-.35,(rng()-.5)*2.9] as Vector,
      angle,launch:rng()*.36,size:rng(),color:Math.floor(rng()*palette.length),
    };
  });

  // Fine needles form radial branches, separate from the bright animated ornaments.
  // Draw in three batches instead of thousands of individual canvas strokes.
  const needles=Array.from({length:10500},(_,i)=>{
    const level=Math.floor(rng()*19), base=.045+level*.047;
    const a=(i%13)*TAU/13+level*2.399963+(rng()-.5)*.36;
    const reach=(1-base)*(.16+.84*Math.sqrt(rng()));
    const y=Math.min(.99,base+(1-reach/Math.max(.01,1-base))*.092+(rng()-.5)*.035);
    const jitter=(rng()-.5)*.065*(1-base);
    return {x:Math.cos(a)*reach-Math.sin(a)*jitter,y,z:Math.sin(a)*reach+Math.cos(a)*jitter,size:.32+rng()*.85,phase:rng()*TAU};
  });

  function resize(w:number,h:number){
    width=Math.max(1,w);height=Math.max(1,h);compact=width<620;
    const ratio=Math.min(devicePixelRatio,compact?1.35:1.7);
    canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
    ctx!.setTransform(ratio,0,0,ratio,0,0);
  }

  function draw({seconds:t,ambient,pointerX,pointerY}:Frame){
    if(!ctx)return;
    ctx.clearRect(0,0,width,height);
    const unit=Math.min(height*.72,width*.70);
    const cx=width*.53+pointerX*15;
    const floor=height*.864+pointerY*8;
    const turn=ambient*.19+pointerX*.75,cosTurn=Math.cos(turn),sinTurn=Math.sin(turn);
    const project=([x,y,z]:Vector):Point=>{
      const seenX=x*cosTurn-z*sinTurn,seenZ=x*sinTurn+z*cosTurn;
      const perspective=3.6/(3.6-seenZ*.5);
      return [cx+seenX*unit*.53*perspective,floor-y*unit*perspective+seenZ*unit*.085];
    };
    const shine=(x:number,y:number,radius:number,index:number,opacity:number)=>{
      if(opacity<.016)return;
      ctx.globalAlpha=clamp(opacity);
      ctx.drawImage(sprites[index],x-radius,y-radius,radius*2,radius*2);
    };

    const reveal=ease(t,0,2.6);
    const portal=(.6+.40*reveal)*(1-ease(t,3.05,6));
    const bloom=ease(t,3.25,6.62);
    const burst=ease(t,8.4,10.4)*(1-ease(t,11.1,13.35));
    const spiral=ease(t,13.4,17.1);
    const heart=ease(t,17.2,19.8);
    const portalY=height*.46;
    const tunnel=ease(t,0.85,3.10);
    const ringTilt=.49+tunnel*.47;
    const inner=Math.min(width*.363,height*.335);

    ctx.globalCompositeOperation='lighter';
    const floorLight=ctx.createRadialGradient(cx,floor,3,cx,floor,unit*.55);
    floorLight.addColorStop(0,'#ed55b551');floorLight.addColorStop(.37,'#9d306833');floorLight.addColorStop(1,'#120b2000');
    ctx.globalAlpha=.25+bloom*.29;
    ctx.save();ctx.translate(cx,floor);ctx.scale(1,.32);ctx.translate(-cx,-floor);
    ctx.fillStyle=floorLight;ctx.fillRect(cx-unit,floor-unit,unit*2,unit*2);ctx.restore();

    for(const flake of flakes){
      const y=((flake.y+ambient*(.021+flake.speed*.038))%1.04)*height;
      const x=((flake.x+Math.sin(ambient*.31+flake.phase)*.025+1)%1)*width+pointerX*18*flake.z;
      const alpha=(.27+flake.z*.51)*(.65+.35*Math.sin(flake.phase+ambient*.92)**2);
      shine(x,y,1.25+flake.z*4.7,flake.z>.76?2:1,alpha);
      if(portal>.23&&flake.z>.78){
        ctx.globalAlpha=portal*.46;
        ctx.strokeStyle='#fc7bc3';ctx.lineWidth=.7;
        path(ctx,[[x,y],[x+(x-cx)*.13,y+(y-portalY)*.13]]);ctx.stroke();
      }
    }

    if(portal>.012){
      const radius=inner*(.86+reveal*.64);
      // Layered elliptical rails rotate into the camera before the gift opens.
      for(let k=0;k<38;k++){
        const angle=k*TAU/38+ambient*.22;
        const reach=radius*(1.24+((k*7)%11)*.063);
        const endAngle=angle+.30+((k*3)%5)*.045;
        const fade=portal*(.13+tunnel*.21);
        ctx.globalAlpha=fade;ctx.strokeStyle=k%5===0?'#ffd5ef':'#cc449a';ctx.lineWidth=k%5===0?1.3:.65;
        ctx.beginPath();ctx.moveTo(cx+Math.cos(angle)*reach,portalY+Math.sin(angle)*reach*ringTilt);
        ctx.bezierCurveTo(cx+Math.cos(endAngle)*reach*.85,portalY+Math.sin(endAngle)*reach*.65,cx+Math.cos(endAngle)*radius*.58,portalY+Math.sin(endAngle)*radius*.48,cx+Math.cos(endAngle)*radius*.14,portalY+Math.sin(endAngle)*radius*.10);ctx.stroke();
      }
      ctx.globalAlpha=portal*.92;
      for(let i=0;i<8;i++){
        const r=radius*(.59+i*.061);
        ctx.strokeStyle=i%3===0?'#ffe0f0':'#ef4fa9';
        ctx.lineWidth=i===7?2.4:.8;
        ctx.shadowColor='#ff4ec2';ctx.shadowBlur=i===7?17:6;
        ctx.beginPath();ctx.ellipse(cx,portalY,r,r*ringTilt,-.09,ambient*.21+i*.44,ambient*.21+i*.44+TAU*(i%2===0?.82:.54));ctx.stroke();
      }
      ctx.shadowBlur=0;
      for(let i=0;i<86;i++){
        const a=i*TAU/86+ambient*.13;
        const r=radius*(.93+.22*Math.sin(i*134.2)**2);
        shine(cx+Math.cos(a)*r,portalY+Math.sin(a)*r*ringTilt,i%11===0?13:4,i%5,portal*(i%11===0?.90:.61));
      }
      for(let i=0;i<22;i++){const a=i*TAU/22+ambient*.16;ctx.globalAlpha=portal*.65;ctx.strokeStyle='#ffafde';ctx.lineWidth=1.15;ctx.beginPath();ctx.ellipse(cx,portalY,radius*.96,radius*.96*ringTilt,-.09,a,a+.09);ctx.stroke();}
      const dx=Math.cos(ambient*.8)*radius*.26;
      const size=radius*.36;
      ctx.globalAlpha=portal*.86;
      ctx.lineWidth=1.5;
      polygon(ctx,[[cx,portalY-size],[cx+dx,portalY],[cx,portalY+size],[cx-size*.67,portalY]],'#c34e964e','#f790cc');
      polygon(ctx,[[cx,portalY-size],[cx+size*.67,portalY],[cx,portalY+size],[cx+dx,portalY]],'#61235898','#ffb3dc');
      shine(cx+dx,portalY,Math.max(7,radius*.19),2,portal*.95);
    }

    const open=ease(t,2.9,4.3);
    const giftOpacity=ease(t,1.25,2.5)*(1-ease(t,5.7,7.25));
    const gx=width*.205,gy=floor+height*.016,box=unit*.156;
    if(giftOpacity>.02){
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=giftOpacity;ctx.lineWidth=1;
      polygon(ctx,[[gx-box,gy-box*.8],[gx,gy-box*.50],[gx,gy+box*.24],[gx-box,gy-box*.09]],'#492239','#fb82c5');
      polygon(ctx,[[gx,gy-box*.50],[gx+box*.84,gy-box*.86],[gx+box*.84,gy-box*.11],[gx,gy+box*.24]],'#732947','#ee79b8');
      polygon(ctx,[[gx-box,gy-box*.8],[gx-box*.18,gy-box*1.14],[gx+box*.84,gy-box*.86],[gx,gy-box*.50]],'#ef86be','#ffe8f7');
      ctx.save();ctx.translate(gx+box*.78,gy-box*.92);ctx.rotate(-open*.77);
      polygon(ctx,[[-box*1.85,0],[-box*.82,-box*.36],[0,-box*.20],[-box*.91,box*.15]],'#a9497f','#fface0');
      ctx.restore();ctx.globalCompositeOperation='lighter';
      shine(gx,gy-box*.65,box*(.4+open*1.25),2,giftOpacity*(.4+open*.57));
    }

    if(bloom>.012){
      // Cached soft sprites fill the interior of the assembled fir without costly blur filters.
      if(bloom>.65&&burst<.9){for(let band=0;band<14;band++){
        const h=.045+band*.065,wide=(1-h)*unit*.48;
        const [sx,sy]=project([0,h,0]);
        ctx.globalAlpha=bloom*(1-burst)*(.11+.035*Math.sin(ambient*1.6+band));
        ctx.drawImage(aura,sx-wide,sy-unit*.08,wide*2,unit*.16);
      }}
      // Add fine radial boughs of light within the assembled tree, not extra particles on mobile.
      if(bloom>.75&&burst<.75){for(let tier=0;tier<7;tier++){const h=.10+tier*.125;const rad=.86*(1-h);for(let j=0;j<8;j++){const a=j*TAU/8+tier*.77;const p=project([Math.cos(a)*rad,h,Math.sin(a)*rad]);const q=project([Math.cos(a)*rad*.18,h+.1,Math.sin(a)*rad*.18]);ctx.globalAlpha=.12*(1-burst);ctx.strokeStyle='#ffd2ea';ctx.lineWidth=.65;path(ctx,[q,p]);ctx.stroke();}}}

      // Reveal the branch structure during assembly and fade it during the crystal burst.
      const branchFade=ease(t,4.2,6.7)*(1-burst);
      if(branchFade>.02){
        const n=compact?4200:needles.length;
        for(let color=0;color<3;color++){
          ctx.beginPath();
          for(let i=color;i<n;i+=3){
            const p=needles[i],z=p.x*sinTurn+p.z*cosTurn,x=p.x*cosTurn-p.z*sinTurn;
            const depth=3.6/(3.6-z*.5);
            const sx=cx+x*unit*.53*depth,sy=floor-p.y*unit*depth+z*unit*.085;
            const size=p.size*(compact?.9:1)*( .82+.18*Math.sin(ambient*2+p.phase));
            ctx.rect(sx,sy,size,size*1.5);
          }
          ctx.fillStyle=color===0?'#ffc0e0':color===1?'#ffefea':'#f887c6';
          ctx.globalAlpha=branchFade*(color===1?.72:.54);
          ctx.fill();
        }
      }
      const count=compact?1150:particles.length;
      for(let i=0;i<count;i++){
        const particle=particles[i];
        const arriving=ease(t,3.25+particle.launch,5.48+particle.launch*3);
        if(arriving<.015)continue;
        const strength=burst*(.44+particle.size*.73);
        const point=particle.point.map((value,axis)=>blend(value,particle.scatter[axis],clamp(strength))) as Vector;
        const [screenX,screenY]=project(point);
        const twist=Math.sin(particle.angle+arriving*TAU)*unit*.10*(1-arriving);
        const px=blend(gx,screenX,arriving)+twist,py=blend(gy,screenY,arriving)-Math.sin(arriving*Math.PI)*unit*.17;
        const opacity=(.45+particle.size*.53)*arriving*(.83+.17*Math.sin(ambient*2.4+particle.angle));
        const radius=(2.1+particle.size*7.1)*(1+point[2]*.15)*(compact?1.08:1);
        shine(px,py,radius,particle.color,opacity);
        if(i%9===0&&particle.size>.55&&burst<.25){shine(px,py,radius*1.85,2,opacity*.40*(1-burst));}
        if(i%13===0&&particle.size>.56&&burst>.05){
          ctx.globalAlpha=opacity*burst;
          const size=(3+particle.size*9)*(.5+burst);
          const angle=ambient*(.6+particle.size)+i*.71;
          ctx.save();ctx.translate(px,py);ctx.rotate(angle);
          polygon(ctx,[[0,-size], [size*.52,-size*.23], [size*.36,size*.8], [-size*.7,size*.15]],palette[particle.color], '#ffd9f3');
          ctx.globalAlpha=opacity*burst*.6;polygon(ctx,[[0,-size],[size*.36,size*.8],[-size*.7,size*.15]],'#ffe9f8');ctx.restore();
        }
      }
    }

    if(spiral>.008){
      const loops=4.35;
      const ribbon=(offset:number)=>{
        const points:Point[]=[];
        for(let i=0;i<=Math.ceil(300*spiral);i++){
          const h=Math.min(spiral,i/300);
          const rad=1.05*(1-h)+.055;
          const a=h*TAU*loops+offset;
          points.push(project([Math.cos(a)*rad,h,Math.sin(a)*rad]));
        }
        return points;
      };
      ctx.globalAlpha=.74;ctx.lineCap='round';ctx.lineJoin='round';
      const ribbonPoints=ribbon(1.07);
      ctx.strokeStyle='#ff62c43a';ctx.lineWidth=12;ctx.shadowColor='#ff83d3';ctx.shadowBlur=20;
      path(ctx,ribbonPoints);ctx.stroke();
      ctx.strokeStyle='#ff9ed69c';ctx.lineWidth=4;ctx.shadowBlur=12;
      path(ctx,ribbonPoints);ctx.stroke();
      ctx.shadowBlur=3;ctx.strokeStyle='#fff4e9';ctx.lineWidth=1.45;
      path(ctx,ribbonPoints);ctx.stroke();ctx.shadowBlur=0;
      for(let k=0;k<ribbonPoints.length;k+=3){const [rx,ry]=ribbonPoints[k];const pulse=.55+.45*Math.sin(k*.29-ambient*3.5)**2;shine(rx,ry,3.5+pulse*5,2,pulse*.68);}
      const tip=ribbonPoints.at(-1);if(tip)shine(tip[0],tip[1],unit*.045,2,.93);
      ctx.strokeStyle='#e194ee7e';ctx.lineWidth=.8;
      path(ctx,ribbon(1.24));ctx.stroke();
    }

    if(spiral>.99&&heart<.98){const [sx,sy]=project([0,1.05,0]);shine(sx,sy,unit*.075,2,1-heart);}
    if(heart>.009){
      const [hx,hy]=project([0,1.05,0]);
      const scale=unit*.0038*(1+.075*Math.sin(ambient*4.5));
      const points:Point[]=[];
      for(let i=0;i<=Math.ceil(125*heart);i++){
        const a=i/125*TAU;
        points.push([hx+16*Math.sin(a)**3*scale,hy-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*scale]);
      }
      shine(hx,hy,unit*.18,0,heart*.54);
      // Fine suspended stardust follows the heart outline as the pen draws it.
      const dustCount=compact?90:180;
      for(let i=0;i<dustCount;i++){
        const a=(i/dustCount)*TAU;
        if(a>heart*TAU)break;
        const drift=1+Math.sin(i*12.99+ambient*1.8)*.16;
        const x=hx+16*Math.sin(a)**3*scale*drift+Math.cos(i*7.3)*scale*1.2;
        const y=hy-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*scale*drift+Math.sin(i*5.1)*scale*1.2;
        shine(x,y,1.4+(i%7)*.32,i%4===0?2:1,(.48+(i%5)*.10)*heart);
      }
      ctx.globalAlpha=heart;ctx.strokeStyle='#ff80d3';ctx.lineWidth=4;
      ctx.shadowColor='#ff43be';ctx.shadowBlur=14;
      path(ctx,points);ctx.stroke();ctx.shadowBlur=0;
      ctx.lineWidth=1.3;ctx.strokeStyle='#fff0db';path(ctx,points);ctx.stroke();
      const end=points.at(-1);
      if(end)shine(end[0],end[1],9,2,heart);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  return {resize,draw};
}
