'use client';
import { freeAccess } from '@/lib/features/free-access';

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { useSiteLanguage } from '@/components/site-language';
import { palmEntries } from '@/lib/astro/chinese-atlas';
import { faceMarks, faceProportions, palmStates, photoProducts, type PhotoKind } from '@/lib/astro/photo-comparison';
import { useAstroBrowserReady } from './birth-fields';
import { ReportResult,usePaidReport } from './report-access';

const supported=['image/jpeg','image/png','image/webp'];
const emptyFace=()=>faceMarks.map(()=>-1);
const emptyPalm=()=>palmEntries.map(()=>0);

function PhotoPane({kind,label,zh,onChange}: {
  kind:PhotoKind;label:string;zh:boolean;onChange:(value:number[]|null)=>void;
}) {
  const id=useId();
  const [photo,setPhoto]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [values,setValues]=useState(kind==='face'?emptyFace:emptyPalm);
  const [selected,setSelected]=useState(0);
  const request=useRef(0);

  useEffect(()=>()=>{if(photo) URL.revokeObjectURL(photo);},[photo]);
  useEffect(()=>()=>{request.current++;},[]);

  function mark(index:number,value:number) {
    const next=values.map((item,i)=>i===index ? value : item);
    setValues(next);
    onChange(next);
  }

  function clear() {
    request.current++;
    setPhoto(null);
    setValues(kind==='face'?emptyFace():emptyPalm());
    setSelected(0);
    onChange(null);
  }

  async function selectFile(event:ChangeEvent<HTMLInputElement>) {
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value='';
    if(!file) return;
    const serial=++request.current;
    setError('');
    if(!supported.includes(file.type) || file.size>12*1024*1024) {
      setError(zh?'请选择 12 MB 以下的 JPG、PNG 或 WebP 照片。':'Elige una foto JPG, PNG o WebP de hasta 12 MB.');
      return;
    }
    const url=URL.createObjectURL(file);
    const local=new Image();
    try {
      local.src=url;
      await local.decode();
      if(local.naturalWidth<240 || local.naturalHeight<300 || local.naturalWidth*local.naturalHeight>40_000_000) {
        throw Error('dimensions');
      }
      if(serial!==request.current) {URL.revokeObjectURL(url);return;}
      setPhoto(url);
      setValues(kind==='face'?emptyFace():emptyPalm());
      setSelected(0);
      onChange(null);
    } catch {
      URL.revokeObjectURL(url);
      if(serial===request.current) setError(zh?'照片无法读取或过小。请使用至少 240 × 300 像素的竖向照片。':
        'No se pudo leer la foto. Elige una imagen vertical de al menos 240 × 300 píxeles.');
    }
  }

  return <fieldset className="astroComparePane">
    <legend>{label}</legend>
    <div className="astroCompareInputs">
      <label htmlFor={id+'-camera'}>{zh?'拍照':'Tomar foto'}<input id={id+'-camera'} type="file" accept={supported.join(',')} capture={kind==='face'?'user':'environment'} onChange={selectFile}/></label>
      <label htmlFor={id+'-file'}>{zh?'选择照片':'Elegir foto'}<input id={id+'-file'} type="file" accept={supported.join(',')} onChange={selectFile}/></label>
    </div>
    {error&&<p className="astroError" role="alert">{error}</p>}
    {photo&&<>
      <div className="astroComparePhoto">
        {/* eslint-disable-next-line @next/next/no-img-element -- The source is a local browser object URL. */}
        <img src={photo} alt={label} draggable={false}/>
        {kind==='face'&&<>
          <button type="button" className="astroMarkSurface"
            aria-label={zh?'在照片上定位所选标记':'Marcar el punto seleccionado en la foto'}
            onClick={event=>{
              if(!event.detail) return;
              const box=event.currentTarget.getBoundingClientRect();
              mark(selected,Math.max(0,Math.min(1000,Math.round(1000*(event.clientY-box.top)/box.height))));
              setSelected(Math.min(3,selected+1));
            }}/>
          {values.map((value,i)=>value>=0&&<span key={i} className="astroCompareLine" aria-hidden="true" style={{top:value/10+'%'}}>{i+1}</span>)}
        </>}
      </div>
      {kind==='face' ? <div className="astroFields">
        <label>{zh?'定位点':'Punto de referencia'}<select value={selected} onChange={e=>setSelected(Number(e.target.value))}>
          {faceMarks.map((marker,i)=><option value={i} key={marker.es}>{i+1}. {zh?marker.zh:marker.es}</option>)}
        </select></label>
        <label>{zh?'用滑块调整高度':'Ajustar altura con el control'}
          <input type="range" min={0} max={1000} value={values[selected]<0?500:values[selected]} onChange={e=>mark(selected,Number(e.target.value))}/>
        </label>
        <p className="astroNote" aria-live="polite">{values.filter(value=>value>=0).length}/4 {zh?'已标记':'marcados'}</p>
      </div> : <div className="astroFields">
        {palmEntries.map((entry,i)=><label key={entry.id}>{zh?entry.zh:entry.es}
          <select value={values[i]} onChange={e=>mark(i,Number(e.target.value))}>
            {palmStates.map((status,index)=><option value={index} key={status.es}>{zh?status.zh:status.es}</option>)}
          </select>
        </label>)}
      </div>}
      <button type="button" className="ghostButton" onClick={clear}>{zh?'移除照片':'Quitar foto'}</button>
    </>}
  </fieldset>;
}

export function PhotoComparison({kind,order}: {kind:PhotoKind;order?:string}) {
  const zh=useSiteLanguage()==='zh';
  const ready=useAstroBrowserReady();
  const [first,setFirst]=useState<number[]|null>(null);
  const [second,setSecond]=useState<number[]|null>(null);
  const product=photoProducts[kind];
  const access=usePaidReport(product,order);
  const complete=[first,second].every(side=>side&&(kind==='face'?faceProportions(side):side.filter(Boolean).length>=2));
  const title=kind==='face' ? (zh?'双照片面部对照':'Comparación de dos retratos') : (zh?'左右掌纹照片对照':'Comparación de las dos palmas');
  return <section className="astroForm" aria-label={title}>
    <h2>{title}</h2>
    <p className="astroNote">{zh?'使用你本人的照片。图片只在当前浏览器显示。报告服务仅接收标记位置和观察选项。':
      'Usa fotografías tuyas. Las imágenes se quedan en este navegador. El informe sólo recibe tus marcas y observaciones.'}</p>
    <p className="astroNote">{kind==='face' ?
      (zh?'两张正面照保持相同距离和光线。按由上至下标记发际、眉部、鼻底与下巴。':'Usa dos retratos frontales con luz y distancia similares. Marca de arriba abajo cabello, cejas, base de la nariz y mentón.') :
      (zh?'分别拍摄左右掌心，保留腕部。对照下方图谱，每只手记录至少两处。':'Fotografía cada palma abierta con la muñeca visible. Consulta el atlas de abajo y registra como mínimo dos zonas por mano.')}</p>
    {(!order || !access.report) && <div inert={!ready}>
      <div className="astroCompareGrid">
        <PhotoPane kind={kind} label={kind==='face'?'A':zh?'左手':'Mano izquierda'} zh={zh} onChange={setFirst}/>
        <PhotoPane kind={kind} label={kind==='face'?'B':zh?'右手':'Mano derecha'} zh={zh} onChange={setSecond}/>
      </div>
      <button type="button" className="ctaButton" disabled={!complete||access.busy} onClick={()=>{
        if(first&&second) void access.generate({a:first.join(','),b:second.join(',')});
      }}>{order?(zh?'生成并保存完整报告':'Crear y guardar informe completo'):freeAccess?(zh?'生成完整免费报告':'Generar informe completo gratis'):(zh?'生成免费报告预览':'Generar vista previa gratuita')}</button>
    </div>}
    <ReportResult sku={product} order={order} access={access}/>
  </section>;
}
