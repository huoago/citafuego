import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type StudioMode='hero'|'automation'|'creative'|'review'|'team'|'custom'|'rooms'|'whiteboard'|'desk'|'cta';
export type StudioAppearance={color:string;eyes:'calm'|'happy'|'focus';finish:'gloss'|'matte'|'jelly'};
export type StudioSettings=StudioAppearance & {mode:StudioMode;approved:boolean;room:number;customIndex?:number;appearances?:StudioAppearance[]};
export const studioColors=['#ff8c20','#e4e8ef','#25272e','#2d8dff','#f04449','#9757f6'];

export function mountStudio(host:HTMLElement,read:()=>StudioSettings,onRoom?:(index:number)=>void,onReady?:()=>void){
  const renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const adapter=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
  const software=/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(adapter);
  const maxRatio=software?.5:Math.min(devicePixelRatio,1.5);
  let renderRatio=maxRatio;
  renderer.setPixelRatio(renderRatio);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#f6f6f5');
  const camera=new THREE.PerspectiveCamera(37,1,.1,100);
  const pmrem=new THREE.PMREMGenerator(renderer), environment=new RoomEnvironment();
  const env=pmrem.fromScene(environment,.035,.1,30,{size:software?64:128});scene.environment=env.texture;environment.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0xaab1bd,1.2));
  const key=new THREE.DirectionalLight(0xfff3e3,2.6);key.position.set(-4,7,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0xffffff,.95);fill.position.set(2,4,6);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xc2ddff,2.1);rim.position.set(6,3,-5);scene.add(rim);
  const box=new RoundedBoxGeometry(1,1,1,software?1:5,.20);
  const headShape=new RoundedBoxGeometry(1,1,1,software?2:7,.31);
  const capsule=new THREE.CapsuleGeometry(.5,.38,software?3:6,software?8:16);
  // Brand flame: a closed, inflated Bézier silhouette, not a robot helmet.
  // The same outline is used in the lightweight SVG fallback.
  function flameGeometry(){
    const outline=new THREE.Shape();
    outline.moveTo(0,-.47);
    outline.bezierCurveTo(-.42,-.47,-.62,-.24,-.55,.06);
    outline.bezierCurveTo(-.51,.25,-.36,.39,-.18,.52);
    outline.bezierCurveTo(-.23,.35,-.26,.27,-.17,.30);
    outline.bezierCurveTo(.08,.45,.22,.62,.10,.86);
    outline.bezierCurveTo(.45,.71,.48,.49,.37,.34);
    outline.bezierCurveTo(.27,.18,.40,.13,.47,.27);
    outline.bezierCurveTo(.64,.10,.65,-.12,.49,-.32);
    outline.bezierCurveTo(.36,-.44,.18,-.47,0,-.47);
    const steps=software?36:80, rings=software?14:30;
    let contour=outline.getSpacedPoints(steps).slice(0,-1);
    if(THREE.ShapeUtils.isClockWise(contour))contour=contour.reverse();
    const pos:number[]=[],idx:number[]=[];
    for(let j=0;j<=rings;j++){
      const angle=j/rings*Math.PI,r=Math.max(.001,Math.sin(angle)),z=.45*Math.cos(angle);
      for(const p of contour)pos.push(p.x*r,-.08+(p.y+.08)*r,z);
    }
    for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){
      const a=j*steps+i,b=j*steps+(i+1)%steps,c=a+steps,d=b+steps;
      idx.push(a,c,d,a,d,b);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
  }
  const flameHead=flameGeometry();
  const sphere=new THREE.SphereGeometry(1,software?12:24,software?8:16);
  const baseMat=new THREE.MeshStandardMaterial({color:0xf9f9f8,roughness:.68});
  const faceMat=new THREE.MeshPhysicalMaterial({color:0x08070b,metalness:.03,roughness:.22,clearcoat:1});
  const eyeWhite=new THREE.MeshBasicMaterial({color:0xffffff});
  const blush=new THREE.MeshStandardMaterial({color:0xff86a4,roughness:.65});
  const tongue=new THREE.MeshStandardMaterial({color:0xf16d83,roughness:.48});
  const deskMat=new THREE.MeshStandardMaterial({color:0xf4f3f0,roughness:.43});
  const glow=new THREE.MeshBasicMaterial({color:0x75eaff});
  const green=new THREE.MeshBasicMaterial({color:0x36aa77});
  const black=new THREE.MeshStandardMaterial({color:0x22262e,roughness:.45});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,24),baseMat);floor.rotation.x=-Math.PI/2;floor.position.z=7;scene.add(floor);
  const shadowTex=(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(22,26,38,.24)');g.addColorStop(1,'rgba(22,26,38,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(canvas)})();
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
  const shadowGeo=new THREE.PlaneGeometry(1.75,1.35);
  function part(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
  }
  // Batch static meshes within each independently animated joint. Keep interactive eyes,
  // room targets and keyboard instances separate. No change to world-space geometry.
  function batch(parent:THREE.Object3D,excluded=new Set<THREE.Object3D>()){
    const groups=new Map<THREE.Material,THREE.Mesh[]>();
    for(const child of parent.children){
      if(!(child instanceof THREE.Mesh)||child instanceof THREE.InstancedMesh||excluded.has(child)||Array.isArray(child.material))continue;
      const members=groups.get(child.material)??[];members.push(child);groups.set(child.material,members);
    }
    for(const [material,members] of groups){
      if(members.length<2)continue;
      const clones=members.map(mesh=>{
        mesh.updateMatrix();
        const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrix);
        return geometry;
      });
      const merged=mergeGeometries(clones,false);clones.forEach(g=>g.dispose());
      if(!merged)continue;
      members.forEach(mesh=>parent.remove(mesh));
      parent.add(new THREE.Mesh(merged,material));
    }
  }
  const robots=studioColors.map(color=>{
    const root=new THREE.Group();scene.add(root);
    const shade=new THREE.MeshPhysicalMaterial({color,roughness:.13,metalness:.42,clearcoat:1,clearcoatRoughness:.055,transmission:0,thickness:.6,ior:1.35});
    const trim=new THREE.MeshPhysicalMaterial({color,roughness:.12,metalness:.74,clearcoat:1});
    const body=new THREE.Group();root.add(body);
    part(root,shadowGeo,shadowMat,0,.012,0,1,1,1).rotation.x=-Math.PI/2;
    part(body,sphere,shade,0,.56,0,.35,.39,.30);
    for(const side of [-1,1]){
      part(body,capsule,shade,side*.19,.24,0,.20,.23,.24);
      part(body,sphere,shade,side*.20,.115,.09,.25,.135,.31);
    }
    const head=new THREE.Group();head.position.y=1.13;body.add(head);
    part(head,flameHead,shade,0,0,0,1,1,1);
    const eyes=[-.215,.215].map(x=>{
      const eye=new THREE.Group();eye.position.set(x,-.065,.402);eye.scale.set(.17,.21,1);head.add(eye);
      part(eye,sphere,faceMat,0,0,0,.52,.54,.054);
      part(eye,sphere,eyeWhite,-.15,.18,.049,.15,.13,.014);
      part(eye,sphere,eyeWhite,.18,-.20,.048,.065,.07,.009);
      return eye;
    });
    for(const side of [-1,1])part(head,sphere,blush,side*.305,-.205,.342,.085,.038,.022).rotation.y=side*.37;
    // A rounded open smile, with a small tongue, mounted outside the cheek surface.
    part(head,sphere,faceMat,0,-.235,.414,.126,.087,.034);
    part(head,sphere,tongue,0,-.264,.446,.075,.038,.012);
    const arms=[-1,1].map(side=>{
      const arm=new THREE.Group();arm.position.set(side*.31,.67,0);body.add(arm);
      part(arm,sphere,shade,0,-.065,0,.12,.15,.12);
      part(arm,capsule,shade,0,-.19,.015,.19,.24,.20);
      part(arm,sphere,shade,0,-.34,.04,.135,.135,.13);
      part(arm,sphere,shade,-side*.075,-.29,.11,.062,.073,.06);
      return arm;
    });
    batch(body);batch(head,new Set<THREE.Object3D>(eyes));arms.forEach(arm=>batch(arm));
    return {root,body,head,eyes,arms,shade,trim};
  });
  const desks=new THREE.Group();scene.add(desks);
  function desk(x:number,z:number){const g=new THREE.Group();g.position.set(x,0,z);desks.add(g);part(g,box,deskMat,0,.7,0,1.35,.12,.76);for(const dx of [-.53,.53])part(g,box,deskMat,dx,.35,0,.09,.7,.56);
    const monitor=new THREE.Group();monitor.name='workstation-monitor';g.add(monitor);part(monitor,box,black,0,1.11,-.1,.75,.43,.08);part(monitor,box,deskMat,0,.92,-.1,.12,.3,.09);part(monitor,box,glow,0,1.11,-.049,.59,.29,.014);batch(g);return g;}
  const desksList=[desk(-2.2,.2),desk(0,.2),desk(2.2,.2)];
  for(const workstation of desksList){
    const keyboard=new THREE.Group();workstation.add(keyboard);keyboard.position.set(0,.782,.19);
    part(keyboard,box,deskMat,0,0,0,.56,.035,.18);
    const keys=new THREE.InstancedMesh(box,black,30);
    const transform=new THREE.Object3D();transform.scale.set(.034,.009,.029);
    for(let row=0;row<3;row++)for(let col=0;col<10;col++){transform.position.set((col-4.5)*.05,.025,(row-1)*.048);transform.updateMatrix();keys.setMatrixAt(row*10+col,transform.matrix);}
    keys.instanceMatrix.needsUpdate=true;keyboard.add(keys);
  }
  const screenCards=new THREE.Group();scene.add(screenCards);
  for(let i=0;i<3;i++){const card=new THREE.Group();screenCards.add(card);card.position.set(-.92+i*.92,1.86+i%2*.25,-.28);part(card,box,new THREE.MeshPhysicalMaterial({color:0xf5f7ff,roughness:.19,transparent:true,opacity:.86,clearcoat:1}),0,0,0,.78,.46,.045);part(card,box,black,-.11,.125,.03,.44,.036,.01);for(let r=0;r<3;r++)part(card,box,i===1?green:glow,-.05,-.025-r*.075,.031,.53-r*.10,.025,.012);}
  const ticks:THREE.Mesh[]=[];
  const board=new THREE.Group();scene.add(board);board.position.set(0,0,-.9);
  part(board,box,deskMat,0,1.55,0,2.5,1.6,.16);
  for(let i=0;i<4;i++){part(board,box,black,.28,2.06-i*.32,.09,1.38,.055,.025);const tick=part(board,box,green,-.73,2.06-i*.32,.1,.19,.12,.05);tick.rotation.z=.55;ticks.push(tick);}
  for(const x of [-.9,.9])part(board,box,black,x,.43,0,.07,.85,.13);
  const rooms=new THREE.Group();scene.add(rooms);
  const roomTargets:THREE.Mesh[]=[];
  const roomPositions=[{x:0,z:0,w:2.9,h:2.6},{x:-3.6,z:-1.0,w:2.5,h:2.15},{x:0,z:-3.3,w:2.5,h:2.15},{x:3.6,z:-1.0,w:2.5,h:2.15},{x:-2.5,z:3.0,w:2.5,h:2.15},{x:2.5,z:3.0,w:2.5,h:2.15}];
  const edgeColors=[0xffc66b,0x9ddcc4,0x99c9fa,0xf3d68e,0xe9a78c,0xb9a3fa];
  const roomEdges:THREE.MeshBasicMaterial[]=[];
  const roomSurface=new THREE.MeshStandardMaterial({color:0x202733,roughness:.82,metalness:.12,envMapIntensity:.38});
  const corridorSurface=new THREE.MeshBasicMaterial({color:0x313846});
  const corridorEdge=new THREE.MeshBasicMaterial({color:0xbfa674});
  const roomDesk=new THREE.MeshStandardMaterial({color:0x667382,roughness:.55,metalness:.25});
  const roomGrid=new THREE.GridHelper(24,48,0x35404c,0x26303e);roomGrid.position.y=.012;rooms.add(roomGrid);
  function rounded(path:THREE.Path,w:number,h:number,r:number){
    const x=-w/2,y=-h/2;
    path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);path.closePath();
  }
  const rootRoom=roomPositions[0];
  for(let i=1;i<roomPositions.length;i++){
    const p=roomPositions[i],dx=p.x-rootRoom.x,dz=p.z-rootRoom.z,len=Math.hypot(dx,dz);
    const corridor=new THREE.Group();corridor.position.set(dx*.5,.025,dz*.5);corridor.rotation.y=Math.atan2(dx,dz);rooms.add(corridor);
    part(corridor,box,corridorEdge,0,0,0,.66,.045,len+.08);
    part(corridor,box,corridorSurface,0,.026,0,.55,.024,len+.08);
    for(let j=1;j<4;j++)part(corridor,sphere,glow,0,.055,(j/4-.5)*len,.033,.018,.033);
    batch(corridor);
  }
  for(let i=0;i<6;i++){
    const {x,z,w,h}=roomPositions[i];const shape=new THREE.Shape();rounded(shape,w,h,.29);
    const geometry=new THREE.ShapeGeometry(shape,software?6:12);geometry.rotateX(-Math.PI/2);
    const plate=part(rooms,geometry,roomSurface,x,.085,z,1,1,1);roomTargets.push(plate);
    const outline=new THREE.Shape();rounded(outline,w,h,.29);const hole=new THREE.Path();rounded(hole,w-.085,h-.085,.25);outline.holes.push(hole);
    const borderGeo=new THREE.ShapeGeometry(outline,software?6:12);borderGeo.rotateX(-Math.PI/2);
    const edge=new THREE.MeshBasicMaterial({color:edgeColors[i]});roomEdges.push(edge);part(rooms,borderGeo,edge,x,.10,z,1,1,1);
    const glowOutline=new THREE.Shape();rounded(glowOutline,w+.14,h+.14,.36);const glowHole=new THREE.Path();rounded(glowHole,w-.025,h-.025,.27);glowOutline.holes.push(glowHole);
    const glowGeo=new THREE.ShapeGeometry(glowOutline,6);glowGeo.rotateX(-Math.PI/2);
    part(rooms,glowGeo,new THREE.MeshBasicMaterial({color:edgeColors[i],transparent:true,opacity:.12,depthWrite:false}),x,.101,z,1,1,1);
    part(rooms,box,roomDesk,x,.54,z-.62,1.20,.08,.46);
    for(const dx of [-.48,.48])part(rooms,box,roomDesk,x+dx,.30,z-.62,.08,.48,.34);
    part(rooms,box,black,x,.77,z-.71,.64,.34,.06);part(rooms,box,glow,x,.77,z-.668,.50,.22,.02);
    part(rooms,sphere,edge,x-w*.36,.13,z+h*.33,.085,.045,.085);
  }
  // Static geometries can be removed from every visible render's draw-call list.
  batch(rooms,new Set<THREE.Object3D>(roomTargets));batch(board,new Set<THREE.Object3D>(ticks));screenCards.children.forEach(card=>batch(card));
  const count=software?360:700,positions=new Float32Array(count*3);
  let seed=1234;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count;i++){const a=random()*Math.PI*2,r=1.5+random()*13;positions[i*3]=Math.cos(a)*r;positions[i*3+1]=1+Math.abs(Math.sin(a)*r);positions[i*3+2]=-random()*58;}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xe1eaff,size:.06,sizeAttenuation:true,transparent:true,opacity:.85}));scene.add(stars);
  const pointer=new THREE.Vector2(),target=new THREE.Vector3(),look=new THREE.Vector3(0,1,0);
  const raycaster=new THREE.Raycaster(),hitPoint=new THREE.Vector2(),robotTarget=new THREE.Vector3(),scaleTarget=new THREE.Vector3(),lookTarget=new THREE.Vector3();
  let frame=0,last=0,t=0,visible=false,dead=false,firstFrame=true;const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let resizeRevision=0,drawnRevision=-1,previousSettings:StudioSettings|undefined;
  let slowFrames=0,fastFrames=0,lastQualityChange=0;
  const materialKeys=Array<string>(robots.length).fill('');
  const originalGeometries=[box,headShape,capsule,flameHead,sphere,shadowGeo];
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();resizeRevision++;}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function selectRoom(e:PointerEvent){if(read().mode!=='rooms'||!onRoom)return;const b=host.getBoundingClientRect();if(!b.width||!b.height)return;hitPoint.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);raycaster.setFromCamera(hitPoint,camera);const hit=raycaster.intersectObjects(roomTargets,false)[0];if(hit){const i=roomTargets.indexOf(hit.object as THREE.Mesh);if(i>=0&&read().room!==i)onRoom(i);}}
  function move(e:PointerEvent){if(e.pointerType!=='mouse')return;const b=host.getBoundingClientRect();if(!b.width||!b.height)return;pointer.set((e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5);selectRoom(e);}
  function tap(e:PointerEvent){if(e.pointerType!=='mouse')selectRoom(e);}
  function leave(){pointer.set(0,0);}
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);host.addEventListener('pointerup',tap);
  const palette=new THREE.Color(),bg=new THREE.Color();
  function draw(now:number){
    if(dead||!visible)return;frame=requestAnimationFrame(draw);
    const elapsed=Math.max(0,now-last),dt=Math.min(.25,elapsed/1000);last=now;if(document.hidden)return;
    if(!motion.matches)t+=dt;
    const damping=(rate:number)=>motion.matches||firstFrame?1:1-Math.exp(-rate*dt);
    if(!motion.matches&&!firstFrame){
      slowFrames=elapsed>34?slowFrames+1:Math.max(0,slowFrames-1);
      fastFrames=elapsed<19?fastFrames+1:0;
      if(now-lastQualityChange>1800&&slowFrames>=8&&renderRatio>(software?.35:.65)){
        renderRatio=Math.max(software?.35:.65,renderRatio*.82);renderer.setPixelRatio(renderRatio);resize();slowFrames=0;fastFrames=0;lastQualityChange=now;
      }else if(now-lastQualityChange>5000&&fastFrames>=160&&renderRatio<maxRatio){
        renderRatio=Math.min(maxRatio,renderRatio*1.1);renderer.setPixelRatio(renderRatio);resize();fastFrames=0;lastQualityChange=now;
      }
    }
    const s=read();
    if(motion.matches&&!firstFrame&&s===previousSettings&&drawnRevision===resizeRevision)return;
    const m=s.mode,wide=m==='hero'||m==='team',iso=m==='rooms',hero=m==='hero',custom=m==='custom',pair=m==='review'||m==='cta',boardMode=m==='whiteboard';
    const selected=s.customIndex??0,customGroup=custom&&camera.aspect>=1.18;
    const active=wide||iso||customGroup?[0,1,2,3,4,5]:pair?[1,3]:custom?[selected]:m==='creative'?[4,2]:m==='automation'?[0,1]:m==='desk'?[4]:[0];
    const fit=Math.max(1,1.26/camera.aspect);
    // Frame the actors against the actual available horizontal field of view.
    const halfFov=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
    const groupDepth=(width:number,min:number)=>Math.max(min,width/(2*halfFov*camera.aspect));
    const isoFit=Math.max(1,1.36/camera.aspect);
    const tx=iso?6.8*isoFit:m==='automation'?.65:0,ty=iso?12.5*isoFit:hero?3.10:customGroup?2.52:wide?2.75:m==='automation'?2.45:2.1;
    const tz=iso?12.5*isoFit:customGroup?groupDepth(8.05,7.4)+1.0:hero?groupDepth(8.5,6.9):wide?groupDepth(9.2,7.4):m==='automation'?groupDepth(4.0,5.45):5.8*fit;
    target.set(tx+(motion.matches?0:pointer.x*.42),ty+(motion.matches?0:pointer.y*.24),tz);camera.position.lerp(target,damping(4.68));
    look.lerp(lookTarget.set(m==='automation'?.1:0,iso?0:m==='automation'?1.15:1.08,0),damping(6.32));camera.lookAt(look);
    (scene.background as THREE.Color).lerp(bg.set(iso?0x121923:hero?0x101528:0xf6f6f5),damping(5.66));
    stars.visible=hero;floor.visible=!iso;rooms.visible=iso;board.visible=boardMode;
    if(iso)roomEdges.forEach((edge,i)=>edge.color.set(i===s.room?0xffe4a6:edgeColors[i]));
    desks.visible=hero||m==='automation'||m==='creative'||m==='desk';desksList.forEach((d,i)=>{d.visible=hero||i===1;d.position.x=hero?(i*2-2.5)*1.30:(i-1)*2.2;d.position.z=hero?1.30:.20;d.scale.setScalar(hero?.66:1);const monitor=d.getObjectByName('workstation-monitor');if(monitor)monitor.visible=!(m==='automation'&&i===1);});
    if(m==='automation'){
      desksList[0].visible=true;desksList[0].position.set(-1.45,0,-1.12);desksList[0].scale.setScalar(.79);desksList[0].rotation.y=.24;
      desksList[1].position.set(.69,0,1.75);desksList[1].scale.setScalar(1.26);desksList[1].rotation.y=.24;
    }else desksList.forEach(d=>{d.rotation.y=0;});
    screenCards.visible=m==='automation'||m==='creative'||m==='desk';
    screenCards.children.forEach((card,i)=>{
      card.position.set(m==='automation'?-1.55+i*.66:-.92+i*.92,1.86+i%2*.25+(motion.matches?0:Math.sin(t*1.3+i)*.06),m==='automation'?-1.05:-.28);
      card.rotation.y=motion.matches?0:Math.sin(t*.8+i)*.08;
    });
    ticks.forEach((tick,i)=>{tick.visible=motion.matches||Math.floor(t/1.3)%6>=i;});
    if(hero&&!motion.matches){for(let i=0;i<count;i++){positions[i*3+2]+=dt*6;if(positions[i*3+2]>8)positions[i*3+2]-=66;}starGeo.attributes.position.needsUpdate=true;}
    robots.forEach((robot,i)=>{
      const index=active.indexOf(i);robot.root.visible=index>=0;
      if(index<0)return;
      const appearance=custom?(s.appearances?.[i]??s):undefined;
      let x=(index-(active.length-1)/2)*(wide||customGroup?1.43:pair?1.9:1.65),z=hero?1.18:0;
      if(customGroup){
        // Three forward actors and three offset actors: preserve every face.
        const order=[-2.72,-1.62,-.53,.53,1.62,2.72];
        x=order[i];
        z=i%2===0?.12:-.95;
        if(i===selected)z+=.30;
      }
      if(hero){x=(i-2.5)*1.30;z=i%2===0?.38:1.05;}
      if(iso){x=roomPositions[index].x;z=roomPositions[index].z+.27;}
      if(boardMode){x=1.6;z=.3;}
      if(m==='automation'){x=i===0?.75:-1.38;z=i===0?.88:-1.86;}
      if(m==='desk'){x=.85;z=.48;}
      robot.root.position.lerp(robotTarget.set(x,0,z),damping(8.36));
      const scale=iso?.67:customGroup?(i===selected?1.10:i%2===0?.92:1.02):custom?1.22:hero?.98:m==='automation'?(i===1?.80:1.35):1;
      robot.root.scale.lerp(scaleTarget.setScalar(scale),damping(7.67));
      robot.root.rotation.y=(m==='automation'?.24:0)+(customGroup?(i<selected?.11:i>selected?-.11:0):0)+(motion.matches?0:Math.sin(t*.72+i)*.08+pointer.x*.22);
      robot.body.position.y=motion.matches?0:Math.sin(t*1.65+i*.8)*.035+.04;
      robot.head.rotation.x=!motion.matches&&m==='review'&&s.approved?Math.sin(t*5)*.14:0;
      robot.head.rotation.y=motion.matches?0:Math.sin(t*.85+i)*.08;
      robot.arms[0].rotation.z=-.17;
      robot.arms[0].rotation.x=m==='automation'||m==='desk'?-1.03+(motion.matches?0:Math.sin(t*8+i)*.13):0;
      robot.arms[1].rotation.x=m==='automation'||m==='desk'?-1.16+(motion.matches?0:Math.cos(t*8+i)*.13):0;
      robot.arms[1].rotation.z=motion.matches?.17:(m==='automation'||m==='desk'?.52+Math.sin(t*7)*.12:m==='review'&&s.approved?1.5+Math.sin(t*5)*.23:boardMode?1.2+Math.sin(t*1.5)*.28:hero&&i%2===1?1.6+Math.sin(t*3+i)*.25:.23+Math.sin(t*2+i)*.19);
      const blink=!motion.matches&&Math.sin(t*.82+i*1.3)>.992;
      const expression=appearance?.eyes??(i===1||i===5?'happy':'calm');
      robot.eyes.forEach((eye,j)=>{const wink=!appearance&&i===4&&j===1;eye.scale.y=blink||wink?.025:expression==='happy'?.075:expression==='focus'?.14:.21;eye.scale.x=expression==='happy'?.21:.17;eye.rotation.z=expression==='happy'?(j===0?-.18:.18):0;});
      const color=appearance?.color??studioColors[i],finish=appearance?.finish??'gloss';
      const highlighted=iso&&s.room===i,materialKey=color+'|'+finish+'|'+highlighted;
      if(materialKeys[i]!==materialKey){
        materialKeys[i]=materialKey;
        robot.shade.roughness=finish==='matte'?.7:finish==='jelly'?.09:.10;robot.trim.roughness=finish==='matte'?.65:.12;robot.trim.metalness=finish==='matte'?.05:.74;
        robot.shade.clearcoat=finish==='matte'?0:1;robot.shade.clearcoatRoughness=.045;robot.shade.transmission=finish==='jelly'?(software?.15:.48):0;
        robot.shade.metalness=finish==='jelly'||finish==='matte'?0:color==='#e4e8ef'?.55:color==='#25272e'?.55:.22;robot.shade.envMapIntensity=finish==='matte'?.55:1.15;
        robot.shade.emissive.set(highlighted?studioColors[i]:0x000000);robot.shade.emissiveIntensity=.28;
      }
      const finishColor=palette.set(color);if(color!=='#e4e8ef'&&color!=='#25272e'&&finish==='gloss')finishColor.multiplyScalar(.91);
      if(!robot.shade.color.equals(finishColor)){
        robot.shade.color.lerp(finishColor,damping(11.9));
        if(Math.abs(robot.shade.color.r-finishColor.r)+Math.abs(robot.shade.color.g-finishColor.g)+Math.abs(robot.shade.color.b-finishColor.b)<.001)robot.shade.color.copy(finishColor);
        robot.trim.color.copy(robot.shade.color);
      }
    });
    renderer.render(scene,camera);
    host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);host.dataset.pixelRatio=String(renderRatio);host.dataset.renderAdapter=software?'software':'hardware-or-unknown';
    previousSettings=s;drawnRevision=resizeRevision;
    if(host.dataset.renderedMode!==m)host.dataset.renderedMode=m;
    host.dataset.mascotGeometry='flame-v1';
    if(firstFrame){firstFrame=false;onReady?.();}
  }
  camera.position.set(0,2.7,10.9);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;cancelAnimationFrame(frame);if(visible){drawnRevision=-1;last=performance.now();frame=requestAnimationFrame(draw);}});observer.observe(host);
  return ()=>{dead=true;cancelAnimationFrame(frame);observer.disconnect();ro.disconnect();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerup',tap);delete host.dataset.renderedMode;
    const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>();
    scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){geometries.add(o.geometry);const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>materials.add(m));}});
    originalGeometries.forEach(g=>geometries.add(g));geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());shadowTex.dispose();env.dispose();renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();};
}
