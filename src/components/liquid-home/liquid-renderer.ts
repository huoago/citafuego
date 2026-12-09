import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type LiquidFrame = { time:number; progress:number; explosion:number; x:number; y:number };
const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const span=(value:number,start:number,end:number)=>{
  const t=clamp((value-start)/(end-start));
  return t*t*(3-2*t);
};
const orange=0xfb4b1e;

function rounded(w:number,h:number,r:number) {
  const x=-w/2,y=-h/2,s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}

function extrusion(shape:T.Shape,depth=.08,bevel=.035) {
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:5,curveSegments:16,steps:1});
}

function flame() {
  const path=new T.Shape();
  path.moveTo(-.05,-1);
  path.bezierCurveTo(-1.48,-.97,-1.48,-.08,-.66,.58);
  path.bezierCurveTo(-.7,.16,-.43,.12,-.36,.49);
  path.bezierCurveTo(-.29,.86,.18,.98,.18,1.57);
  path.bezierCurveTo(.74,1.18,.85,.5,.64,.18);
  path.bezierCurveTo(.98,.31,1.02,.19,1.04,.18);
  path.bezierCurveTo(1.43,-.63,.72,-1,-.05,-1);
  return path;
}

function outlineRadii() {
  const boundary=flame().getPoints(32);
  return Array.from({length:512},(_,index)=>{
    const a=index/512*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
    let far=.5;
    for(let j=1;j<boundary.length;j++){
      const p=boundary[j-1],q=boundary[j],sx=q.x-p.x,sy=q.y-p.y;
      const determinant=dx*sy-dy*sx;
      if(Math.abs(determinant)<.00001)continue;
      const ray=(p.x*sy-p.y*sx)/determinant,segment=(p.x*dy-p.y*dx)/determinant;
      if(segment>=0&&segment<=1&&ray>far)far=ray;
    }
    return far;
  });
}

export function createLiquidScene(host:HTMLElement) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(38,1,.1,45);
  camera.position.set(0,.04,8.8);
  const generator=new T.PMREMGenerator(renderer), room=new RoomEnvironment();
  const reflection=generator.fromScene(room,.034,.1,40,{size:64});
  room.dispose();generator.dispose();
  scene.environment=reflection.texture;
  scene.add(new T.HemisphereLight(0xffffff,0xa2a9b3,2.1));
  const key=new T.DirectionalLight(0xffeedc,2.3);
  key.position.set(-3,4,5);scene.add(key);

  const group=new T.Group();
  scene.add(group);
  const chrome=new T.MeshStandardMaterial({color:0x424753,metalness:1,roughness:.095,envMapIntensity:1.42});
  const bright=new T.MeshStandardMaterial({color:0xc8cad0,metalness:1,roughness:.19,envMapIntensity:1.22});
  const almostWhite=new T.MeshStandardMaterial({color:0xeae8e3,metalness:.38,roughness:.25});
  const dark=new T.MeshStandardMaterial({color:0x1b2028,metalness:.63,roughness:.25});
  const ember=new T.MeshPhysicalMaterial({color:orange,metalness:.62,roughness:.16,emissive:0x8d1700,emissiveIntensity:.31,clearcoat:1});
  const add=(parent:T.Group,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  const fluidGeo=new T.SphereGeometry(1,64,46);
  const baseline=new Float32Array(fluidGeo.attributes.position.array);
  const spatial=new Float32Array(fluidGeo.attributes.position.count*2);
  const rays=outlineRadii();
  for(let i=0;i<fluidGeo.attributes.position.count;i++){const a=Math.atan2(baseline[i*3+1],baseline[i*3]);const l=((a+2*Math.PI)%(2*Math.PI))/(2*Math.PI)*512;const n=Math.floor(l);spatial[i*2]=T.MathUtils.lerp(rays[n],rays[(n+1)%512],l-n);spatial[i*2+1]=a; }
  const fluid=add(group,fluidGeo,chrome);
  fluidGeo.boundingSphere=new T.Sphere(new T.Vector3(),3);

  const flameMark=add(group,extrusion(flame(),.13,.048),ember);
  flameMark.scale.setScalar(.53);
  const ring=new T.Group();
  group.add(ring);
  add(ring,new T.TorusGeometry(.89,.041,10,80),bright);
  add(ring,new T.TorusGeometry(.69,.02,8,70),ember);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const marker=add(ring,new T.BoxGeometry(.03,.14,.035),i%3===0?ember:bright,Math.cos(a)*.79,Math.sin(a)*.79,.042);
    marker.rotation.z=a-Math.PI/2;
  }

  const plates=new T.Group();
  group.add(plates);
  add(plates,extrusion(rounded(4.62,2.80,.27),.13,.094),chrome,0,-.08,-.25);
  add(plates,extrusion(rounded(4.46,2.64,.23),.053,.045),bright,0,-.08,-.09);
  add(plates,extrusion(rounded(4.35,2.53,.20),.026,.024),almostWhite,0,-.08,.005);
  add(plates,extrusion(rounded(4.28,.23,.09),.028,.018),dark,0,1.015,.003);
  for(let i=0;i<3;i++) add(plates,new T.SphereGeometry(.032,9,8),i===0?ember:bright,-1.93+i*.115,1.015,.058);

  const cards=[
    { x:-1.31,y:-.11,dx:-.84,dy:.33,rz:.18,w:1.29,h:1.64 },
    { x:.12,y:.24,dx:.23,dy:1.02,rz:-.12,w:1.21,h:.89 },
    { x:1.40,y:.24,dx:.71,dy:.69,rz:-.17,w:1.10,h:.89 },
    { x:.76,y:-.64,dx:.61,dy:-.76,rz:.13,w:2.48,h:.56 },
  ].map((slot,index)=>{
    const card=new T.Group();
    group.add(card);
    add(card,extrusion(rounded(slot.w,slot.h,.10),.065,.025),index===0?dark:bright);
    add(card,extrusion(rounded(slot.w-.12,slot.h-.11,.075),.015,.01),index===0?chrome:almostWhite,0,0,.081);
    if(index===0){
      add(card,new T.TorusGeometry(.45,.025,10,56),bright,0,.19,.153);
      add(card,new T.TorusGeometry(.39,.011,8,48),dark,0,.19,.15);
      const icon=add(card,extrusion(flame(),.086,.04),ember,0,.20,.15);
      icon.scale.setScalar(.25);
      for(let i=0;i<2;i++)add(card,new T.BoxGeometry(.72-i*.19,.036,.024),bright,-.04-i*.1,-.39-i*.12,.14);
    }else if(index===1){
      for(let row=0;row<2;row++)for(let col=0;col<5;col++)
        add(card,new T.BoxGeometry(.10,.11,.023),row===1&&col===2?ember:bright,-.35+col*.175,.12-row*.20,.128);
    }else if(index===2){
      const hill=add(card,new T.IcosahedronGeometry(.29,0),bright,.08,-.035,.15);
      hill.scale.set(1.14,.52,.24);
      add(card,new T.SphereGeometry(.065,14,12),ember,-.24,.16,.14);
    }else{
      for(let i=0;i<4;i++)add(card,extrusion(rounded(.42,.14,.04),.022,.013),i===0?ember:bright,-.81+i*.53,0,.12);
    }
    return {card,...slot};
  });

  const droplets=Array.from({length:14},(_,i)=>{
    const drop=add(group,new T.SphereGeometry(.035+(i%5)*.014,12,9),i%6===0?ember:chrome);
    return {drop,i};
  });
  // A tapered, curved crown grows out of the mercury surface before assembly.
  const crestGeometry=new T.ConeGeometry(.14,1.05,9,10);
  const crestPosition=crestGeometry.attributes.position;
  for(let i=0;i<crestPosition.count;i++){
    const h=crestPosition.getY(i)+.525;
    crestPosition.setX(i,crestPosition.getX(i)+h*h*.24);
    crestPosition.setZ(i,crestPosition.getZ(i)+h*h*.13);
  }
  crestGeometry.computeVertexNormals();
  const crests=Array.from({length:26},(_,i)=>add(group,crestGeometry,i%7===0?bright:chrome));
  const shards=Array.from({length:16},(_,index)=>{
    const shard=add(group,new T.IcosahedronGeometry(.10+(index%4)*.027,0),index%6===0?bright:chrome);
    shard.scale.set(1.16,.52,.63);
    return shard;
  });

  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  host.appendChild(canvas);
  const resize=new ResizeObserver(()=>{
    const {width,height}=host.getBoundingClientRect();
    if(width<1||height<1)return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.position.z=camera.aspect<1.10?8.5:camera.aspect<1.40?7.15:6.5;
    camera.updateProjectionMatrix();
  });
  resize.observe(host);

  function draw({time,progress,explosion,x,y}:LiquidFrame){
    const gather=span(progress,0,.36), spikes=span(progress,.48,.63);
    const wave=span(progress,.035,.205)*(1-span(progress,.205,.365));
    const pool=span(progress,.235,.365)*(1-span(progress,.39,.55));
    const surge=span(progress,.40,.52)*(1-span(progress,.62,.79));
    const assembly=span(progress,.58,.97), eject=span(explosion,0,1);
    const reveal=span(progress,.68,.86), plateEnter=span(progress,.70,.99);
    const verts=fluidGeo.attributes.position;
    for(let i=0;i<verts.count;i++){
      const bx=baseline[i*3],by=baseline[i*3+1],bz=baseline[i*3+2];
      const radial=spatial[i*2],theta=spatial[i*2+1];
      const ripples=(Math.sin(bx*5.7+by*4.4+time*1.85)*.12+Math.cos(bz*7-by*6-time*1.25)*.055)*(1-assembly*.87);
      const surfaceWave=Math.sin(theta*3.0+time*1.25)*.06+Math.sin(theta*7.0-time*1.1)*.025;
      const edge=T.MathUtils.lerp(1,radial,spikes*(1-surge*.8))+surfaceWave*(1-assembly);
      const tail=1+wave*.32*(1-bx)*.5;
      // Rise as an asymmetric continuous wave instead of translating a sphere.
      const hump=Math.exp(-((bx-.48)**2/.16+bz*bz*.32));
      const crest=wave*hump*(.22+.78*Math.max(0,(by+1)*.5));
      const roll=wave*hump*Math.max(0,by)*.42;
      const down=by*(1-Math.max(pool*.80,surge*.72));
      verts.setXYZ(i,bx*edge*(1+ripples)*tail-roll,down*edge*(1+ripples)+crest*2.15,bz*(.52-spikes*.19)*(1+ripples));
    }
    verts.needsUpdate=true;fluidGeo.computeVertexNormals();
    const fluidShrink=1-assembly*.68;
    fluid.scale.set((1.89-gather*.62+pool*.38+surge*.23)*fluidShrink,(.37+gather*.81-wave*.38-surge*.30)*fluidShrink,1.15-assembly*.3);
    fluid.position.set(-assembly*1.30-eject*.65,-.51+gather*.23-wave*.18+surge*.18,assembly*.17);
    fluid.rotation.z=-.13*(1-assembly);
    fluid.visible=assembly<.985||eject>.12;
    flameMark.visible=reveal>.01&&assembly<.99;
    flameMark.position.set(-assembly*1.31,-.44+gather*.41,.29+reveal*.19);
    flameMark.scale.setScalar(Math.max(.001,reveal*(.40-assembly*.16)));
    const orbit=span(progress,.42,.64);
    ring.visible=orbit>.01&&assembly<.97;
    ring.position.set(-assembly*.68,.18*orbit,.19);
    ring.rotation.set(-.54+orbit*.34,progress*.46,time*.21);
    ring.scale.setScalar(Math.max(.001,orbit*(1.33-assembly*.74)));

    plates.visible=plateEnter>.002;
    plates.position.set(0,-eject*.10,-1.12+plateEnter*.98-eject*.46);
    plates.rotation.x=-.32*(1-plateEnter)+eject*.19;
    plates.scale.setScalar(Math.max(.001,plateEnter*(1-eject*.17)));

    for(let i=0;i<cards.length;i++){
      const {card,x:cx,y:cy,dx,dy,rz}=cards[i];
      const fly=span(progress,.57+i*.055,.83+i*.045);
      card.visible=fly>.001;
      card.position.set(cx*fly+dx*(1-fly+eject),cy*fly+dy*(1-fly+eject),.16-(1-fly)*1.1+eject*(.72+i*.11));
      card.rotation.set((1-fly)*.48+eject*.19,eject*(i%2===0?-.28:.24),rz*(1-fly+eject));
      card.scale.setScalar(Math.max(.001,fly));
    }
    for(const {drop,i} of droplets){
      const a=i*2.39996323+time*.24;
      const amount=.53+gather*.61+eject*.42;
      drop.visible=progress<.79||eject>.22;
      drop.position.set(Math.cos(a)*amount*(1+i%3*.28),Math.sin(a)*amount*.62-.43,Math.sin(i*4.1)*.45);
      drop.scale.setScalar(.33+gather*.77+eject*.30);
    }
    const crown=surge;
    crests.forEach((crest,i)=>{
      const a=i*2.399963+time*.08, r=.42+(i%5)*.19;
      const height=(1.12+(i%7)*.19)*crown;
      crest.visible=crown>.015;
      crest.position.set(Math.cos(a)*(r+height*.12),-.50+height*.42,Math.sin(a)*(r+height*.12)*.72);
      crest.rotation.set(Math.sin(a)*(.28+r*.46), -a, -Math.cos(a)*(.28+r*.56));
      crest.scale.set(.33+crown*.50,Math.max(.001,height),.33+crown*.50);
    });
    const breakApart=span(progress,.46,.64)*(1-span(progress,.68,.94));
    shards.forEach((shard,index)=>{
      const a=index*Math.PI/8+time*.22;
      const spread=breakApart+eject*.70;
      shard.visible=spread>.015;
      shard.position.set(Math.cos(a)*spread*(1.15+(index%5)*.30),Math.sin(a)*spread*(.66+(index%3)*.22),Math.sin(index*7.4)*spread*.90);
      shard.rotation.set(time*.67+index,Math.sin(a)*1.4,a);
      shard.scale.setScalar(.58+.66*spread);
    });
    group.rotation.set(-.14+Math.cos(time*.58)*.035+y*.24,-.26+Math.sin(time*.54)*.105+x*.38,-.05);
    group.position.y=Math.sin(time*.87)*.045;
    group.scale.setScalar(1+.12*(1-assembly)-.10*eject);
    renderer.render(scene,camera);
  }
  return {
    draw,
    dispose(){
      resize.disconnect();
      canvas.remove();
      const geometries=new Set<T.BufferGeometry>();
      const materials=new Set<T.Material>();
      scene.traverse(item=>{
        if(item instanceof T.Mesh){geometries.add(item.geometry);materials.add(item.material);}
      });
      geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());
      reflection.dispose();renderer.dispose();renderer.forceContextLoss();
    },
  };
}
