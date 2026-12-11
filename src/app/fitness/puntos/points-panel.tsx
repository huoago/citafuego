'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  BONUS_COLORS, EPOCHS, GENESIS_HASH, PALETTE_PRICE, REWARDS_PER_EPOCH, SUPPLY_CAP_POINTS,
  UNITS_PER_POINT, nextIssuanceHash, rewardUnits, type IssuanceReceipt,
} from '@/lib/fitness-points';
import styles from './points.module.css';

const endpoint='/api/fitness/points';
const number=new Intl.NumberFormat('es-PE',{maximumFractionDigits:4});
const date=new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeZone:'America/Lima'});
const points=(units:number)=>number.format(units/UNITS_PER_POINT);
type Statement={
  issued:number;serial:number;hash:string;balance:number|null;palette:boolean;receipts:IssuanceReceipt[];
  history:{serial:number|null;created_at:string;kind:'palette'|'conquest';units:number}[];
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
      let batch=snapshot.receipts;
      while (checked<snapshot.serial){
        if (!batch.length) throw new Error();
        for (const event of batch){
          if (event.serial>snapshot.serial) break;
          if (event.serial!==checked+1||event.units!==rewardUnits(event.serial)||!/^[0-9a-f]{64}$/.test(event.commitment)) throw new Error();
          head=await nextIssuanceHash(head,event.serial,event.units,event.commitment);
          if (head!==event.hash) throw new Error();
          checked=event.serial;
          sum+=event.units;
        }
        if (checked<snapshot.serial) batch=(await load(endpoint+'?after='+checked)).receipts;
      }
      if (head!==snapshot.hash||sum!==snapshot.issued) throw new Error();
      setAudit(checked ? `${number.format(checked)} emisiones verificadas frente a la regla y su cadena de huellas.` : 'Registro verificado. Aún no se han emitido puntos.');
    }catch{setAudit('No se pudo verificar el registro. Inténtalo otra vez.');}
    finally{setVerifying(false);}
  }

  const next=data?rewardUnits(data.serial+1):0;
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
          <div><dt>Emitidos</dt><dd>{points(data.issued)} / {number.format(SUPPLY_CAP_POINTS)} pts</dd></div>
          <div><dt>Ronda actual</dt><dd>{Math.min(Math.floor(data.serial/REWARDS_PER_EPOCH)+1,EPOCHS)} / {EPOCHS}</dd></div>
          <div><dt>Próxima recompensa</dt><dd>{next ? points(next)+' pts' : 'Emisión completada'}</dd></div>
        </dl>
        <progress value={data.issued/UNITS_PER_POINT} max={SUPPLY_CAP_POINTS} aria-label="Progreso de la emisión"/>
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
        <span>{item.kind==='conquest'?'Conquista #'+item.serial:'Canje de paleta'} <small>{date.format(new Date(item.created_at))}</small></span>
        <strong>{item.units>0?'+':''}{points(item.units)} pts</strong>
      </li>)}</ul>:<p>Tus recompensas y canjes aparecerán aquí.</p>}
    </section>}
  </>;
}
