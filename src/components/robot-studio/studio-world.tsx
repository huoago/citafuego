'use client';

import {Canvas,useFrame} from '@react-three/fiber';
import {Environment,Lightformer,RoundedBox} from '@react-three/drei';
import {useMemo} from 'react';
import {BufferAttribute,BufferGeometry,MathUtils,PerspectiveCamera} from 'three';
import type {MotionValue} from 'framer-motion';
import {robots,type RobotAppearance,type RobotPose,type StudioScene} from './studio-content';
import {DragonModel} from './dragon-model';
import styles from './studio.module.css';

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
      {figures(scene).map(({i,x,z},index)=><DragonModel key={i} position={[x,room?.034:0,z]} scale={room?.64:scene==='team'||hero?.85:1}
        appearance={appearance??{color:robots[i].color,eyes:'calm',finish:i===5?'jelly':'gloss'}} light={robots[i].light} phase={index*1.71}
        pose={scene==='hero'?(index===0?'type':index===2?'wave':'idle'):scene==='team'&&index===0?'wave':pose}/>)}
    </Canvas>
  </div>;
}
