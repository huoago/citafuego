'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { z } from 'zod';
import { artworkPdf, canvasBlob, downloadArtwork, drawGiftFrame, GIFT_THEMES, wrapArtworkText } from '@/lib/gifts/artwork';

const key = 'cf-canvas-studio-v1';
const width = 1080;
const height = 1350;
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const nodeSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(['text', 'rectangle', 'ellipse', 'image']),
  x: z.number().min(-5000).max(5000),
  y: z.number().min(-5000).max(5000),
  w: z.number().min(12).max(1700),
  h: z.number().min(12).max(1700),
  fill: color,
  content: z.string().max(450_000),
  opacity: z.number().min(0.1).max(1).default(1),
}).refine((node) => node.kind === 'image'
  ? /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(node.content)
  : node.content.length <= 300);
const sceneSchema = z.object({ theme: z.number().int().min(0).max(GIFT_THEMES.length - 1), nodes: z.array(nodeSchema).max(30) })
  .refine((scene) => new Set(scene.nodes.map(({ id }) => id)).size === scene.nodes.length);
type Scene = z.infer<typeof sceneSchema>;
type SceneNode = Scene['nodes'][number];
type Point = { x: number; y: number };
const blank: Scene = { theme: 0, nodes: [] };

function readScene(value: string | null): Scene | null {
  if (!value || value.length > 2_000_000) return null;
  try {
    const result = sceneSchema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function renderScene(scene: Scene) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('canvas unavailable');
  drawGiftFrame(ctx, GIFT_THEMES[scene.theme], width, height);
  for (const node of scene.nodes) {
    const { x, y, w, h } = node;
    ctx.save();
    ctx.globalAlpha = node.opacity;
    ctx.fillStyle = node.fill;
    if (node.kind === 'rectangle') ctx.fillRect(x, y, w, h);
    if (node.kind === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (node.kind === 'image') ctx.drawImage(await loadImage(node.content), x, y, w, h);
    if (node.kind === 'text') {
      ctx.font = '700 ' + h + 'px ' + GIFT_THEMES[scene.theme].font;
      ctx.textBaseline = 'top';
      wrapArtworkText(ctx, node.content, w).forEach((line, index) => ctx.fillText(line, x, y + index * h * 1.2));
    }
    ctx.restore();
  }
  return canvas;
}

export function CanvasStudio() {
  const [stack, setStack] = useState<Scene[]>([blank]);
  const [index, setIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [storageNotice, setStorageNotice] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [grid, setGrid] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const svg = useRef<SVGSVGElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const background = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ start: Point; ids: string[]; pan: Point } | null>(null);
  const scene = stack[index];
  const active = scene.nodes.find((node) => node.id === selected[0]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const recovered = readScene(localStorage.getItem(key));
        if (recovered) setStack([recovered]);
      } catch {
        setStorageNotice('El almacenamiento del navegador no está disponible.');
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        const content = JSON.stringify(scene);
        if (content.length > 2_000_000) throw Error('project size');
        localStorage.setItem(key, content);
        setStorageNotice('Guardado en este navegador.');
      } catch {
        setStorageNotice('El guardado local no está disponible. Descarga el proyecto JSON para conservarlo.');
      }
    }, 160);
    return () => clearTimeout(timer);
  }, [scene, hydrated]);
  useEffect(() => {
    const context = background.current?.getContext('2d');
    if (context) drawGiftFrame(context, GIFT_THEMES[scene.theme], width, height);
  }, [scene.theme]);

  function commit(next: Scene) {
    const updated = [...stack.slice(Math.max(0, index - 28), index + 1), next];
    setStack(updated);
    setIndex(updated.length - 1);
  }

  function updateActive(changes: Partial<SceneNode>) {
    if (active) commit({ ...scene, nodes: scene.nodes.map((node) => node.id === active.id ? { ...node, ...changes } : node) });
  }

  function add(kind: SceneNode['kind'], content = '', size?: Point) {
    if (scene.nodes.length >= 30) { setNotice('Puedes añadir hasta 30 capas.'); return; }
    const node: SceneNode = {
      id: crypto.randomUUID(), kind, content,
      x: 120 + scene.nodes.length % 8 * 36, y: 240 + scene.nodes.length % 8 * 50,
      w: size?.x ?? (kind === 'text' ? 750 : 230), h: size?.y ?? (kind === 'text' ? 72 : 200),
      fill: kind === 'text' ? '#fff3e8' : '#d6894d', opacity: 1,
    };
    commit({ ...scene, nodes: [...scene.nodes, node] });
    setSelected([node.id]);
    setNotice('');
  }

  async function addImage(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5_242_880) throw Error('invalid image');
      const bitmap = await createImageBitmap(file, { resizeWidth: 640, resizeQuality: 'high' });
      try {
        const canvas = document.createElement('canvas');
        const factor = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * factor));
        canvas.height = Math.max(1, Math.round(bitmap.height * factor));
        const context = canvas.getContext('2d');
        if (!context) throw Error('canvas unavailable');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        add('image', canvas.toDataURL('image/jpeg', 0.76), { x: Math.max(12, canvas.width), y: Math.max(12, canvas.height) });
      } finally { bitmap.close(); }
    } catch {
      setNotice('Elige una foto JPG, PNG o WebP de hasta 5 MB.');
    } finally { setBusy(false); }
  }

  function deleteSelected() {
    if (!selected.length) return;
    commit({ ...scene, nodes: scene.nodes.filter(({ id }) => !selected.includes(id)) });
    setSelected([]);
  }

  function duplicate() {
    const targets = scene.nodes.filter(({ id }) => selected.includes(id));
    if (!targets.length || targets.length + scene.nodes.length > 30) return;
    const copies = targets.map((node) => ({ ...node, id: crypto.randomUUID(), x: Math.min(5000, node.x + 40), y: Math.min(5000, node.y + 40) }));
    commit({ ...scene, nodes: [...scene.nodes, ...copies] });
    setSelected(copies.map(({ id }) => id));
  }

  function moveLayer(direction: number) {
    if (!active) return;
    const nodes = [...scene.nodes];
    const old = nodes.indexOf(active);
    const next = old + direction;
    if (next < 0 || next === nodes.length) return;
    [nodes[old], nodes[next]] = [nodes[next], nodes[old]];
    commit({ ...scene, nodes });
  }

  function toStage(clientX: number, clientY: number): Point {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { x, y };
  }

  function pointDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || busy) return;
    const id = (event.target as Element).closest('[data-layer]')?.getAttribute('data-layer');
    const ids = id ? (event.shiftKey ? (selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]) : (selected.includes(id) ? selected : [id])) : [];
    setSelected(ids);
    if (id && !ids.length) return;
    drag.current = { start: toStage(event.clientX, event.clientY), ids, pan };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointMove(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const { start, ids, pan: initialPan } = drag.current;
    const end = toStage(event.clientX, event.clientY);
    if (ids.length) setOffset({ x: (end.x - start.x) / zoom, y: (end.y - start.y) / zoom });
    else setPan({ x: initialPan.x + end.x - start.x, y: initialPan.y + end.y - start.y });
  }

  function pointUp(event: PointerEvent<SVGSVGElement>) {
    const move = drag.current;
    if (move && move.ids.length) {
      const end = toStage(event.clientX, event.clientY);
      const change = { x: (end.x - move.start.x) / zoom, y: (end.y - move.start.y) / zoom };
      const align = (value: number) => Math.max(-5000, Math.min(5000, grid ? Math.round(value / 20) * 20 : Math.round(value)));
      if (Math.abs(change.x) > 2 || Math.abs(change.y) > 2) commit({
        ...scene,
        nodes: scene.nodes.map((node) => move.ids.includes(node.id) ? { ...node, x: align(node.x + change.x), y: align(node.y + change.y) } : node),
      });
    }
    drag.current = null;
    setOffset({ x: 0, y: 0 });
  }

  async function save(format: 'png' | 'jpg' | 'webp' | 'pdf' | 'json') {
    setBusy(true);
    setNotice('');
    try {
      if (format === 'json') downloadArtwork(new Blob([JSON.stringify(scene)], { type: 'application/json' }), 'citafuego-canvas.json');
      else {
        const surface = await renderScene(scene);
        const type = format === 'jpg' ? 'image/jpeg' : 'image/' + format;
        const file = format === 'pdf' ? await artworkPdf([surface]) : await canvasBlob(surface, type);
        if (format === 'webp' && file.type !== type) throw Error('webp unavailable');
        downloadArtwork(file, 'citafuego-canvas.' + format);
      }
    } catch { setNotice('No se pudo descargar este formato en tu navegador.'); }
    finally { setBusy(false); }
  }

  return <div ref={workspace} className="creativeWorkspace" onKeyDown={(event) => {
    if ((event.target as Element).closest('input,textarea,select')) return;
    if (event.key === 'Delete') { event.preventDefault(); deleteSelected(); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      setIndex(Math.max(0, Math.min(stack.length - 1, index + (event.shiftKey ? 1 : -1))));
    }
  }}>
    <div className="creativeToolbar">
      <button className="ghostButton" disabled={!hydrated || busy} onClick={() => add('text', 'Felices fiestas')}>Texto</button>
      <button className="ghostButton" disabled={!hydrated || busy} onClick={() => add('rectangle')}>Rectángulo</button>
      <button className="ghostButton" disabled={!hydrated || busy} onClick={() => add('ellipse')}>Óvalo</button>
      <label>Foto<input type="file" accept="image/jpeg,image/png,image/webp" disabled={!hydrated || busy} onChange={(event) => { void addImage(event.target.files?.[0]); event.target.value = ''; }} /></label>
      <label>Fondo<select value={scene.theme} disabled={!hydrated || busy} onChange={(event) => commit({ ...scene, theme: Number(event.target.value) })}>{GIFT_THEMES.map((theme, i) => <option key={theme.id} value={i}>{theme.label}</option>)}</select></label>
    </div>
    <div className="creativeEditor">
      <div>
        <svg ref={svg} className="creativeStage" aria-label="Área de diseño" viewBox="0 0 1380 1650" onPointerDown={pointDown} onPointerMove={pointMove} onPointerUp={pointUp} onPointerCancel={() => { drag.current = null; setOffset({ x: 0, y: 0 }); }}>
          <defs><pattern id="creative-grid" width={20} height={20} patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1" /></pattern></defs>
          <g transform={'translate(' + (150 + pan.x) + ' ' + (150 + pan.y) + ') scale(' + zoom + ')'}>
            <foreignObject width={width} height={height} pointerEvents="none"><canvas ref={background} width={width} height={height} /></foreignObject>
            {grid && <rect width={width} height={height} fill="url(#creative-grid)" pointerEvents="none" />}
            {scene.nodes.map((node) => {
              const isSelected = selected.includes(node.id);
              const x = node.x + (isSelected ? offset.x : 0);
              const y = node.y + (isSelected ? offset.y : 0);
              return <g key={node.id} data-layer={node.id} transform={'translate(' + x + ' ' + y + ')'} opacity={node.opacity}>
                {node.kind === 'rectangle' && <rect width={node.w} height={node.h} fill={node.fill} />}
                {node.kind === 'ellipse' && <ellipse cx={node.w / 2} cy={node.h / 2} rx={node.w / 2} ry={node.h / 2} fill={node.fill} />}
                {node.kind === 'image' && <image href={node.content} width={node.w} height={node.h} preserveAspectRatio="none" />}
                {node.kind === 'text' && <foreignObject width={node.w} height={Math.max(node.h * 2, 500)} style={{ pointerEvents: 'none' }}>
                  <div style={{ color: node.fill, fontFamily: GIFT_THEMES[scene.theme].font, fontSize: node.h, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', width: node.w }}>{node.content}</div>
                </foreignObject>}
                <rect width={node.w} height={node.h} fill="transparent" stroke={isSelected ? '#6ee7f9' : 'none'} strokeWidth="4" />
              </g>;
            })}
          </g>
        </svg>
        <div className="creativeToolbar">
          <label>Zoom<input type="range" min={0.2} max={3} step={0.05} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
          <label className="checkboxRow"><input type="checkbox" checked={grid} onChange={(event) => setGrid(event.target.checked)} />Cuadrícula y ajuste</label>
          <button className="ghostButton" onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }}>Centrar vista</button>
          <button className="ghostButton" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen()?.catch(() => setNotice('Pantalla completa no disponible.')); else if (workspace.current?.requestFullscreen) void workspace.current.requestFullscreen().catch(() => setNotice('Pantalla completa no disponible.')); }}>Pantalla completa</button>
        </div>
      </div>
      <section className="giftPanel">
        <h2>Capas</h2>
        <div className="creativeLayers">{scene.nodes.map((node, layer) => <button key={node.id} className="giftShareBtn" aria-pressed={selected.includes(node.id)} onClick={(event) => setSelected(event.shiftKey ? (selected.includes(node.id) ? selected.filter((id) => id !== node.id) : [...selected, node.id]) : [node.id])}>{layer + 1} · {node.kind === 'text' ? node.content.slice(0, 24) : node.kind === 'image' ? 'Foto' : 'Figura'}</button>)}</div>
        {active && <>
          {active.kind === 'text' && <label>Texto de la capa<textarea maxLength={300} value={active.content} onChange={(event) => updateActive({ content: event.target.value })} /></label>}
          <div className="giftRow2">
            <label>{active.kind === 'text' ? 'Tamaño de letra' : 'Alto'}<input type="range" min={12} max={active.kind === 'text' ? 180 : 1200} value={active.h} onChange={(event) => updateActive({ h: Number(event.target.value) })} /></label>
            <label>Ancho<input type="range" min={12} max={1600} value={active.w} onChange={(event) => updateActive({ w: Number(event.target.value) })} /></label>
            {active.kind !== 'image' && <label>Color<input type="color" value={active.fill} onChange={(event) => updateActive({ fill: event.target.value })} /></label>}
            <label>Opacidad<input type="range" min={0.1} max={1} step={0.05} value={active.opacity} onChange={(event) => updateActive({ opacity: Number(event.target.value) })} /></label>
          </div>
          <div className="creativeToolbar">
            <button className="giftShareBtn" onClick={() => moveLayer(1)}>Subir capa</button>
            <button className="giftShareBtn" onClick={() => moveLayer(-1)}>Bajar capa</button>
            <button className="giftShareBtn" onClick={duplicate}>Duplicar</button>
            <button className="giftShareBtn" onClick={deleteSelected}>Eliminar</button>
          </div>
        </>}
        <div className="creativeToolbar">
          <button className="giftShareBtn" disabled={index === 0} onClick={() => setIndex(index - 1)}>Deshacer</button>
          <button className="giftShareBtn" disabled={index + 1 === stack.length} onClick={() => setIndex(index + 1)}>Rehacer</button>
        </div>
        <p className="giftHint">{storageNotice}</p>
      </section>
    </div>
    <div className="creativeToolbar">
      {(['png', 'jpg', 'webp', 'pdf', 'json'] as const).map((format) => <button className="ghostButton" key={format} disabled={busy || !hydrated} onClick={() => save(format)}>Descargar {format.toUpperCase()}</button>)}
      <label>Abrir proyecto JSON<input type="file" accept=".json,application/json" disabled={!hydrated || busy} onChange={async (event) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        const project = file.size <= 2_000_000 ? readScene(await file.text().catch(() => null)) : null;
        if (!project) { setNotice('No se pudo abrir ese proyecto de Canvas.'); return; }
        commit(project);
        setSelected([]);
        setNotice('Proyecto abierto.');
      }} /></label>
    </div>
    <p role="status">{notice}</p>
  </div>;
}
