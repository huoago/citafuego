import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {createPortal} from 'react-dom';
import {useSiteLanguage} from '@/components/site-language';
import {SHOP_PRODUCTS,formatPEN} from '@/lib/shop/catalog';
import {PRODUCT_I18N} from '@/lib/shop/i18n';
import {freeAccessLabel,shopFreeAccess} from '@/lib/features/free-access';
import {ShopProductActions} from '@/components/shop/add-to-cart-button';
import {design} from './models';
import {createScene} from './scene';
import css from './viewer.module.css';

const labels={
 es:'Girar|Separar|Pasar hoja|Transparencia|Frente|Reverso|Arriba|Interior|Restablecer|Acercar|Alejar|Pausa|Fondo|Pantalla completa|Cerrar|Personalizar|Ver producto|Soporte|Papel|Muestra pública|Detalle|Uso personal · Vista ilustrativa|Arrastra para girar · Dos dedos para mover y ampliar|Movimiento con cámara local|Sin cámara · Usa los controles|Solo entretenimiento|Reunir',
 en:'Rotate|Separate|Turn sheet|Transparency|Front|Back|Top|Inside|Reset|Zoom in|Zoom out|Pause|Background|Fullscreen|Close|Customize|View product|Base|Paper|Public sample|Detail|Personal use · Illustrative view|Drag to rotate · Two fingers to move and zoom|Local camera motion|Camera unavailable · Use controls|Entertainment only|Assemble',
 pt:'Girar|Separar|Virar folha|Transparência|Frente|Verso|Topo|Interior|Reiniciar|Ampliar|Reduzir|Pausa|Fundo|Tela cheia|Fechar|Personalizar|Ver produto|Base|Papel|Amostra pública|Detalhe|Uso pessoal · Vista ilustrativa|Arraste para girar · Dois dedos para mover e ampliar|Movimento com câmera local|Sem câmera · Use os controles|Só entretenimento|Montar',
 zh:'自动旋转|分层|翻动样张|透视|正面|背面|顶部|内部|重置|放大|缩小|暂停|背景|全屏|关闭|立即定制|查看商品|衬底|纸张|公开样张|装饰|限个人使用 · 展示效果示意|拖动旋转 · 双指平移和缩放|本地摄像头动作控制|摄像头不可用，请使用按钮|仅供娱乐|重组'
};
export default function Viewer({sku,canBuy,price,close}:{sku:string;canBuy:boolean;price?:number;close:()=>void}){
 const lang=useSiteLanguage(),t=labels[lang].split('|');
 const p=SHOP_PRODUCTS.find(row=>row.sku===sku)!,d=design(sku)!;
 const title={es:p.name,en:p.en,...PRODUCT_I18N[sku]}[lang]||p.name;
 const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null),scene=useRef<ReturnType<typeof createScene>|null>(null);
 const [part,select]=useState(2),[light,theme]=useState(false),[play,run]=useState(false),[split,expand]=useState(false),[flat,mode]=useState(false),[camera,setCamera]=useState(0);
 const control=useRef<AbortController|null>(null);
 function stop(){control.current?.abort();setCamera(0)}
 async function start(){
  if(camera===1)return stop();
  const c=new AbortController();control.current=c;setCamera(1);
  try{const {motion}=await import('./motion');if(!c.signal.aborted)await motion((x,z)=>{scene.current?.rotate(x);scene.current?.zoom(z)},c.signal)}
  catch{if(!c.signal.aborted)setCamera(-1)}
 }
 useEffect(()=>{
  const el=dialog.current!;el.showModal();
  const hidden=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{document.removeEventListener('visibilitychange',hidden);control.current?.abort();el.close()};
 },[]);
 useEffect(()=>{
  if(flat)return;
  function fail(){stop();mode(true)}
  try{scene.current=createScene(canvas.current!,design(sku)!,select,fail)}
  catch{fail()}
  return ()=>{scene.current?.dispose();scene.current=null};
 },[flat,sku]);
 function action(i:number){
  if(i===0)run(!play);
  if(i===1)expand(!split);
  if(i===2||i===7)expand(true);
  if(i>=4&&i<=6||i===8)expand(false);
  if(i===8){run(false);select(2)}
  scene.current?.action(i);
 }
 return createPortal(<dialog ref={dialog} className={css.viewer} data-light={light} aria-label={title} onCancel={close}
 onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();scene.current?.rotate(e.key==='ArrowLeft'?-.2:.2)}if(e.key==='+'||e.key==='-')action(e.key==='+'?9:10)}}>
 <div className={css.shell}>
 <div className={css.stage} style={{background:'radial-gradient(ellipse at 50% 45%,'+d.color+'66,transparent 72%)'}}>
 <div className={css.bar}><button onClick={()=>theme(!light)}>{t[12]}</button>
 {document.fullscreenEnabled&&<button onClick={()=>{void (document.fullscreenElement?document.exitFullscreen():dialog.current!.requestFullscreen()).catch(()=>{})}}>{t[13]}</button>}
 <button onClick={()=>{stop();mode(!flat);run(false);expand(false)}}>{flat?'3D':'2D'}</button>
 <button aria-label={t[14]} onClick={close}>×</button></div>
 {flat?<Image src={d.url} unoptimized width={480} height={680} alt={title}/>:<canvas ref={canvas} aria-label={title} tabIndex={0}/>}
 {!flat&&<div className={css.bar}>{[4,5,6,7,9,10].map(i=><button key={i} onClick={()=>action(i)}>{t[i]}</button>)}</div>}
 </div>
 <div className={css.panel}>
 <small>{sku}</small><h2>{title}</h2>
 <strong>{shopFreeAccess?freeAccessLabel[lang]:canBuy&&price?formatPEN(price):null} · {p.formats}</strong>
 {lang==='es'&&<p>{p.desc}</p>}
 <p>{t[21]} {p.category==='astro'&&' · '+t[25]}</p>
 {!flat&&<><output aria-live="polite">0{part+1}　{t[17+part]} · {part===2?p.formats:d.kind}</output>
 <p>{t[22]}</p><div className={css.bar}>
 {[0,1,2,3,8].map(i=><button key={i} onClick={()=>action(i)}>{t[i===0&&play?11:i===1&&split?26:i]}</button>)}
 <button aria-pressed={camera===1} onClick={start}>{camera<0?t[24]:t[23]} {camera===1?'●':''}</button></div></>}
 <a className={css.cta} href={'/shop/'+p.slug+(shopFreeAccess?'/descarga':'')}>{t[shopFreeAccess?15:16]} ↗</a>
 {canBuy&&<ShopProductActions sku={sku} slug={p.slug} canCart canBuy/>}
 </div></div></dialog>,document.body);
}
