'use client';
import {ResultEmailDraft} from '@/components/gifts/result-email-draft';
import {useState,useRef} from 'react';
import Link from 'next/link';

// Sorteador de Nombres — runs entirely in the browser (Web Crypto), no DB, no sign-up.
function pickCrypto(arr:string[]):string{
  const buf=new Uint32Array(1);
  crypto.getRandomValues(buf);
  return arr[buf[0]%arr.length];
}

export function SorteadorTool(){
  const [names,setNames]=useState<string[]>([]);
  const [text,setText]=useState('');
  const [pool,setPool]=useState<string[]>([]);
  const [history,setHistory]=useState<string[]>([]);
  const [last,setLast]=useState<string|null>(null);
  const [allowRepeat,setAllowRepeat]=useState(false);
  const [full,setFull]=useState(false);
  const fileRef=useRef<HTMLInputElement>(null);

  function load(){
    const list=text.split(/\r?\n|,|;/).map(s=>s.trim()).filter(Boolean);
    setNames(list);setPool(list);setHistory([]);setLast(null);
  }
  async function loadFile(f:File){
    const content=await f.text();
    setText(content);load();
  }
  function drawOne(){
    if(!pool.length){setLast('(no quedan nombres)');return;}
    const n=pickCrypto(pool);
    setLast(n);setHistory(h=>[...h,n]);
    if(!allowRepeat)setPool(p=>p.filter(x=>x!==n));
  }
  function drawMany(count:number){
    const out:string[]=[];
    const working=[...pool];
    for(let i=0;i<count&&working.length;i++){
      const n=pickCrypto(working);
      out.push(n);setHistory(h=>[...h,n]);
      if(!allowRepeat)working.splice(working.indexOf(n),1);
    }
    setPool(working);setLast(out.join(' · '));
  }
  function reset(){setPool(names);setHistory([]);setLast(null);}
  function undo(){
    if(!history.length)return;
    const lastItem=history[history.length-1];
    setHistory(h=>h.slice(0,-1));
    if(!allowRepeat&&lastItem)setPool(p=>[...p,lastItem]);
    setLast('(deshecho: '+lastItem+')');
  }

  return <div className="giftPanel">
    <label>Nombres (uno por línea o separados por coma)<textarea rows={6} value={text} onChange={e=>setText(e.target.value)} placeholder={'María\nJuan\nRosa'}/></label>
    <div className="marketingActions">
      <button className="ctaButton" onClick={load}>Cargar nombres</button>
      <button className="ghostButton" onClick={()=>fileRef.current?.click()}>Importar TXT/CSV</button>
      <input ref={fileRef} type="file" accept=".txt,.csv" hidden onChange={e=>{const f=e.target.files?.[0];if(f)loadFile(f);}}/>
    </div>
    <label className="checkboxRow"><input type="checkbox" checked={allowRepeat} onChange={e=>setAllowRepeat(e.target.checked)}/><span>Permitir repetir nombres</span></label>
    <div className="giftShareBar">
      <button className="giftShareBtn" onClick={drawOne}>Sacar 1</button>
      <button className="giftShareBtn" onClick={()=>drawMany(3)}>Sacar 3</button>
      <button className="giftShareBtn" onClick={()=>drawMany(5)}>Sacar 5</button>
      <button className="giftShareBtn" onClick={undo}>Deshacer</button>
      <button className="giftShareBtn" onClick={reset}>Reiniciar</button>
      <button className="giftShareBtn" onClick={()=>setFull(f=>!f)}>{full?'Salir pantalla completa':'Pantalla completa'}</button>
    </div>
    {last?<div className="giftSecretCard"><h2>{last}</h2></div>:null}
    <p className="giftHint">{pool.length} disponibles · {history.length} sorteados</p>
    {history.length>0?<div className="giftStickerRow">{history.map((h,i)=><span key={i} className="giftParticipantChip">{h}</span>)}</div>:null}
    {history.length>0 && <ResultEmailDraft subject="Resultado del sorteo · CitaFuego Gifts" body={history.join('\n')}/>}
    <p><Link href="/gifts/ruleta-de-nombres">Ruleta de nombres</Link> · <Link href="/gifts/amigo-secreto">Amigo Secreto</Link></p>
  </div>;
}
