'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  BONUS_COLORS, GENESIS_HASH, PALETTE_PRICE, POINTS_POOL_CAP, POINTS_V2_CAP, REWARD_POOLS,
  UNITS_PER_POINT, nextIssuanceHash, retiredUnits, rewardUnits, timeRewardUnits, type IssuanceReceipt, type PointsPool, type RewardPool,
} from '@/lib/fitness-points';
import styles from './points.module.css';

const endpoint='/api/fitness/points';
const number=new Intl.NumberFormat('es-PE',{maximumFractionDigits:10});
const date=new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeZone:'America/Lima'});
const points=(units:number)=>number.format(units/UNITS_PER_POINT);
const utcDate=new Intl.DateTimeFormat('es-PE',{dateStyle:'long',timeStyle:'short',timeZone:'UTC'});
const rewardNames={signup:'Registro verificado',referral:'Invitación aprobada',conquest:'Conquista',palette:'Canje de paleta'};
const rewardPools=Object.keys(REWARD_POOLS) as RewardPool[];
const poolLabels:Record<PointsPool,string>={
  signup:REWARD_POOLS.signup.name,referral:REWARD_POOLS.referral.name,conquest:REWARD_POOLS.conquest.name,
  reserve:'Reserva',retirement:'Retiro programado',
};
type Statement={
  issued:number;serial:number;hash:string;balance:number|null;palette:boolean;receipts:IssuanceReceipt[];
  history:{serial:number|null;created_at:string;kind:keyof typeof rewardNames;units:number}[];
  epoch:number;nextHalving:string;retiredUnits:number;pools:Record<PointsPool,number>;
};

async function load(url:string,signal?:AbortSignal):Promise<Statement> {
  const response=await fetch(url,{cache:'no-store',signal});
  if (!response.ok) throw new Error('El registro no está disponible ahora.');
  return response.json();
}

export function PointsPanel(){
  const [data,setData]=useState<Statement|null>(null);
  const [notice,setNotice]=useState('');
  const [reading,setReading]=useState(true);
  const [redeeming,setRedeeming]=useState(false);
  const [verifying,setVerifying]=useState(false);
  const [audit,setAudit]=useState('');

  useEffect(()=>{
    const request=new AbortController();
    void load(endpoint,request.signal).then(setData).catch(()=>{
      if (!request.signal.aborted) setNotice('El registro no está disponible ahora.');
    }).finally(()=>{if (!request.signal.aborted) setReading(false);});
    return ()=>request.abort();
  },[]);

  async function redeem(){
    setRedeeming(true);
    setNotice('');
    try{
      const response=await fetch(endpoint,{method:'POST'});
      if (!response.ok) throw new Error();
      const result=await response.json();
      const current=await load(endpoint);
      setData(current);
      setNotice(result.status==='ok'||result.status==='already' ? 'Paleta desbloqueada. Puedes usar sus colores en el mapa.' : 'Necesitas 8 puntos para desbloquear la paleta.');
    }catch{setNotice('No se pudo confirmar el desbloqueo. Vuelve a cargar tu saldo.');}
    finally{setRedeeming(false);}
  }

  async function verify(){
    setVerifying(true);
    setAudit('');
    try{
      const snapshot=await load(endpoint+'?after=0');
      let checked=0, sum=0, head=GENESIS_HASH;
      const totals={signup:0,referral:0,conquest:0};
      let batch=snapshot.receipts;
      while (checked<snapshot.serial){
        if (!batch.length) throw new Error();
        for (const event of batch){
          if (event.serial>snapshot.serial) break;
          const expected=event.pool!=null&&event.epoch!=null?timeRewardUnits(event.pool,event.epoch):rewardUnits(event.serial);
          if (event.serial!==checked+1||event.units!==expected||!/^[0-9a-f]{64}$/.test(event.commitment)) throw new Error();
          head=await nextIssuanceHash(head,event.serial,event.units,event.commitment,event.pool,event.epoch);
          if (head!==event.hash) throw new Error();
          checked=event.serial;
          sum+=event.units;
          totals[event.pool??'conquest']+=event.units;
        }
        if (checked<snapshot.serial) batch=(await load(endpoint+'?after='+checked)).receipts;
      }
      if (head!==snapshot.hash||sum!==snapshot.issued||snapshot.retiredUnits!==retiredUnits(snapshot.epoch)
          ||rewardPools.some(pool=>totals[pool]!==snapshot.pools[pool]||totals[pool]>POINTS_POOL_CAP*UNITS_PER_POINT)
          ||snapshot.pools.reserve!==0||snapshot.pools.retirement!==0) throw new Error();
      setAudit(checked ? `Emisiones verificadas: ${number.format(checked)}. La cadena de huellas coincide.` : 'Registro verificado. Aún no se han emitido puntos.');
    }catch{setAudit('No se pudo verificar el registro. Inténtalo otra vez.');}
    finally{setVerifying(false);}
  }

  return <>
    <div className={styles.columns}>
      <section className={styles.balance} aria-labelledby="points-balance">
        <h2 id="points-balance">Tu saldo</h2>
        {reading ? <p>Conectando…</p> : data?.balance===null ? <Link className={styles.action} href="/iniciar-sesion">Iniciar sesión</Link> : data && <p className={styles.figure}>{points(data.balance ?? 0)} <small>pts</small></p>}
        {notice&&<p role="status">{notice}</p>}
      </section>
      <section className={styles.palette} aria-labelledby="points-palette">
        <h2 id="points-palette">Paleta especial</h2>
        <div className={styles.swatches}>{BONUS_COLORS.map(swatch=><div key={swatch.color}><i style={{backgroundColor:swatch.color}}/><span>{swatch.name}</span></div>)}</div>
        {data?.palette ? <Link className={styles.action} href="/fitness/territorio">Usar en el mapa</Link> :
          <button className={styles.action} type="button" disabled={redeeming||data?.balance==null||data.balance<PALETTE_PRICE*UNITS_PER_POINT} onClick={()=>void redeem()}>Desbloquear · {PALETTE_PRICE} pts</button>}
      </section>
    </div>
    <section className={styles.supply} aria-labelledby="points-issuance">
      <h2 id="points-issuance">Emisión pública</h2>
      {data&&<>
        <dl>
          <div><dt>Tope original</dt><dd>{number.format(POINTS_V2_CAP)} pts</dd></div>
          <div><dt>Emitidos</dt><dd>{points(data.issued)} pts</dd></div>
          <div><dt>Retirados de la emisión</dt><dd>{points(data.retiredUnits)} pts</dd></div>
        </dl>
        <progress value={data.issued/UNITS_PER_POINT} max={POINTS_V2_CAP-data.retiredUnits/UNITS_PER_POINT} aria-label="Progreso de la emisión"/>
        <p><strong>Próxima reducción:</strong> {utcDate.format(new Date(data.nextHalving))} UTC</p>
        <ul aria-label="Distribución de los puntos">
          {([...rewardPools,'reserve','retirement'] as PointsPool[]).map(pool=><li key={pool}>
            <span>{poolLabels[pool]} <small>{pool==='reserve' ? 'Reservados para futuros usos' : pool==='retirement' ? points(data.retiredUnits)+' pts retirados' :
              points(data.pools[pool])+' pts emitidos · '+points(timeRewardUnits(pool,data.epoch))+' pts por recompensa'}</small></span>
            <strong>{number.format(POINTS_POOL_CAP)} pts</strong>
          </li>)}
        </ul>
        <Link href="/invitar">Abrir invitaciones →</Link>
        <details><summary>Ver huella de emisión</summary><p className={styles.hash}>{data.hash}</p></details>
        <div className={styles.actions}>
          <button type="button" onClick={()=>void verify()} disabled={verifying}>{verifying?'Verificando…':'Verificar registro'}</button>
          <a href={endpoint+'?after=0'}>Ver datos públicos (JSON)</a>
        </div>
        {audit&&<p role="status">{audit}</p>}
      </>}
    </section>
    {data&&data.balance!==null&&<section className={styles.supply} aria-labelledby="points-history"><h2 id="points-history">Movimientos recientes</h2>
      {data.history.length?<ul>{data.history.map((item,index)=><li key={item.serial ?? 'canje-'+index}>
        <span>{rewardNames[item.kind]+(item.serial ? ' #'+item.serial : '')} <small>{date.format(new Date(item.created_at))}</small></span>
        <strong>{item.units>0?'+':''}{points(item.units)} pts</strong>
      </li>)}</ul>:<p>Tus recompensas y canjes aparecerán aquí.</p>}
    </section>}
  </>;
}
