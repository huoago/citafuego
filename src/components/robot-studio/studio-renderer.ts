import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type StudioMode='hero'|'automation'|'creative'|'review'|'team'|'custom'|'rooms'|'whiteboard'|'desk'|'cta';
export type StudioSettings={mode:StudioMode;color:string;eyes:'calm'|'happy'|'focus';finish:'gloss'|'matte'|'jelly';approved:boolean;room:number};
export const studioColors=['#ff8c20','#e4e8ef','#25272e','#2d8dff','#f04449','#9757f6'];

export function mountStudio(host:HTMLElement,read:()=>StudioSettings){
  const renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#f6f6f5');
  const camera=new THREE.PerspectiveCamera(37,1,.1,100);
  const pmrem=new THREE.PMREMGenerator(renderer), environment=new RoomEnvironment();
  const env=pmrem.fromScene(environment,.04);scene.environment=env.texture;environment.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0x8d91a0,2.3));
  const key=new THREE.DirectionalLight(0xfff3e3,3.4);key.position.set(-4,7,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0xc2ddff,2.1);rim.position.set(6,3,-5);scene.add(rim);
  const box=new RoundedBoxGeometry(1,1,1,4,.19);
  const sphere=new THREE.SphereGeometry(1,24,16);
  const baseMat=new THREE.MeshStandardMaterial({color:0xf9f9f8,roughness:.68});
  const faceMat=new THREE.MeshPhysicalMaterial({color:0x080b13,metalness:.35,roughness:.13,clearcoat:1});
  const deskMat=new THREE.MeshStandardMaterial({color:0xf4f3f0,roughness:.43});
  const glow=new THREE.MeshBasicMaterial({color:0x9cf0ff});
  const green=new THREE.MeshBasicMaterial({color:0x36aa77});
  const black=new THREE.MeshStandardMaterial({color:0x22262e,roughness:.45});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,24),baseMat);floor.rotation.x=-Math.PI/2;floor.position.z=7;scene.add(floor);
  const shadowTex=(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(22,26,38,.24)');g.addColorStop(1,'rgba(22,26,38,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(canvas)})();
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
  const shadowGeo=new THREE.PlaneGeometry(1.75,1.35);
  function part(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
  }
  const robots=studioColors.map(color=>{
    const root=new THREE.Group();scene.add(root);
    const shade=new THREE.MeshPhysicalMaterial({color,roughness:.19,metalness:.15,clearcoat:1,clearcoatRoughness:.13,transmission:0,thickness:.6,ior:1.35});
    const body=new THREE.Group();root.add(body);
    part(root,shadowGeo,shadowMat,0,.012,0,1,1,1).rotation.x=-Math.PI/2;
    part(body,box,shade,0,.58,0,.78,.81,.62);
    part(body,box,shade,-.23,.16,.09,.27,.31,.45);part(body,box,shade,.23,.16,.09,.27,.31,.45);
    const head=new THREE.Group();head.position.y=1.18;body.add(head);
    part(head,box,shade,0,0,0,1.13,.83,.79);
    part(head,box,faceMat,0,0,.395,.89,.61,.12);
    const eyes=[-.22,.22].map(x=>part(head,box,glow,x,.035,.47,.105,.19,.035));
    const arms=[-1,1].map(side=>{const arm=new THREE.Group();arm.position.set(side*.48,.77,0);body.add(arm);part(arm,box,shade,0,-.17,0,.25,.48,.29);part(arm,sphere,shade,0,-.39,.025,.12,.12,.12);return arm;});
    return {root,body,head,eyes,arms,shade};
  });
  const desks=new THREE.Group();scene.add(desks);
  function desk(x:number,z:number){const g=new THREE.Group();g.position.set(x,0,z);desks.add(g);part(g,box,deskMat,0,.7,0,1.35,.12,.76);for(const dx of [-.53,.53])part(g,box,deskMat,dx,.35,0,.09,.7,.56);
    part(g,box,black,0,1.11,-.1,.75,.43,.08);part(g,box,deskMat,0,.92,-.1,.12,.3,.09);part(g,box,glow,0,1.11,-.049,.59,.29,.014);return g;}
  const desksList=[desk(-2.2,.2),desk(0,.2),desk(2.2,.2)];
  const keyboard=new THREE.Group();desksList[1].add(keyboard);keyboard.position.set(0,.782,.2);
  part(keyboard,box,black,0,0,0,.56,.035,.18);
  for(let row=0;row<3;row++)for(let col=0;col<10;col++)part(keyboard,box,deskMat,(col-4.5)*.05,.025,(row-1)*.048,.037,.015,.034);
  const screenCards=new THREE.Group();scene.add(screenCards);
  for(let i=0;i<3;i++){const card=new THREE.Group();screenCards.add(card);card.position.set(-.92+i*.92,1.86+i%2*.25,-.28);part(card,box,new THREE.MeshPhysicalMaterial({color:0xf5f7ff,roughness:.19,transparent:true,opacity:.86,clearcoat:1}),0,0,0,.78,.46,.045);part(card,box,black,-.11,.125,.03,.44,.036,.01);for(let r=0;r<3;r++)part(card,box,i===1?green:glow,-.05,-.025-r*.075,.031,.53-r*.10,.025,.012);}
  const ticks:THREE.Mesh[]=[];
  const board=new THREE.Group();scene.add(board);board.position.set(0,0,-.9);
  part(board,box,deskMat,0,1.55,0,2.5,1.6,.16);
  for(let i=0;i<4;i++){part(board,box,black,.28,2.06-i*.32,.09,1.38,.055,.025);const tick=part(board,box,green,-.73,2.06-i*.32,.1,.19,.12,.05);tick.rotation.z=.55;ticks.push(tick);}
  for(const x of [-.9,.9])part(board,box,black,x,.43,0,.07,.85,.13);
  const rooms=new THREE.Group();scene.add(rooms);
  const roomMaterials=studioColors.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.55,transparent:true,opacity:.19}));
  for(let i=0;i<6;i++){const x=(i%3-1)*2.65,z=Math.floor(i/3)*2.5-1.25;part(rooms,box,roomMaterials[i],x,.035,z,2.35,.08,2.18);part(rooms,box,deskMat,x,.09,z-1,.9,.09,.09);}
  part(rooms,box,deskMat,0,.05,0,5.6,.07,.12);
  const count=700,positions=new Float32Array(count*3);
  let seed=1234;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count;i++){const a=random()*Math.PI*2,r=1.5+random()*13;positions[i*3]=Math.cos(a)*r;positions[i*3+1]=1+Math.abs(Math.sin(a)*r);positions[i*3+2]=-random()*58;}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xe1eaff,size:.06,sizeAttenuation:true,transparent:true,opacity:.85}));scene.add(stars);
  const pointer=new THREE.Vector2(),target=new THREE.Vector3(),look=new THREE.Vector3(0,1,0);
  let frame=0,last=0,t=0,visible=false,dead=false;const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function move(e:PointerEvent){if(e.pointerType!=='mouse')return;const b=host.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5);}
  function leave(){pointer.set(0,0);}
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);
  const palette=new THREE.Color(),bg=new THREE.Color();
  function draw(now:number){
    if(dead||!visible)return;frame=requestAnimationFrame(draw);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!motion.matches)t+=dt;
    const s=read(),m=s.mode,wide=m==='hero'||m==='team',iso=m==='rooms',hero=m==='hero',custom=m==='custom',pair=m==='review'||m==='cta',boardMode=m==='whiteboard';
    const active=wide||iso?[0,1,2,3,4,5]:pair?[1,3]:custom?[0]:m==='creative'?[4,2]:m==='desk'?[4]:[0];
    const fit=Math.max(1,1.26/camera.aspect);
    const tx=iso?5.9:0,ty=iso?8.3:wide?2.7:2.1,tz=(iso?8.1:wide?10.9:5.8)*fit;
    target.set(tx+pointer.x*.42,ty+pointer.y*.24,tz);camera.position.lerp(target,motion.matches?1:.075);
    look.lerp(new THREE.Vector3(0,iso?0:.92,0),.1);camera.lookAt(look);
    (scene.background as THREE.Color).lerp(bg.set(hero?0x101528:0xf6f6f5),.09);
    stars.visible=hero;floor.visible=true;rooms.visible=iso;board.visible=boardMode;
    desks.visible=hero||m==='automation'||m==='creative'||m==='desk';desksList.forEach((d,i)=>{d.visible=hero||i===1;});
    screenCards.visible=m==='automation'||m==='creative'||m==='desk';
    screenCards.children.forEach((card,i)=>{card.position.y=1.86+i%2*.25+(motion.matches?0:Math.sin(t*1.3+i)*.06);card.rotation.y=motion.matches?0:Math.sin(t*.8+i)*.08;});
    ticks.forEach((tick,i)=>{tick.visible=motion.matches||Math.floor(t/1.3)%6>=i;});
    if(hero&&!motion.matches){for(let i=0;i<count;i++){positions[i*3+2]+=dt*6;if(positions[i*3+2]>8)positions[i*3+2]-=66;}starGeo.attributes.position.needsUpdate=true;}
    robots.forEach((robot,i)=>{
      const index=active.indexOf(i);robot.root.visible=index>=0;
      if(index<0)return;
      let x=(index-(active.length-1)/2)*(wide?1.42:pair?1.9:1.65),z=hero?1.18:0;
      if(iso){x=(index%3-1)*2.65;z=Math.floor(index/3)*2.5-1.25;}
      if(boardMode){x=1.6;z=.3;}
      if(m==='automation'||m==='desk'){x=.85;z=.48;}
      robot.root.position.lerp(new THREE.Vector3(x,0,z),motion.matches?1:.13);
      const scale=iso?.76:custom?1.22:1;
      robot.root.scale.lerp(new THREE.Vector3(scale,scale,scale),.12);
      robot.root.rotation.y=motion.matches?0:Math.sin(t*.72+i)*.08+pointer.x*.22+(custom?-.13:0);
      robot.body.position.y=motion.matches?0:Math.sin(t*1.65+i*.8)*.035+.04;
      robot.head.rotation.x=!motion.matches&&m==='review'&&s.approved?Math.sin(t*5)*.14:0;
      robot.head.rotation.y=motion.matches?0:Math.sin(t*.85+i)*.08;
      robot.arms[0].rotation.z=-.17;
      robot.arms[0].rotation.x=!motion.matches&&(m==='automation'||m==='desk')?-.5+Math.sin(t*8+i)*.17:0;
      robot.arms[1].rotation.x=!motion.matches&&(m==='automation'||m==='desk')?-.7+Math.cos(t*8+i)*.17:0;
      robot.arms[1].rotation.z=motion.matches?.17:(m==='automation'||m==='desk'?.52+Math.sin(t*7)*.12:m==='review'&&s.approved?1.5+Math.sin(t*5)*.23:boardMode?1.2+Math.sin(t*1.5)*.28:hero&&i%2===1?1.6+Math.sin(t*3+i)*.25:.23+Math.sin(t*2+i)*.19);
      const blink=!motion.matches&&Math.sin(t*.82+i*1.3)>.992;
      robot.eyes.forEach((eye,j)=>{eye.scale.y=blink?.025:custom&&s.eyes==='happy'?.075:custom&&s.eyes==='focus'?.12:.19;eye.rotation.z=custom&&s.eyes==='happy'?(j===0?-.25:.25):0;});
      const color=custom?s.color:studioColors[i];robot.shade.color.lerp(palette.set(color),.18);
      const finish=custom?s.finish:'gloss';robot.shade.roughness=finish==='matte'?.7:finish==='jelly'?.1:.19;
      robot.shade.clearcoat=finish==='matte'?0:1;robot.shade.transmission=finish==='jelly'?.55:0;
      robot.shade.metalness=finish==='jelly'?0:.15;
      robot.shade.emissive.set(iso&&s.room===i?studioColors[i]:0x000000);robot.shade.emissiveIntensity=.28;
    });
    renderer.render(scene,camera);
  }
  camera.position.set(0,2.7,10.9);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;cancelAnimationFrame(frame);if(visible){last=performance.now();frame=requestAnimationFrame(draw);}});observer.observe(host);
  return ()=>{dead=true;cancelAnimationFrame(frame);observer.disconnect();ro.disconnect();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);
    const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>();
    scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){geometries.add(o.geometry);const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>materials.add(m));}});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());shadowTex.dispose();env.dispose();renderer.dispose();renderer.domElement.remove();};
}
