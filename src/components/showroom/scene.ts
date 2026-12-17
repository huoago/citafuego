import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {Design} from './models';

export function createScene(canvas:HTMLCanvasElement,d:Design,inspect:(n:number)=>void,fail:()=>void){
 const mobile=matchMedia('(max-width:760px)').matches;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.03,70),orbit=new OrbitControls(cam,canvas);
 const group=new T.Group(),leaf=new T.Group(),rim=new T.Group();
 scene.add(group);group.add(leaf,rim);
 orbit.enableDamping=true;orbit.minDistance=2;orbit.maxDistance=16;
 const fill=new T.HemisphereLight(0xfff6ec,0xb5c4fd,1.65),key=new T.DirectionalLight(0xffefd4,2),edge=new T.DirectionalLight(0xbbeaff,3);
 key.position.set(4,6,5);edge.position.set(-4,1,-3);scene.add(fill,key,edge);
 const metal=new T.MeshStandardMaterial({color:0xecbd77,roughness:.26,metalness:.55});
 const binding=new T.MeshStandardMaterial({color:d.color,roughness:.46});
 const paper=new T.MeshStandardMaterial({color:0xfff8ee,roughness:.88});
 const texture=new T.TextureLoader().load(d.url,()=>{if(!dead){canvas.dataset.ready='yes';dirty=true}},undefined,()=>{if(!dead)fail()});
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const ink=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
 const pieces:T.Mesh[]=[];
 function add(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,index=0,parent=group){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData.index=index;parent.add(m);pieces.push(m);return m;
 }
 const box=(w:number,h:number,t:number)=>new RoundedBoxGeometry(w,h,t,mobile?1:3,.045);
 const ring=(r:number,t:number)=>new T.TorusGeometry(r,t,10,mobile?48:90);
 const {kind}=d,mail=kind==='letter'||kind==='invitation',scroll=kind==='scroll',calendar=kind==='calendar',astro=kind==='orbit';
 const w=mail?2.24:2,h=2.81;
 const backing=add(box(w+.13,h+.14,.14),binding,0,0,-.145);
 const stack=add(box(w,h,.1),paper,0,0,-.02,1);
 const page=add(new T.PlaneGeometry(w,h,36,28),ink,w/2,0,0,2,leaf);
 const coords=page.geometry.attributes.position,base=coords.array.slice();
 const rollers:T.Mesh[]=[];
 const top=add(box(w+.06,.035,.03),metal,0,h/2+.033,.015,3,rim);
 if(mail){
  const flap=new T.Shape();flap.moveTo(-w/2,0);flap.lineTo(0,-.67);flap.lineTo(w/2,0);flap.closePath();
  add(new T.ExtrudeGeometry(flap,{depth:.022,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),new T.MeshStandardMaterial({color:new T.Color(d.color).multiplyScalar(1.45)}),0,.24,.124,3,rim);

  add(box(w,1.64,.036),binding,0,-.58,.09,3,rim);
  add(new T.CylinderGeometry(.2,.2,.07,48),metal,0,-.34,.19,3,rim).rotation.x=Math.PI/2;
  add(ring(.145,.012),binding,0,-.34,.24,3,rim);
  top.visible=false;
 }else if(scroll){
  for(const sign of [-1,1]){
   const roll=add(new T.CylinderGeometry(.093,.093,w+.36,32),metal,0,sign*h/2,.08,3,rim);
   roll.rotation.z=Math.PI/2;rollers.push(roll);
  }
  top.visible=false;
 }else if(astro){
  top.visible=false;
  for(const r of [1.68,1.79])add(ring(r,.016),metal,0,0,0,3,rim);
  for(let i=0;i<48;i++){
   const a=i*Math.PI/24;add(box(.015,i%4?.05:.14,.013),metal,1.734*Math.sin(a),1.734*Math.cos(a),0,3,rim).rotation.z=-a;
  }
 }else if(calendar||kind==='planner'){
  for(let i=-5;i<=5;i++){
   const loop=add(ring(.115,.023),metal,calendar?i*.17:-1,calendar?1.38:i*.24,-.026,3,rim);
   if(calendar)loop.rotation.y=Math.PI/2;else loop.rotation.x=Math.PI/2;
  }
  if(calendar)add(box(w+.12,.09,.95),binding,0,-1.48,-.44);
 }else{
  add(box(.14,h+.14,.3),binding,-1.045,0,-.06,3,rim);
  for(const y of [-1.14,-1.03,1.03,1.14])add(box(.15,.028,.311),metal,-1.045,y,-.06,3,rim);
 }
 const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,.01)),new T.LineBasicMaterial({color:0xffd999}));
 group.add(border);
 let dirty=true,dead=false,playing=false,opened=false,ghost=false,spread=0,angle=0,turn=false,frame=0,last=0,visible=true;
 const goal=new T.Vector3();let moving=true;
 function view(n:number){
  const dist=Math.max(6.35,5.35/cam.aspect);
  goal.set(...([[.4,.23,1],[0,0,1],[0,0,-1],[0,1,.05],[-.64,.3,1]] as [number,number,number][])[n]).setLength(dist);
  orbit.target.set(0,0,0);moving=true;group.rotation.y=0;
 }
 const resize=new ResizeObserver(()=>{
  const {clientWidth:x,clientHeight:y}=canvas;if(!x||!y)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.75));renderer.setSize(x,y,false);
  dirty=true;cam.aspect=x/y;cam.updateProjectionMatrix();view(0);
 });
 resize.observe(canvas);view(0);cam.position.copy(goal);
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting});observer.observe(canvas);
 orbit.addEventListener('change',()=>{dirty=true});
 orbit.addEventListener('start',()=>{moving=false});
 function draw(now:number){
  frame=requestAnimationFrame(draw);
  if(!visible||document.hidden||now-last<(mobile?31:15))return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const damp=1-Math.exp(-6*dt);
  if(moving){cam.position.lerp(goal,damp);if(cam.position.distanceTo(goal)<.005)moving=false}
  orbit.update();
  if(!dirty&&!moving&&!playing&&Math.abs(Number(opened)-spread)<.0001&&Math.abs(Number(turn)-angle)<.0001)return;
  dirty=false;
  if(playing)group.rotation.y+=dt*.48;
  spread+=((opened?1:0)-spread)*damp;angle+=((turn?1:0)-angle)*damp;
  backing.position.z=-.145-spread*.68;stack.position.z=-.02-spread*.22;
  leaf.position.set(-w/2,0,.044+spread*.32);
  leaf.rotation.y=-angle*2.82;
  group.position.x=angle*w*.45;
  if(calendar){leaf.position.set(-w/2,h/2,leaf.position.z);page.position.y=-h/2;leaf.rotation.y=0;leaf.rotation.x=-angle*2.85;group.position.y=-angle*h*.45;group.position.x=0}
  for(let i=0;i<coords.count;i++)coords.setZ(i,.24*Math.sin(Math.PI*angle)*Math.sin(Math.PI*(calendar?base[i*3+1]/h+.5:base[i*3]/w+.5)));
  coords.needsUpdate=true;
  rim.position.z=mail?spread*-.86:spread*.79;rim.position.y=mail?-spread*.56:0;
  if(astro)rim.rotation.z+=playing?dt*.22:0;
  if(scroll){
   const ratio=.6+.4*spread;
   for(const obj of [leaf,stack,backing])obj.scale.y=ratio;
   rollers.forEach((r,i)=>r.position.y=(i?1:-1)*h/2*ratio);
  }
  border.visible=spread>.1&&!turn;border.position.z=leaf.position.z+.015;
  renderer.render(scene,cam);
 }
 function pick(x:number,y:number){
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),cam);
  const hit=ray.intersectObjects(pieces,false).find(h=>h.object.visible);
  if(hit){inspect(hit.object.userData.index);goal.copy(cam.position).setLength(4.4);moving=true}
 }
 let startX=0,startY=0;
 canvas.onpointerdown=e=>{startX=e.clientX;startY=e.clientY};
 canvas.onpointerup=e=>{if(Math.hypot(e.clientX-startX,e.clientY-startY)<5){const b=canvas.getBoundingClientRect();pick((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)}};
 canvas.addEventListener('webglcontextlost',fail);
 frame=requestAnimationFrame(draw);
 return {
  pick,rotate:(a:number)=>{dirty=true;group.rotation.y+=a},zoom:(scale:number)=>{moving=false;cam.position.multiplyScalar(scale)},
  action(i:number){
   dirty=true;
   if(i===0)playing=!playing;
   if(i===1){opened=!opened;view(opened?4:0)}
   if(i===2){turn=!turn;opened=true;view(1);goal.multiplyScalar(1.5)}
   if(i===3||i===8){ghost=i===3?!ghost:false;for(const m of [binding,paper,ink]){m.transparent=ghost;m.opacity=ghost?.4:1;m.needsUpdate=true}}
   if(i>=4&&i<=7){view(i-3);opened=i===7;turn=false}
   if(i===8){playing=opened=turn=false;rim.rotation.z=0;view(0)}
   if(i===9||i===10){moving=false;cam.position.multiplyScalar(i===9?.82:1.22)}
  },
  dispose(){dead=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();orbit.dispose();canvas.removeEventListener('webglcontextlost',fail);canvas.onpointerdown=canvas.onpointerup=null;
   for(const obj of [...pieces,border])obj.geometry.dispose();
   for(const m of new Set(pieces.flatMap(p=>p.material)))m.dispose();border.material.dispose();texture.dispose();
   renderer.dispose()}
 };
}
