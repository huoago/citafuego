'use client';

import {Canvas,useFrame} from '@react-three/fiber';
import {Environment,Lightformer,RoundedBox} from '@react-three/drei';
import {useMemo,useRef} from 'react';
import {BufferAttribute,BufferGeometry,Group,MathUtils,PerspectiveCamera,QuadraticBezierCurve3,Shape,SphereGeometry,Vector3} from 'three';
import type {MotionValue} from 'framer-motion';
import {robots,type RobotAppearance,type RobotPose,type StudioScene} from './studio-content';
import styles from './studio.module.css';

function makeFlame(){
  const silhouette=new Shape();
  silhouette.moveTo(-.02,-.68);
  silhouette.bezierCurveTo(-.70,-.68,-.83,-.15,-.59,.28);
  silhouette.bezierCurveTo(-.50,.42,-.31,.50,-.35,.71);
  silhouette.bezierCurveTo(-.16,.65,-.13,.53,-.13,.38);
  silhouette.bezierCurveTo(.18,.57,.29,.80,.06,1.02);
  silhouette.bezierCurveTo(.43,.96,.62,.58,.41,.22);
  silhouette.bezierCurveTo(.55,.25,.59,.35,.61,.43);
  silhouette.bezierCurveTo(.85,.18,.80,-.50,.39,-.62);
  silhouette.bezierCurveTo(.24,-.67,.11,-.68,-.02,-.68);
  const outline=silhouette.getPoints(40);
  const model=new SphereGeometry(1,54,40);
  const positions=model.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    const direction=Math.atan2(y,x),dx=Math.cos(direction),dy=Math.sin(direction);
    let edge=.30;
    for(let j=1;j<outline.length;j++){
      const p=outline[j-1],q=outline[j],sx=q.x-p.x,sy=q.y-p.y,d=dx*sy-dy*sx;
      if(Math.abs(d)<.000001)continue;
      const ray=(p.x*sy-p.y*sx)/d,at=(p.x*dy-p.y*dx)/d;
      if(at>=0&&at<=1&&ray>edge)edge=ray;
    }
    positions.setXYZ(i,x*edge,y*edge,z*.61);
  }
  model.computeVertexNormals();
  return model;
}
const flameGeometry=makeFlame();
const smile=new QuadraticBezierCurve3(new Vector3(-.125,-.13,.605),new Vector3(0,-.284,.66),new Vector3(.125,-.13,.605));
const happyEye=new QuadraticBezierCurve3(new Vector3(-.075,0,0),new Vector3(0,.075,.009),new Vector3(.075,0,0));

type RobotProps={
  position:[number,number,number];appearance:RobotAppearance;light:string;
  phase:number;pose:RobotPose;scale?:number;
};

function Robot({position,appearance,light,phase,pose,scale=1}:RobotProps){
  const animated=useRef<Group>(null), head=useRef<Group>(null), left=useRef<Group>(null),right=useRef<Group>(null);
  const eyes=useRef<Group>(null);
  const finish={
    gloss:{roughness:.22,metalness:.14,clearcoat:.92,transmission:0,thickness:0},
    matte:{roughness:.75,metalness:.08,clearcoat:.04,transmission:0,thickness:0},
    jelly:{roughness:.28,metalness:.02,clearcoat:.70,transmission:.30,thickness:.5},
  }[appearance.finish];
  useFrame(({clock,pointer},dt)=>{
    const t=clock.elapsedTime+phase;
    if(animated.current){
      animated.current.position.y=.016+Math.sin(t*2.35)*.055;
      animated.current.rotation.z=Math.sin(t*1.6)*.035;
    }
    if(head.current){
      head.current.rotation.y=MathUtils.damp(head.current.rotation.y,pointer.x*.26+(pose==='point'?.27:Math.sin(t*.89)*.13),5,dt);
      head.current.rotation.x=pose==='nod'?Math.sin(t*6)*.19:-pointer.y*.11;
    }
    if(left.current)left.current.rotation.x=pose==='type'?-.56+Math.sin(t*14)*.23:Math.cos(t*2)*.13;
    if(right.current){
      right.current.rotation.z=pose==='wave'?-1.75+Math.sin(t*8)*.35:pose==='point'?-1.02:Math.sin(t*2)*.10;
      right.current.rotation.x=pose==='type'?-.72+Math.cos(t*15)*.24:0;
    }
    if(eyes.current)eyes.current.scale.y=Math.sin(t*1.13)>.995?.16:1;
  });
  const shell=(color=appearance.color)=><meshPhysicalMaterial color={color} {...finish}/>;
  return <group position={position} scale={scale}>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]}>
      <circleGeometry args={[.49,40]}/><meshBasicMaterial color="#252a41" transparent opacity={.12} depthWrite={false}/>
    </mesh>
    <group ref={animated}>
      <RoundedBox args={[.91,.83,.69]} radius={.21} smoothness={4} position={[0,.66,0]}>{shell()}</RoundedBox>
      <RoundedBox args={[.48,.27,.055]} radius={.12} smoothness={4} position={[0,.68,.351]}>
        <meshStandardMaterial color="#252a37" roughness={.42} metalness={.25}/>
      </RoundedBox>
      <mesh position={[0,.68,.389]}>
        <ringGeometry args={[.058,.078,32]}/>
        <meshStandardMaterial color={light} emissive={light} emissiveIntensity={1.4} side={2}/>
      </mesh>
      {[-1,1].map(side=><RoundedBox key={side} args={[.37,.24,.55]} radius={.10} smoothness={3} position={[side*.28,.14,.08]}>{shell()}</RoundedBox>)}
      <group ref={left} position={[-.53,.91,0]} rotation={[0,0,-.26]}>
        <RoundedBox args={[.23,.43,.28]} radius={.10} smoothness={4} position={[0,-.19,.035]}>{shell()}</RoundedBox>
        <RoundedBox args={[.25,.22,.29]} radius={.10} smoothness={4} position={[0,-.42,.044]}>{shell()}</RoundedBox>
      </group>
      <group ref={right} position={[.53,.91,0]} rotation={[0,0,.26]}>
        <RoundedBox args={[.23,.43,.28]} radius={.10} smoothness={4} position={[0,-.19,.035]}>{shell()}</RoundedBox>
        <RoundedBox args={[.25,.22,.29]} radius={.10} smoothness={4} position={[0,-.42,.044]}>{shell()}</RoundedBox>
      </group>
      <group ref={head} position={[0,1.35,0]}>
        <mesh geometry={flameGeometry} scale={[1.04,1,.86]}>{shell()}</mesh>
        <group ref={eyes} position={[0,-.07,.525]}>
          {[-1,1].map(side=>{
            const arch=appearance.eyes==='wink'&&side===1;
            return <group key={side} position={[side*.23,0,-.008]} rotation={[0,side*.17,0]}>
              {arch?<mesh><tubeGeometry args={[happyEye,14,.023,6,false]}/><meshStandardMaterial color="#241426" roughness={.3}/></mesh>:
                <>
                  <mesh scale={[.088,appearance.eyes==='focus'?.095:.126,.027]}>
                    <sphereGeometry args={[1,20,15]}/><meshPhysicalMaterial color="#191622" roughness={.2} clearcoat={1}/>
                  </mesh>
                  <mesh position={[-.031,.041,.025]} scale={[.020,.030,.008]}>
                    <sphereGeometry args={[1,12,9]}/><meshBasicMaterial color="#fffaff"/>
                  </mesh>
                </>}
            </group>;
          })}
        </group>
        <group position={[0,0,-.105]}>
          <mesh><tubeGeometry args={[smile,21,.035,7,false]}/><meshStandardMaterial color="#2b1421" roughness={.31}/></mesh>
        </group>
        {[-1,1].map(side=><mesh key={side} position={[side*.35,-.192,.448]} scale={[.088,.041,.019]} rotation={[0,side*.35,0]}>
          <sphereGeometry args={[1,20,12]}/><meshPhysicalMaterial color="#ff83a4" emissive="#581927" emissiveIntensity={.45} roughness={.44}/>
        </mesh>)}
      </group>
    </group>
  </group>;
}

function Desk({position=[0,0,0],board=false}:{position?:[number,number,number];board?:boolean}){
  return <group position={position}>
    <RoundedBox args={[2.05,.12,.96]} radius={.055} smoothness={3} position={[0,.89,.60]}>
      <meshStandardMaterial color="#fbfbfd" roughness={.38}/>
    </RoundedBox>
    {[-.84,.84].map(x=><RoundedBox key={x} args={[.11,.83,.68]} radius={.047} smoothness={3} position={[x,.42,.61]}>
      <meshStandardMaterial color="#e9eaf1" roughness={.41}/>
    </RoundedBox>)}
    <RoundedBox args={[board?1.36:.72,board?.71:.47,.055]} radius={.045} smoothness={3} position={[.49,board?1.55:1.26,.61]} rotation={[0,-.15,0]}>
      <meshStandardMaterial color={board?'#fafafa':'#242c3d'} roughness={board?.4:.24}/>
    </RoundedBox>
    <RoundedBox args={[.58,.052,.22]} radius={.024} smoothness={3} position={[-.17,.98,.85]}>
      <meshStandardMaterial color="#dfe3ef" roughness={.31}/>
    </RoundedBox>
  </group>;
}

function StarFlight(){
  const geometry=useMemo(()=>{
    const result=new BufferGeometry(),numbers=new Float32Array(440*6);
    for(let i=0;i<440;i++){
      const x=Math.sin(i*39.246)*24,y=Math.cos(i*89.24)*14+4,z=-3-(i*23.73)%50;
      numbers.set([x,y,z,x,y,z-.35-(i%5)*.22],i*6);
    }
    result.setAttribute('position',new BufferAttribute(numbers,3));return result;
  },[]);
  useFrame((_,delta)=>{
    const attribute=geometry.getAttribute('position');
    for(let i=0;i<attribute.count;i+=2){
      const next=attribute.getZ(i)+delta*(5+(i%6)*.7),z=next>4?next-53:next;
      attribute.setZ(i,z);attribute.setZ(i+1,z-.27-(i%7)*.14);
    }
    attribute.needsUpdate=true;
  });
  return <lineSegments geometry={geometry} frustumCulled={false}><lineBasicMaterial color="#a4cfff" transparent opacity={.69}/></lineSegments>;
}

function Camera({scene,progress,tour}:{scene:StudioScene;progress:MotionValue<number>;tour:boolean}){
  useFrame(({camera,pointer},dt)=>{
    const p=progress.get();
    const room=scene==='rooms', far=scene==='hero'||scene==='team'||scene==='cta';
    const x=(room?4.5:far?2:2.5)+pointer.x*.58+(tour?Math.sin((p-.5)*Math.PI)*1.3:p*.65);
    const y=room?6.8:far?3.28:2.7;
    const z=room?7.9:scene==='team'?8.9:scene==='hero'?8.2:6.1;
    camera.position.x=MathUtils.damp(camera.position.x,x,3.8,dt);
    camera.position.y=MathUtils.damp(camera.position.y,y-p*.34+pointer.y*.23,3.8,dt);
    const portraitOffset=tour&&camera instanceof PerspectiveCamera ? Math.max(0,1.3-camera.aspect)*(room?5:2.8) : 0;
    camera.position.z=MathUtils.damp(camera.position.z,z-p*.42+portraitOffset,3.8,dt);
    camera.lookAt(0,room?.19:.79,0);
  });
  return null;
}

function figures(scene:StudioScene){
  if(scene==='hero')return robots.map((_,i)=>({i,x:(i-2.5)*1.16,z:i%2===0?.28:-.23}));
  if(scene==='team')return robots.map((_,i)=>({i,x:(i-2.5)*1.15,z:0}));
  if(scene==='rooms')return [{i:0,x:-1.8,z:-1.02},{i:1,x:0,z:-1.01},{i:2,x:1.8,z:-1.02},{i:4,x:-.9,z:1.16},{i:5,x:.95,z:1.16}];
  if(scene==='together')return [{i:1,x:-.72,z:.11},{i:3,x:.76,z:-.18}];
  if(scene==='cta')return [{i:0,x:-1.85,z:0},{i:5,x:1.85,z:0}];
  return [{i:scene==='search'?4:scene==='design'?3:0,x:scene==='customize'?0:-.40,z:-.12}];
}

export function StudioWorld({scene,progress,appearance,pose,selected,tour=false}:{scene:StudioScene;progress:MotionValue<number>;appearance?:RobotAppearance;pose:RobotPose;selected?:number;tour?:boolean}){
  const hero=scene==='hero',room=scene==='rooms';
  const wide=hero||room||scene==='team';
  return <div className={styles.world} aria-hidden="true">
    <Canvas dpr={[1,1.55]} camera={{position:[2.2,3.3,8.2],fov:37}} gl={{antialias:true,powerPreference:'low-power'}} performance={{min:.65}}>
      <color attach="background" args={[tour?'#101932':hero?'#071323':'#f5f5f6']}/>
      <ambientLight intensity={hero?1.20:1.48}/>
      <directionalLight position={[-4,7,5]} intensity={2.0}/>
      <Environment resolution={48} frames={1}>
        <Lightformer intensity={4.6} position={[-3,4,4]} scale={[7,3]} color="#f4fbff"/>
        <Lightformer intensity={2.3} position={[4,1,-3]} scale={[2,8]} color="#b4d6ff"/>
        <Lightformer intensity={2.8} position={[1,7,-3]} scale={[8,5]} color="#ffffff"/>
      </Environment>
      <Camera scene={scene} progress={progress} tour={tour}/>
      {(hero||tour)&&<StarFlight/>}
      <RoundedBox args={[wide?8.1:4.65,.20,wide?4.6:3.42]} radius={.10} smoothness={4} position={[0,-.112,0]}>
        <meshStandardMaterial color={tour?'#7d8ab9':hero?'#edecf4':'#f4f4f7'} roughness={tour?.29:.60} metalness={tour?.42:.03}/>
      </RoundedBox>
      {room&&figures(scene).map((figure,index)=><RoundedBox key={figure.i} args={[1.49,.035,1.30]} radius={.017} smoothness={3} position={[figure.x,.016,figure.z]}>
        <meshStandardMaterial color={selected===index?'#fcd5ba':'#e5eaf7'} roughness={.63}/>
      </RoundedBox>)}
      {(hero||scene==='tools'||scene==='design'||scene==='board')&&<Desk position={[hero?-1.48:.13,0,.19]} board={scene==='board'}/>}
      {figures(scene).map(({i,x,z},index)=><Robot key={i} position={[x,room?.034:0,z]} scale={room?.64:scene==='team'||hero?.85:1}
        appearance={appearance??{color:robots[i].color,eyes:'calm',finish:i===5?'jelly':'gloss'}} light={robots[i].light} phase={index*1.71}
        pose={scene==='hero'?(index===0?'type':index===2?'wave':'idle'):scene==='team'&&index===0?'wave':pose}/>)}
    </Canvas>
  </div>;
}
