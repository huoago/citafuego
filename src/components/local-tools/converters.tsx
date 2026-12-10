'use client';

import { useState } from 'react';
import { FileWorkspace } from './file-workspace';
import { imageFormats, type ImageFormat } from '@/lib/local-tools/images';
import type { PdfOperation } from '@/lib/local-tools/pdf';
import type { OcrLanguage } from '@/lib/local-tools/ocr';
import { dataFormats, type DataFormat, type TextOperation } from '@/lib/local-tools/text';
import styles from './tools.module.css';

const imageAccept = '.jpg,.jpeg,.png,.webp,.svg,.ico,image/jpeg,image/png,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon';
const imageHint = 'JPG, PNG, WebP, SVG e ICO';
const imageLabels: Record<ImageFormat, string> = { jpg: 'JPG', png: 'PNG', webp: 'WebP', svg: 'SVG', ico: 'ICO' };

export function ImageConverter() {
  const [operation, change] = useState('convert');
  const [format, setFormat] = useState<ImageFormat>('webp');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [quality, setQuality] = useState(80);
  const [tolerance, setTolerance] = useState(38);
  const formats = operation === 'background' ? ['png', 'webp'] as const
    : operation === 'compress' ? ['jpg', 'png', 'webp'] as const : imageFormats;
  const current = (formats as readonly string[]).includes(format) ? format : 'png';

  return <FileWorkspace key="image" accept={imageAccept} fileHint={imageHint} job={{
    run: async ([file]) => {
      const { convertImage } = await import('@/lib/local-tools/images');
      const dimensions = [width, height].map(value => value === '' ? undefined : Number(value));
      if (operation === 'resize' && !dimensions.some(Boolean)) throw new Error('Introduce un ancho o un alto para redimensionar.');
      if ((operation === 'resize' || operation === 'convert') && dimensions.some(value => value !== undefined && (!Number.isInteger(value) || value < 1 || value > 8192))) {
        throw new Error('Las dimensiones deben ser números enteros entre 1 y 8192 píxeles.');
      }
      if (operation === 'resize' && current === 'ico') throw new Error('El archivo ICO tiene un tamaño fijo de 256 × 256. Elige otro formato.');
      const resize = operation === 'resize' || operation === 'convert';
      return [await convertImage(file, {
        format: current,
        quality: quality / 100,
        width: resize ? dimensions[0] : undefined,
        height: resize ? dimensions[1] : undefined,
        backgroundTolerance: operation === 'background' ? tolerance : undefined,
      }, operation === 'compress')];
    },
  }}>
    <label>Operación<select value={operation} onChange={event => change(event.target.value)}>
      <option value="convert">Convertir imagen</option><option value="compress">Comprimir imagen</option>
      <option value="resize">Cambiar tamaño</option><option value="background">Quitar fondo uniforme</option>
    </select></label>
    <label>Formato de salida<select value={current} onChange={event => setFormat(event.target.value as ImageFormat)}>
      {formats.map(value => <option key={value} value={value}>{imageLabels[value]}</option>)}
    </select></label>
    {(operation === 'resize' || operation === 'convert') && current !== 'ico' && <>
      <label>Ancho (px)<input type="number" min="1" max="8192" placeholder="Automático" value={width} onChange={event => setWidth(event.target.value)}/></label>
      <label>Alto (px)<input type="number" min="1" max="8192" placeholder="Automático" value={height} onChange={event => setHeight(event.target.value)}/></label>
    </>}
    {(current === 'jpg' || current === 'webp') && <label>Calidad ({quality} %)
      <input type="range" min="10" max="100" value={quality} onChange={event => setQuality(Number(event.target.value))}/>
    </label>}
    {operation === 'background' && <label>Tolerancia ({tolerance})
      <input type="range" min="0" max="120" value={tolerance} onChange={event => setTolerance(Number(event.target.value))}/>
    </label>}
    {operation === 'background' && <p className={styles.optionHint}>Elimina el color uniforme conectado a los bordes. Funciona mejor con fondos de estudio o capturas.</p>}
    {current === 'svg' && <p className={styles.optionHint}>El SVG contiene una imagen incrustada. El contenido se rasteriza.</p>}
    {current === 'ico' && <p className={styles.optionHint}>El icono de 256 × 256 mantiene la proporción y añade bordes transparentes si hacen falta.</p>}
    {operation === 'compress' && current === 'png' && <p className={styles.optionHint}>PNG se vuelve a guardar sin pérdida. WebP permite ajustar la calidad para reducir más el tamaño.</p>}
  </FileWorkspace>;
}

const pdfOperations: Record<PdfOperation, string> = {
  'to-images': 'PDF a imágenes', 'from-images': 'Imágenes a PDF', merge: 'Unir PDF',
  split: 'Dividir PDF', compress: 'Comprimir PDF', 'to-word': 'PDF a Word (.docx)',
};

export function PdfConverter() {
  const [operation, change] = useState<PdfOperation>('to-images');
  const [ranges, setRanges] = useState('');
  const [imageFormat, setImageFormat] = useState<'jpg' | 'png'>('png');
  const [quality, setQuality] = useState(70);
  const [compression, setCompression] = useState<'structure' | 'raster'>('structure');
  const [ocr, setOcr] = useState<OcrLanguage | ''>('');
  const fromImages = operation === 'from-images';

  return <FileWorkspace key={fromImages ? 'images' : 'pdf'} accept={fromImages ? imageAccept : '.pdf,application/pdf'}
    fileHint={fromImages ? imageHint : 'Archivos PDF'} job={{
      minimum: operation === 'merge' ? 2 : 1,
      together: operation === 'merge' || fromImages,
      cancelable: operation === 'to-word',
      run: async (files, report, signal) => {
        const { combinePdf, processPdf } = await import('@/lib/local-tools/pdf');
        if (operation === 'merge' || operation === 'from-images') return combinePdf(files, operation, report);
        return processPdf(files[0], operation, { ranges, imageFormat, quality: quality / 100, compression, ocr: ocr || undefined }, report, signal);
      },
    }}>
    <label>Operación<select value={operation} onChange={event => change(event.target.value as PdfOperation)}>
      {Object.entries(pdfOperations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    {operation === 'split' && <label>Páginas por archivo<input type="text" value={ranges} placeholder="Ej. 1-3, 5" onChange={event => setRanges(event.target.value)}/></label>}
    {operation === 'split' && <p className={styles.optionHint}>Cada rango genera un PDF. Deja el campo vacío para guardar cada página por separado.</p>}
    {operation === 'to-images' && <label>Formato de salida<select value={imageFormat} onChange={event => setImageFormat(event.target.value as typeof imageFormat)}>
      <option value="png">PNG</option><option value="jpg">JPG</option>
    </select></label>}
    {operation === 'compress' && <label>Método de compresión<select value={compression} onChange={event => setCompression(event.target.value as typeof compression)}>
      <option value="structure">Conservar texto y enlaces</option><option value="raster">Reducir más · convertir páginas en imágenes</option>
    </select></label>}
    {((operation === 'compress' && compression === 'raster') || (operation === 'to-images' && imageFormat === 'jpg')) && <label>Calidad ({quality} %)
      <input type="range" min="15" max="95" value={quality} onChange={event => setQuality(Number(event.target.value))}/>
    </label>}
    {operation === 'to-word' && <>
      <label>Reconocimiento de escaneos (OCR)<select value={ocr} onChange={event => setOcr(event.target.value as typeof ocr)}>
        <option value="">Desactivado</option><option value="spa">Español</option><option value="eng">Inglés</option><option value="spa+eng">Español e inglés</option>
      </select></label>
      <p className={styles.optionHint}>Genera un Word con texto editable. El OCR lee páginas sin texto seleccionable. La maquetación, las imágenes y las tablas complejas pueden requerir edición manual.</p>
    </>}
    {operation === 'compress' && <p className={styles.optionHint}>{compression === 'structure'
      ? 'Optimiza la estructura del archivo sin convertir páginas en imágenes. Conserva el original si ya es igual de pequeño o si contiene un campo de firma digital.'
      : 'Convierte las páginas en imágenes. Se pierde la selección de texto, los enlaces y los formularios interactivos.'}</p>}
    {(operation === 'merge' || fromImages) && <p className={styles.optionHint}>Usa las flechas de la lista para cambiar el orden del PDF final.</p>}
  </FileWorkspace>;
}

const textOperations: Record<TextOperation, string> = {
  data: 'Convertir JSON, YAML, XML y CSV', 'markdown-html': 'Markdown a HTML',
  'markdown-pdf': 'Markdown a PDF', 'base64-encode': 'Texto a Base64', 'base64-decode': 'Base64 a texto',
};

export function TextConverter() {
  const [operation, change] = useState<TextOperation>('data');
  const [from, setFrom] = useState<DataFormat>('json');
  const [to, setTo] = useState<DataFormat>('yaml');
  const [value, setValue] = useState('');

  return <FileWorkspace accept=".txt,.json,.yaml,.yml,.csv,.xml,.md,.markdown,.b64,text/plain,application/json,text/csv,application/xml,text/xml,text/markdown"
    fileHint="TXT, JSON, YAML, XML, CSV, Markdown y Base64" maxSize={4} text={{ value, update: setValue }} job={{
      run: async ([file], report) => {
        const { convertText } = await import('@/lib/local-tools/text');
        return [await convertText(await file.text(), file.name, operation, from, to, report)];
      },
    }}>
    <label>Operación<select value={operation} onChange={event => change(event.target.value as TextOperation)}>
      {Object.entries(textOperations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    {operation === 'data' && <>
      <label>Formato de entrada<select value={from} onChange={event => setFrom(event.target.value as DataFormat)}>
        {dataFormats.map(format => <option key={format} value={format}>{format.toUpperCase()}</option>)}
      </select></label>
      <label>Formato de salida<select value={to} onChange={event => setTo(event.target.value as DataFormat)}>
        {dataFormats.map(format => <option key={format} value={format}>{format.toUpperCase()}</option>)}
      </select></label>
      {to === 'csv' && <p className={styles.optionHint}>Los objetos y arreglos anidados se guardan como JSON dentro de las celdas.</p>}
    </>}
    {operation.startsWith('markdown') && <p className={styles.optionHint}>La conversión ignora imágenes y recursos incrustados para procesar el documento sin conexiones externas.</p>}
  </FileWorkspace>;
}
