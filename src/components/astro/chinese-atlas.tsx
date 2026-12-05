'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSiteLanguage } from '@/components/site-language';
import { facePalaces, faceThirds, palmEntries, type AtlasEntry } from '@/lib/astro/chinese-atlas';
import { useAstroBrowserReady } from './birth-fields';

const observationTypes = [
  {id:'clear',zh:'清晰可见',es:'Visible'}, {id:'branched',zh:'分叉或断续',es:'Ramificado o discontinuo'},
  {id:'unclear',zh:'暂未辨明',es:'Difícil de distinguir'},
];

function Atlas({ entries, selected, onSelect, zh, mirrored = false, label, graphic, children }: {
  entries: AtlasEntry[]; selected: AtlasEntry; onSelect: (entry: AtlasEntry) => void; zh: boolean;
  mirrored?: boolean; label: string; graphic: ReactNode; children?: ReactNode;
}) {
  const lang = zh ? 0 : 1;
  return <div className="oracleAtlas">
    <div className="oracleAtlasDiagram" role="group" aria-label={label}>
      {graphic}
      {entries.map((entry,i) => <button key={entry.id} type="button" className="oracleAtlasMarker" style={{left:`${mirrored ? 100 - entry.x : entry.x}%`,top:`${entry.y}%`}}
        tabIndex={-1} aria-label={zh ? entry.zh : entry.es} aria-pressed={entry.id === selected.id} onClick={() => onSelect(entry)}><span aria-hidden="true">{i + 1}</span></button>)}
    </div>
    <div className="oracleAtlasControls">
      <div className="oracleAtlasChoices" role="group" aria-label={zh ? '按名称选择部位' : 'Elegir zona por nombre'}>
        {entries.map((entry,i) => <button key={entry.id} type="button" aria-pressed={entry.id === selected.id} onClick={() => onSelect(entry)}>
          <span aria-hidden="true">{i + 1}</span>{zh ? entry.zh : entry.es}</button>)}
      </div>
      <article className="astroReadingCard" aria-live="polite" aria-atomic="true">
        <h2>{zh ? selected.zh : selected.es}</h2>
        {!zh && <p lang="zh-Hant">{selected.zh}</p>}
        <p><strong>{selected.zone[lang]}</strong></p><p>{selected.note[lang]}</p>
      </article>
      {children}
    </div>
  </div>;
}

function PalmOutline({ active, mirrored }: { active: string; mirrored: boolean }) {
  return <svg className="oracleAtlasDrawing" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true" data-mirrored={mirrored}>
    <path className="oracleAtlasOutline" d="M107 361V329Q108 297 92 279L43 225Q25 205 36 189Q49 178 67 194L98 222L91 98Q90 78 104 75Q119 72 124 92L135 168L129 53Q129 33 145 33Q161 33 163 52L173 159L179 36Q181 16 196 18Q212 20 212 40L211 168L225 70Q228 52 244 54Q260 57 256 78L249 188L258 131Q263 113 276 117Q290 121 287 138L280 236Q277 272 252 300Q239 318 239 360Z"/>
    <path className="oracleAtlasCrease" data-active={active === 'sky'} d="M121 181Q167 200 243 173"/>
    <path className="oracleAtlasCrease" data-active={active === 'people'} d="M122 201Q187 223 236 249"/>
    <path className="oracleAtlasCrease" data-active={active === 'earth'} d="M126 196Q92 253 138 308"/>
    <ellipse className="oracleAtlasZone" data-active={active === 'center'} cx="183" cy="272" rx="23" ry="19"/>
    <path className="oracleAtlasCrease" data-active={active === 'wrist'} d="M109 344Q172 354 239 340"/>
  </svg>;
}

export function PalmAtlasTool() {
  const zh = useSiteLanguage() === 'zh';
  const ready = useAstroBrowserReady();
  const [hand,setHand] = useState<'left'|'right'>('right');
  const [entry,setEntry] = useState(palmEntries[0]);
  const [observations,setObservations] = useState<Record<string,string>>({});
  const observationKey = `${hand}:${entry.id}`;
  const count = Object.entries(observations).filter(([key,value]) => key.startsWith(`${hand}:`) && value).length;

  return <section className="astroForm" lang={zh ? 'zh-Hans' : 'es'} inert={!ready}>
    <label className="astroField">{zh ? '切换手掌（掌心朝向你）' : 'Elige la mano con la palma hacia ti'}
      <select value={hand} onChange={e => setHand(e.target.value as typeof hand)}>
        <option value="right">{zh ? '右手' : 'Derecha'}</option><option value="left">{zh ? '左手' : 'Izquierda'}</option>
      </select>
    </label>
    <Atlas entries={palmEntries} selected={entry} onSelect={setEntry} zh={zh} mirrored={hand === 'right'} label={zh ? '掌纹示意图' : 'Diagrama de la palma'} graphic={<PalmOutline active={entry.id} mirrored={hand === 'right'}/> }>
      {entry.id !== 'center' && <label className="astroField oracleAtlasObservation">{zh ? '记下这个位置的观察' : 'Anota lo que observas en esta zona'}
        <select value={observations[observationKey] ?? ''} onChange={e => setObservations({...observations,[observationKey]:e.target.value})}>
          <option value="">{zh ? '未记录' : 'Sin anotación'}</option>
          {observationTypes.map(option => <option key={option.id} value={option.id}>{zh ? option.zh : option.es}</option>)}
        </select>
      </label>}
      <p className="astroNote" aria-live="polite">{zh ? `本手已记录 ${count} 处。刷新页面后清除记录。` : `${count} zonas anotadas en esta mano. Las notas se borran al recargar.`}</p>
    </Atlas>
    <p className="astroNote">{zh ? '手相古称用于文献导览。观察在当前页面进行，无需上传照片。' : 'Atlas histórico para consultar nombres y observar la palma sin subir fotografías.'} <Link href="/astro/tradicion-fuentes#xiangshu">{zh ? '核对古籍' : 'Consultar fuentes'}</Link></p>
  </section>;
}

function FaceOutline({ third }: { third?: string }) {
  return <svg className="oracleAtlasDrawing" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true">
    <defs><clipPath id="face-atlas-outline"><path d="M62 142Q61 51 124 39Q159 29 195 39Q258 53 258 142L252 221Q247 274 211 311Q194 334 160 342Q126 334 109 311Q73 274 68 221Z"/></clipPath></defs>
    <path className="oracleAtlasOutline" d="M62 142Q61 51 124 39Q159 29 195 39Q258 53 258 142L252 221Q247 274 211 311Q194 334 160 342Q126 334 109 311Q73 274 68 221Z"/>
    {third && <g clipPath="url(#face-atlas-outline)">
      <rect className="oracleAtlasZone" data-active={third === 'upper'} x="58" y="65" width="204" height="82"/>
      <rect className="oracleAtlasZone" data-active={third === 'middle'} x="58" y="147" width="204" height="108"/>
      <rect className="oracleAtlasZone" data-active={third === 'lower'} x="58" y="255" width="204" height="88"/>
    </g>}
    <path className="oracleAtlasCrease" d="M71 103Q110 57 160 67Q208 56 249 102M93 150Q112 132 137 150M183 150Q208 132 227 150M92 179Q117 162 139 178Q117 191 92 179ZM181 178Q204 162 228 179Q203 191 181 178ZM152 172Q149 217 140 236Q153 250 161 250Q170 250 181 236M130 274Q158 262 190 274Q159 285 130 274Z"/>
  </svg>;
}

export function FaceAtlasTool() {
  const zh = useSiteLanguage() === 'zh';
  const ready = useAstroBrowserReady();
  const [mode,setMode] = useState<'thirds'|'palaces'>('thirds');
  const [entry,setEntry] = useState(faceThirds[0]);
  const entries = mode === 'thirds' ? faceThirds : facePalaces;

  return <section className="astroForm" lang={zh ? 'zh-Hans' : 'es'} inert={!ready}>
    <label className="astroField">{zh ? '图谱索引' : 'Mapa del rostro'}
      <select value={mode} onChange={e => {
        const next = e.target.value as typeof mode;
        setMode(next); setEntry((next === 'thirds' ? faceThirds : facePalaces)[0]);
      }}><option value="thirds">{zh ? '三停' : 'Tres secciones'}</option><option value="palaces">{zh ? '十二宫' : 'Doce palacios'}</option></select>
    </label>
    <Atlas entries={entries} selected={entry} onSelect={setEntry} zh={zh} label={zh ? '面部术语示意图' : 'Diagrama de términos faciales'} graphic={<FaceOutline third={mode === 'thirds' ? entry.id : undefined}/>}/>
    <p className="astroNote">{zh ? '本图采用卷 631《十二宫诀》的编排。同卷其他篇章对部分部位另有说法。无需上传照片。' : 'El esquema sigue la fórmula de los doce palacios del tomo 631. Otros textos del mismo tomo describen variantes. No requiere fotografías.'} <Link href="/astro/tradicion-fuentes#xiangshu">{zh ? '查看版本与出处' : 'Consultar ediciones y fuentes'}</Link></p>
  </section>;
}
