import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { signs } from '@/lib/immersive/zodiac';

export type InteractiveScene = 'wheel' | 'zodiac' | 'crystal' | 'book' | 'converter' | 'studio';
export type SceneValues = { selection: number; onHover: (value: number) => void; onOpen: (value: number) => void };
const bronze = () => new T.MeshStandardMaterial({ color: '#bf8750', metalness: .78, roughness: .35 });
const gold = () => new T.MeshStandardMaterial({ color: '#e4b468', metalness: .8, roughness: .32 });
const ceramic = (color: T.ColorRepresentation) => new T.MeshStandardMaterial({ color, metalness: .16, roughness: .37 });

function textTexture(text: string, color: string, font = 'bold 120px Georgia') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;ctx.fillStyle = color;ctx.textAlign = 'center';ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 132, 240);
  const texture = new T.CanvasTexture(canvas);texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
function place<G extends T.BufferGeometry, M extends T.Material>(parent: T.Group, geometry: G, material: M, x=0,y=0,z=0) {
  const mesh = new T.Mesh(geometry, material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function disc(parent: T.Group, radius: number, depth: number, material: T.Material, z: number) {
  const mesh = place(parent,new T.CylinderGeometry(radius,radius,depth,112),material,0,0,z);
  mesh.rotation.x = Math.PI/2;return mesh;
}
function rim(parent: T.Group, radius: number, thickness: number, material: T.Material, z: number) {
  return place(parent,new T.TorusGeometry(radius,thickness,12,104),material,0,0,z);
}
function box(parent: T.Group, width: number, height: number, depth: number, material: T.Material, x=0,y=0,z=0) {
  return place(parent,new T.BoxGeometry(width,height,depth),material,x,y,z);
}
function wheel(root: T.Group) {
  const metal = bronze(), light = gold(), face = ceramic('#c59561'), dark = ceramic('#8a5639');
  disc(root,2.15,.26,metal,0);
  disc(root,2.10,.09,face,.145);
  disc(root,1.46,.07,dark,.2);
  disc(root,1.15,.04,metal,.24);
  for (const [radius,thick,z] of [[2.16,.065,.15],[2.04,.022,.211],[1.48,.038,.222],[1.38,.018,.25],[1.16,.034,.26],[.96,.018,.27],[.52,.027,.3],[.36,.035,.33]]) rim(root,radius,thick,light,z);
  const signsMesh: T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  signs.forEach((sign,index)=>{
    const angle = (index / 12) * Math.PI*2 + Math.PI/2;
    const lineAngle = angle + Math.PI/12;
    const line = box(root,.024,.58,.043,light,Math.cos(lineAngle)*1.765,Math.sin(lineAngle)*1.765,.206);line.rotation.z=lineAngle-Math.PI/2;
    const x=Math.cos(angle)*1.753, y=Math.sin(angle)*1.753;
    const label = place(root,new T.PlaneGeometry(.56,.56),new T.MeshBasicMaterial({
      map:textTexture(sign[2], '#fff0bd','134px "DejaVu Sans", sans-serif'), transparent:true, depthWrite:false,
    }),x,y,.268);
    label.userData.sign=index;signsMesh.push(label);
  });
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2;
    discAt(Math.cos(a)*1.99,Math.sin(a)*1.99,i%6===0?.032:.012);
  }
  function discAt(x:number,y:number,r:number) { place(root,new T.SphereGeometry(r,8,5),light,x,y,.232); }
  const sun=new T.Shape();
  for(let i=0;i<32;i++){
    const a=i/32*Math.PI*2, r=i%2===0?.92:.45;
    if(i===0)sun.moveTo(Math.cos(a)*r,Math.sin(a)*r);else sun.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  sun.closePath();place(root,new T.ExtrudeGeometry(sun,{depth:.028,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1}),light,0,0,.273);
  disc(root,.35,.105,metal,.34);rim(root,.37,.025,light,.4);
  return signsMesh;
}
function crystal(root: T.Group) {
  const shape=new T.IcosahedronGeometry(1.53,0);
  const glass=new T.MeshPhysicalMaterial({color:'#d9eaeb',metalness:.04,roughness:.2,transparent:true,opacity:.72,clearcoat:1,ior:1.45,side:T.DoubleSide});
  place(root,shape,glass);
  root.add(new T.LineSegments(new T.EdgesGeometry(shape),new T.LineBasicMaterial({color:'#7ba4a8',transparent:true,opacity:.65})));
  const center=place(root,new T.OctahedronGeometry(.72),new T.MeshPhysicalMaterial({color:'#d3aa76',metalness:.62,roughness:.24,transparent:true,opacity:.83}));
  for(const tilt of [.2,1.1]){
    const ring=rim(root,1.9,.012,ceramic('#ba9c75'),0);ring.rotation.x=tilt;ring.rotation.y=.4;
  }
  return (t:number, x:number) => {center.rotation.y=t*.42;center.rotation.z=t*.24;center.scale.setScalar(1+Math.abs(x)*.17);};
}
function book(root: T.Group) {
  const cover=ceramic('#886044'), paper=ceramic('#fff2d8'), ink=ceramic('#91725f'), ribbon=ceramic('#b95e43'), bright=gold();
  box(root,3.02,2.5,.17,cover,0,0,-.14);
  box(root,.18,2.46,.23,bright,0,0,-.015);
  for(const side of [-1,1]) {
    box(root,1.36,2.32,.12,paper,side*.72,0,.005);
    for(let i=0;i<9;i++) box(root,1.08,.010,.006,ink,side*.74,.67-i*.158,.071);
    const face=place(root,new T.PlaneGeometry(.9,.6),new T.MeshBasicMaterial({map:textTexture(side===-1?'AGENDA':'MES', '#8a5839','94px Georgia'),transparent:true,depthWrite:false}),side*.73,.87,.081);
    face.scale.y=.7;
  }
  box(root,.12,.42,.02,ribbon,.68,-1.17,.047);
  const page=new T.Group();page.position.z=.12;root.add(page);
  box(page,1.39,2.31,.025,paper,.72,0);
  for(let i=0;i<8;i++)box(page,1.04,.012,.009,ink,.72,.63-i*.165,.018);
  const coverTop=new T.Group();coverTop.position.z=.21;root.add(coverTop);
  box(coverTop,1.48,2.46,.052,cover,.745,0);
  box(coverTop,1.15,.023,.02,bright,.74,.82,.034);box(coverTop,1.15,.023,.02,bright,.74,-.82,.034);
  place(coverTop,new T.PlaneGeometry(1.07,.73),new T.MeshBasicMaterial({map:textTexture('AGENDA','#f6d39a','94px Georgia'),transparent:true}),.73,0,.035);
  return (_:number, __:number, selection:number)=>{
    coverTop.rotation.y+=((selection===0?0:-2.93)-coverTop.rotation.y)*.095;
    page.rotation.y+=((selection===2?-2.78:0)-page.rotation.y)*.075;
  };
}
function converter(root: T.Group) {
  const body = ceramic('#b7cac5'), steel = new T.MeshStandardMaterial({color:'#bbd2cc',metalness:.65,roughness:.39}), black=ceramic('#344d4b');
  box(root,2.57,2.15,.43,steel);
  box(root,2.29,1.9,.046,body,0,0,.242);
  box(root,1.23,.88,.04,black,0,0,.282);
  const colors=['#f5aaa0','#f9deb0','#8dd8d6'];
  const letters=['IMG','PDF','TXT'].map((name,i)=>place(root,new T.PlaneGeometry(1.07,.7),new T.MeshBasicMaterial({map:textTexture(name,colors[i], 'bold 106px sans-serif'),transparent:true}),0,0,.307+i*.003));
  const elements=colors.map((color,i)=>box(root,.65,.34,.135,ceramic(color),-.77+i*.77,-.71,.29));
  const lid=new T.Group();lid.position.y=1.1;root.add(lid);
  box(lid,2.56,.20,.48,steel);
  [-1,1].forEach(i=>box(root,.11,1.72,.22,black,i*1.34,0,.01));
  return (_:number,x:number,selection:number)=> {
    letters.forEach((letter,i)=>{letter.visible=i===selection%3;});
    elements.forEach((element,i)=>{element.position.z+=((i===selection?.49:.29)-element.position.z)*.09;});
    lid.rotation.x+=((-Math.abs(x)*.62)-lid.rotation.x)*.08;
  };
}
function studio(root:T.Group){
  const frame=ceramic('#a57972'), white=ceramic('#fff4e5');
  box(root,2.85,2.13,.1,frame);box(root,2.67,1.95,.04,white,0,0,.07);
  const inks=['#d7a6a6','#f0b28b','#a6bcac'].map(ceramic);
  const canvas=new T.Group();root.add(canvas);canvas.position.z=.13;
  const artwork=[
    place(canvas,new T.TorusGeometry(.48,.23,22,72),inks[0],-.23,.1,.3),
    place(canvas,new T.IcosahedronGeometry(.54,1),inks[1],.37,-.29,.35),
    place(canvas,new T.SphereGeometry(.37,20,20),inks[2],.58,.38,.36),
  ];
  const rails=new T.Group();root.add(rails);rails.position.set(1.58,0,.38);
  box(rails,.37,1.82,.09,ceramic('#bc999f'));
  for(let i=0;i<4;i++)place(rails,new T.SphereGeometry(.082,18,16),inks[i%3],0,.55-i*.36,.072);
  return (t:number,x:number,selection:number)=>{
    canvas.rotation.z+=((selection*.37+x*.3)-canvas.rotation.z)*.08;
    artwork.forEach((shape,i)=>{shape.rotation.x=t*.23+i;shape.position.z=.35+Math.sin(t*.85+i)*.1;});
  };
}

export function createScene(container: HTMLElement, kind: InteractiveScene, values: SceneValues) {
  const scene=new T.Scene(), renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const wheeled=kind==='wheel'||kind==='zodiac';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=wheeled?.87:1.15;
  const camera=new T.PerspectiveCamera(36,1,.1,55);camera.position.set(0,0,9.3);
  const envGenerator=new T.PMREMGenerator(renderer), room=new RoomEnvironment();
  const environment=envGenerator.fromScene(room,.04,.1,60,{size:64});scene.environment=environment.texture;room.dispose();envGenerator.dispose();
  scene.add(new T.HemisphereLight('#fff6eb','#aa7470',1.7));
  const light = new T.DirectionalLight('#fff8ef',2.4);light.position.set(-3,5,6);scene.add(light);
  const fill = new T.DirectionalLight('#ffe2a5',.9);fill.position.set(5,-3,4);scene.add(fill);
  const pivot=new T.Group(), root=new T.Group();scene.add(pivot);pivot.add(root);
  const markers=wheeled?wheel(root):[];
  const evolve=kind==='crystal'?crystal(root):kind==='book'?book(root):kind==='converter'?converter(root):kind==='studio'?studio(root):undefined;
  if(!wheeled) camera.position.z=8;
  const dotsGeometry=new T.BufferGeometry(), points=[];
  for(let i=0;i<70;i++){
    const a=i*2.39996323, r=1.7+(i%12)*.175;
    points.push(Math.cos(a)*r, Math.sin(a)*r, (i%11)*.14-1.1);
  }
  dotsGeometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const dots = new T.Points(dotsGeometry,new T.PointsMaterial({color:kind==='crystal'?'#92b1ad':'#b5834f',size:.031,transparent:true,opacity:.56}));
  scene.add(dots);
  const canvas=renderer.domElement;canvas.className='immersiveCanvas';canvas.setAttribute('aria-hidden','true');container.appendChild(canvas);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=new T.Vector2(), ray=new T.Raycaster();
  let x=0,y=0,angle=0,drag=false,previousX=0,delta=0,active=true,frame=0,selected=-1,disposed=false;
  const resize = new ResizeObserver(() => {
    const {width,height}=container.getBoundingClientRect();
    camera.aspect=Math.max(1,width)/Math.max(1,height);camera.updateProjectionMatrix();
    renderer.setSize(Math.max(1,width),Math.max(1,height));
  });
  resize.observe(container);
  function target(event:PointerEvent) {
    if(kind!=='zodiac')return -1;
    const bounds=canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left)/bounds.width*2-1, -((event.clientY-bounds.top)/bounds.height*2-1));
    ray.setFromCamera(pointer,camera);
    return ray.intersectObjects(markers,false)[0]?.object.userData.sign??-1;
  }
  const onMove=(ev:PointerEvent)=>{
    const bounds=canvas.getBoundingClientRect();
    x=(ev.clientX-bounds.left)/bounds.width-.5;y=(ev.clientY-bounds.top)/bounds.height-.5;
    if(drag){
      const step=ev.clientX-previousX;
      delta+=Math.abs(step);angle+=step*.013;previousX=ev.clientX;
    }else if(kind==='zodiac'){
      const next=target(ev);
      if(next!==selected){selected=next;values.onHover(next);}
      canvas.style.cursor=next>=0?'pointer':'grab';
    }
  };
  const onDown=(ev:PointerEvent)=>{
    if(kind!=='zodiac'&&kind!=='book'&&kind!=='wheel')return;
    canvas.setPointerCapture(ev.pointerId);drag=true;previousX=ev.clientX;delta=0;canvas.style.cursor='grabbing';
  };
  const onUp=(ev:PointerEvent)=>{
    if(!drag)return;
    drag=false;canvas.style.cursor='grab';
    const sign=delta<6?target(ev):-1;
    if(sign>=0)values.onOpen(sign);
  };
  const onLeave=()=>{x=0;y=0;selected=-1;values.onHover(-1);};
  canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerdown',onDown);
  canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);canvas.addEventListener('pointerleave',onLeave);
  const start=performance.now();
  let lastDraw=0;
  function draw(now:number){
    if(disposed||!active)return;
    frame=requestAnimationFrame(draw);
    if(now-lastDraw<29)return;
    lastDraw=now;
    const t=motion.matches?0:(now-start)/1000;
    const tilt=wheeled?.13:.42;
    pivot.rotation.x+=(tilt+y*.54-pivot.rotation.x)*.068;
    pivot.rotation.y+=((wheeled?-.21:-.40)+x*.67+(kind==='book'?angle*.4:0)-pivot.rotation.y)*.07;
    root.rotation.z=wheeled?angle+(kind==='wheel'?t*.088:0):Math.sin(t*.75)*.05;
    pivot.position.y=Math.sin(t*.97)*.07;
    dots.rotation.z=t*.035;
    const highlight=kind==='zodiac'?(selected>=0?selected:values.selection):-1;
    markers.forEach((marker,i)=>{marker.material.color.set(i===highlight?'#ffffff':'#fae4b2');marker.scale.setScalar(i===highlight?1.23:1);});
    evolve?.(t,x,values.selection);
    renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(draw);
  return {
    setVisible(visible:boolean) {if(active===visible)return;active=visible;if(visible)frame=requestAnimationFrame(draw);else cancelAnimationFrame(frame);},
    dispose() {
      disposed=true;cancelAnimationFrame(frame);resize.disconnect();canvas.remove();
      scene.traverse(node=>{
        if(node instanceof T.Mesh||node instanceof T.LineSegments||node instanceof T.Points){
          node.geometry.dispose();
          for(const material of (Array.isArray(node.material)?node.material:[node.material])){
            if('map' in material && material.map instanceof T.Texture)material.map.dispose();
            material.dispose();
          }
        }
      });
      environment.dispose();renderer.dispose();renderer.forceContextLoss();
    },
  };
}
