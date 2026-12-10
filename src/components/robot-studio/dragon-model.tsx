'use client';

import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import {useRef,type ReactNode} from 'react';
import {Color,Group,MathUtils,QuadraticBezierCurve3,Shape,SphereGeometry,TubeGeometry,Vector3} from 'three';
import type {RobotAppearance,RobotPose} from './studio-content';

type Point=[number,number,number];
const skin='#ffdaa9';
const cuff='#291b1d';
const gold='#f9b956';
const ink='#2e1017';
const oval=new SphereGeometry(1,28,20);
const softSkin={color:skin,roughness:.42,metalness:0,clearcoat:.14};

function flameShape(){
  const shape=new Shape();
  shape.moveTo(0,-.60);
  shape.bezierCurveTo(-.59,-.65,-.75,-.17,-.48,.22);
  shape.bezierCurveTo(-.39,.36,-.25,.47,-.30,.63);
  shape.bezierCurveTo(-.12,.56,-.09,.41,-.13,.31);
  shape.bezierCurveTo(.12,.45,.34,.74,.07,1.01);
  shape.bezierCurveTo(.43,.98,.64,.58,.37,.19);
  shape.bezierCurveTo(.52,.22,.59,.31,.60,.40);
  shape.bezierCurveTo(.80,.06,.64,-.59,0,-.60);
  const outline=shape.getPoints(16);
  const geometry=new SphereGeometry(1,42,30);
  const vertices=geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const angle=Math.atan2(y,x),dx=Math.cos(angle),dy=Math.sin(angle);
    let edge=.18;
    for(let j=1;j<outline.length;j++){
      const a=outline[j-1],b=outline[j],sx=b.x-a.x,sy=b.y-a.y;
      const divisor=dx*sy-dy*sx;
      if(Math.abs(divisor)<1e-6)continue;
      const radius=(a.x*sy-a.y*sx)/divisor;
      const along=(a.x*dy-a.y*dx)/divisor;
      if(along>=0&&along<=1)edge=Math.max(edge,radius);
    }
    vertices.setXYZ(i,x*edge,y*edge,z*.49);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function taperedTube(start:Point,control:Point,end:Point,radius:number,tip:number){
  const curve=new QuadraticBezierCurve3(new Vector3(...start),new Vector3(...control),new Vector3(...end));
  const steps=18,sides=12;
  const geometry=new TubeGeometry(curve,steps,radius,sides,false);
  const points=geometry.attributes.position;
  for(let i=0;i<=steps;i++){
    const t=i/steps,center=curve.getPointAt(t);
    const width=tip+(1-tip)*Math.pow(1-t,.66);
    for(let j=0;j<=sides;j++){
      const index=i*(sides+1)+j;
      points.setXYZ(index,center.x+(points.getX(index)-center.x)*width,
        center.y+(points.getY(index)-center.y)*width,center.z+(points.getZ(index)-center.z)*width);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

const flame=flameShape();
const horn=taperedTube([0,0,0],[.23,.20,0],[.12,.51,-.018],.116,.075);
const tail=taperedTube([.15,.37,-.28],[.98,.025,-.48],[1.04,.66,-.43],.15,.39);
const wink=new QuadraticBezierCurve3(new Vector3(-.13,0,0),new Vector3(0,.115,.024),new Vector3(.13,0,0));

function Orb({position,scale,rotation=0,children}:{position:Point;scale:Point;rotation?:number;children:ReactNode}){
  return <mesh geometry={oval} position={position} scale={scale} rotation={[0,0,rotation]}>{children}</mesh>;
}

function Emblem({position,size,color}:{position:Point;size:number;color:string}){
  return <group position={position} scale={size}>
    <mesh rotation={[0,0,.61]}>
      <ringGeometry args={[.47,.76,28,1,.43,Math.PI*1.60]}/>
      <meshStandardMaterial color={color} roughness={.32} metalness={.20}/>
    </mesh>
    <mesh geometry={flame} position={[.29,.26,.025]} scale={[.33,.55,.17]} rotation={[0,0,-.24]}>
      <meshStandardMaterial color={color} roughness={.28}/>
    </mesh>
  </group>;
}

export function DragonModel({position,appearance,light,phase,pose,scale=1}:{
  position:Point;appearance:RobotAppearance;light:string;phase:number;pose:RobotPose;scale?:number;
}){
  const body=useRef<Group>(null),head=useRef<Group>(null),left=useRef<Group>(null),right=useRef<Group>(null);
  const eyes=useRef<Group>(null),tailPose=useRef<Group>(null);
  const finish={
    gloss:{roughness:.29,metalness:.09,clearcoat:.78,transmission:0,thickness:0},
    matte:{roughness:.72,metalness:.06,clearcoat:.06,transmission:0,thickness:0},
    jelly:{roughness:.24,metalness:.03,clearcoat:.72,transmission:.24,thickness:.44},
  }[appearance.finish];
  const color=appearance.color;
  const trim='#242833'===color?gold:color;
  const shadow=new Color(color).lerp(new Color('#582337'),.28);
  const sheen=new Color(color).lerp(new Color(light),.60);
  const lacquer=(shade:string|Color=color)=><meshPhysicalMaterial color={shade} {...finish}/>;
  const face=()=><meshPhysicalMaterial {...softSkin}/>;
  const fabric=()=><meshStandardMaterial color={cuff} roughness={.82}/>;
  useFrame(({clock,pointer},dt)=>{
    const t=clock.elapsedTime+phase;
    if(body.current){
      body.current.position.y=.012+Math.sin(t*2.3)*.045;
      body.current.rotation.z=Math.sin(t*1.55)*.025;
    }
    if(head.current){
      head.current.rotation.y=MathUtils.damp(head.current.rotation.y,pointer.x*.23+(pose==='point'?.21:Math.sin(t*.89)*.11),5,dt);
      head.current.rotation.x=pose==='nod'?Math.sin(t*6)*.17:-pointer.y*.10;
    }
    if(left.current)left.current.rotation.x=pose==='type'?-.59+Math.sin(t*14)*.20:Math.cos(t*2)*.11;
    if(right.current){
      right.current.rotation.z=pose==='wave'?-1.91+Math.sin(t*8)*.28:pose==='point'?-1.14:Math.sin(t*2)*.09;
      right.current.rotation.x=pose==='type'?-.72+Math.cos(t*15)*.22:0;
    }
    if(eyes.current)eyes.current.scale.y=Math.sin(t*1.13)>.996?.15:1;
    if(tailPose.current)tailPose.current.rotation.y=Math.sin(t*2.65)*.11;
  });
  return <group position={position} scale={scale}>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]}>
      <circleGeometry args={[.53,32]}/><meshBasicMaterial color="#252a41" transparent opacity={.14} depthWrite={false}/>
    </mesh>
    <group ref={body}>
      <group ref={tailPose}>
        <mesh geometry={tail}>{lacquer(shadow)}</mesh>
        <mesh geometry={flame} position={[1.04,.66,-.43]} scale={[.30,.38,.36]} rotation={[.07,0,.28]}>{lacquer()}</mesh>
        <mesh geometry={flame} position={[1.035,.68,-.31]} scale={[.16,.25,.18]} rotation={[0,0,.21]}>{lacquer(sheen)}</mesh>
      </group>
      <Orb position={[0,.31,0]} scale={[.41,.25,.34]}>{face()}</Orb>
      <RoundedBox args={[.90,.64,.67]} radius={.22} smoothness={4} position={[0,.67,0]}>{fabric()}</RoundedBox>
      <Orb position={[0,.47,.006]} scale={[.43,.064,.35]}>{lacquer(trim)}</Orb>
      <Orb position={[0,.94,-.017]} scale={[.43,.13,.34]}>{lacquer(trim)}</Orb>
      <RoundedBox args={[.027,.38,.025]} radius={.008} smoothness={2} position={[0,.67,.346]}>{lacquer(trim)}</RoundedBox>
      <Orb position={[0,.84,.376]} scale={[.055,.058,.027]}><meshStandardMaterial color={gold} metalness={.42} roughness={.3}/></Orb>
      <Emblem position={[.20,.69,.340]} size={.113} color={trim}/>
      {[-1,1].map(side=><group key={side}>
        <Orb position={[side*.24,.145,.09]} scale={[.205,.144,.26]}>{face()}</Orb>
        {[-1,0,1].map(toe=><Orb key={toe} position={[side*.24+toe*.068,.11,.315]} scale={[.026,.047,.035]}>{lacquer(trim)}</Orb>)}
      </group>)}
      {[-1,1].map(side=><group key={side} ref={side<0?left:right} position={[side*.46,.83,0]} rotation={[0,0,side*.22]}>
        <Orb position={[0,-.14,.017]} scale={[.15,.223,.145]}>{fabric()}</Orb>
        <Orb position={[0,-.281,.027]} scale={[.145,.09,.14]}>{lacquer(trim)}</Orb>
        <Orb position={[0,-.386,.045]} scale={[.143,.128,.128]}>{face()}</Orb>
        <Orb position={[0,-.39,.157]} scale={[.073,.066,.02]}><meshStandardMaterial color="#e88774" roughness={.52}/></Orb>
      </group>)}
      <group ref={head} position={[0,1.30,0]}>
        <mesh geometry={flame} position={[.04,.37,-.065]} scale={[1.09,.84,1.05]}>{lacquer(shadow)}</mesh>
        <mesh geometry={flame} position={[-.17,.36,.10]} scale={[.65,.69,.72]} rotation={[0,0,.31]}>{lacquer()}</mesh>
        <mesh geometry={flame} position={[.16,.49,.23]} scale={[.69,.67,.79]} rotation={[0,0,-.21]}>{lacquer()}</mesh>
        <mesh geometry={flame} position={[.10,.47,.403]} scale={[.36,.45,.51]} rotation={[0,0,-.30]}>{lacquer(sheen)}</mesh>
        {[-1,1].map(side=><group key={side} position={[side*.54,.15,.032]}>
          <mesh geometry={flame} position={[side*.025,-.111,-.080]} scale={[.42,.50,.64]} rotation={[0,0,-side*1.29]}>{lacquer(shadow)}</mesh>
          <Orb position={[side*.11,.048,.036]} scale={[.155,.286,.097]} rotation={-side*.70}>{lacquer()}</Orb>
          <Orb position={[side*.121,.067,.114]} scale={[.080,.173,.035]} rotation={-side*.70}>{face()}</Orb>
        </group>)}
        <Orb position={[0,-.039,.092]} scale={[.62,.498,.45]}>{face()}</Orb>
        {[-1,1].map(side=><group key={side}>
          <mesh geometry={horn} position={[side*.455,.305,.277]} scale={[side,1,1]} rotation={[.08,0,-side*.08]}>
            <meshPhysicalMaterial color={gold} metalness={.30} roughness={.33} clearcoat={.37}/>
          </mesh>
          <Orb position={[side*.360,-.181,.417]} scale={[.188,.123,.106]}>{face()}</Orb>
          <Orb position={[side*.414,-.166,.507]} scale={[.038,.031,.013]}><meshStandardMaterial color="#f5a155" roughness={.5}/></Orb>
          <Orb position={[side*.348,-.205,.522]} scale={[.022,.021,.012]}><meshStandardMaterial color="#f5a155" roughness={.5}/></Orb>
          <Orb position={[side*.265,.225,.478]} scale={[.100,.036,.023]} rotation={side*(appearance.eyes==='focus'?.43:.18)}>{lacquer(trim)}</Orb>
        </group>)}
        <Emblem position={[0,.278,.514]} size={.115} color={trim}/>
        <group ref={eyes} position={[0,-.018,.486]}>
          {[-1,1].map(side=><group key={side} position={[side*.225,0,0]} rotation={[0,side*.17,0]}>
            {appearance.eyes==='wink'&&side===1?<mesh position={[0,-.014,.055]}>
              <tubeGeometry args={[wink,16,.021,8,false]}/><meshStandardMaterial color={ink} roughness={.38}/>
            </mesh>:<>
              <Orb position={[0,0,.004]} scale={[.161,appearance.eyes==='focus'?.153:.182,.055]}><meshStandardMaterial color="#6b391e" roughness={.45}/></Orb>
              <Orb position={[0,-.007,.039]} scale={[.137,appearance.eyes==='focus'?.127:.159,.041]}><meshStandardMaterial color="#fff1df" roughness={.40}/></Orb>
              <Orb position={[side*-.011,-.019,.068]} scale={[.109,.130,.034]}><meshPhysicalMaterial color="#87431f" roughness={.18} clearcoat={1}/></Orb>
              <Orb position={[side*-.014,-.012,.093]} scale={[.077,.100,.024]}><meshPhysicalMaterial color="#180906" roughness={.16} clearcoat={1}/></Orb>
              <Orb position={[-.039,.043,.113]} scale={[.027,.033,.009]}><meshBasicMaterial color="#fff9f1"/></Orb>
            </>}
          </group>)}
        </group>
        <Orb position={[0,-.209,.498]} scale={[.147,.118,.073]}><meshStandardMaterial color={ink} roughness={.39}/></Orb>
        <Orb position={[0,-.252,.560]} scale={[.103,.056,.025]}><meshStandardMaterial color="#e66262" roughness={.48}/></Orb>
        {[-1,1].map(side=><mesh key={side} position={[side*.076,-.168,.554]} rotation={[0,0,Math.PI]}>
          <coneGeometry args={[.026,.060,12]}/><meshStandardMaterial color="#fff4de" roughness={.37}/>
        </mesh>)}
        <Orb position={[0,-.119,.565]} scale={[.069,.035,.035]}><meshPhysicalMaterial color="#dc7765" roughness={.34} clearcoat={.40}/></Orb>
      </group>
    </group>
  </group>;
}
