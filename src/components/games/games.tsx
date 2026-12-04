'use client';
import { useState } from 'react';
import { shuffle, cryptoIndex } from '@/lib/tools/engine';

// --- Tic Tac Toe (local 2-player + simple minimax AI) ---
function minimax(b:string[], ai:string, hu:string): number {
  const win = (p:string)=> { const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]; return L.some(([x,y,z])=>b[x]===p&&b[y]===p&&b[z]===p); };
  if(win(ai))return 1;if(win(hu))return -1;if(b.every(x=>x!==''))return 0;
  const moves=b.map((v,i)=>v===''?i:-1).filter(i=>i>=0);
  const turn = b.filter(x=>x!=='').length%2===0?ai:hu;
  let best = turn===ai?-Infinity:Infinity;
  for(const m of moves){const nb=[...b];nb[m]=turn;const s=minimax(nb,ai,hu);best=turn===ai?Math.max(best,s):Math.min(best,s);}
  return best;
}
export function TicTacToe(){
  const [b,setB]=useState<string[]>(Array(9).fill(''));
  const [mode,setMode]=useState<'ai'|'2p'>('ai');
  const [winner,setWinner]=useState('');
  const hu='X',ai='O';
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function checkWin(bd:string[]):string{for(const [a,c,d] of lines)if(bd[a]&&bd[a]===bd[c]&&bd[a]===bd[d])return bd[a];return bd.every(x=>x!=='')?'T':'';}
  function play(i:number){
    if(b[i]||winner)return;
    const nb=[...b];nb[i]=hu;const w=checkWin(nb);setB(nb);
    if(w){setWinner(w);return;}
    if(mode==='ai'){const moves=nb.map((v,j)=>v===''?j:-1).filter(j=>j>=0);let best=-Infinity,bm=moves[0];for(const m of moves){const nb2=[...nb];nb2[m]=ai;const s=minimax(nb2,ai,hu);if(s>best){best=s;bm=m;}}const nb3=[...nb];nb3[bm]=ai;const w2=checkWin(nb3);setB(nb3);if(w2)setWinner(w2);}
    else{const w3=checkWin(nb);if(w3)setWinner(w3);}
  }
  function reset(){setB(Array(9).fill(''));setWinner('');}
  return <div className="giftPanel">
    <div className="giftShareBar"><button className={`giftShareBtn ${mode==='ai'?'selected':''}`} onClick={()=>{setMode('ai');reset();}}>vs IA</button><button className={`giftShareBtn ${mode==='2p'?'selected':''}`} onClick={()=>{setMode('2p');reset();}}>2 jugadores</button><button className="ghostButton" onClick={reset}>Reiniciar</button></div>
    <div className="giftTicTac">{b.map((v,i)=><button key={i} onClick={()=>play(i)} className={v==='X'?'x':v==='O'?'o':''}>{v}</button>)}</div>
    {winner?<div className="giftSecretCard"><h2>{winner==='T'?'Empate':`Gana ${winner==='X'?'X':'O'}`}</h2></div>:null}
  </div>;
}

// --- Memory game ---
const EMOJIS=['🐶','🐱','🐰','🦊','🐼','🐧','🦄','🐙'];
export function MemoryGame(){
  const [cards,setCards]=useState<string[]>([]);
  const [flipped,setFlipped]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [moves,setMoves]=useState(0);
  function start(){const deck=shuffle([...EMOJIS,...EMOJIS]);setCards(deck);setFlipped([]);setMatched([]);setMoves(0);}
  function flip(i:number){if(flipped.length===2||flipped.includes(i)||matched.includes(i))return;const nf=[...flipped,i];setFlipped(nf);if(nf.length===2){setMoves(m=>m+1);if(cards[nf[0]]===cards[nf[1]]){setMatched(m=>[...m,...nf]);setFlipped([]);}else{setTimeout(()=>setFlipped([]),700);}}}
  if(!cards.length)return <div className="giftPanel"><button className="ctaButton" onClick={start}>Comenzar partida</button></div>;
  return <div className="giftPanel">
    <p className="giftHint">Movimientos: {moves} · {matched.length/2}/{EMOJIS.length} pares</p>
    <div className="giftMemory">{cards.map((c,i)=><button key={i} onClick={()=>flip(i)} className={matched.includes(i)?'matched':flipped.includes(i)?'flipped':''}>{matched.includes(i)||flipped.includes(i)?c:'❓'}</button>)}</div>
    {matched.length===cards.length?<div className="giftSecretCard"><h2>¡Completado en {moves} movimientos!</h2></div>:null}
    <button className="ctaButton" onClick={start}>Nueva partida</button>
  </div>;
}

// --- Rock Paper Scissors ---
export function RockPaperScissors(){
  const [pick,setPick]=useState('');const [cpu,setCpu]=useState('');const [score,setScore]=useState({u:0,c:0});
  const opts=['✊','✋','✌️'];
  function play(u:number){const c=cryptoIndex(3);setPick(opts[u]);setCpu(opts[c]);const r=(u-c+3)%3;if(r===1)setScore(s=>({...s,u:s.u+1}));else if(r===2)setScore(s=>({...s,c:s.c+1}));}
  return <div className="giftPanel">
    <div className="giftShareBar">{opts.map((o,i)=><button key={o} className="giftShareBtn" onClick={()=>play(i)}>{o}</button>)}</div>
    {pick?<div className="giftSecretCard"><h2>{pick} vs {cpu}</h2></div>:null}
    <p className="giftHint">Tú {score.u} · CPU {score.c}</p>
  </div>;
}
