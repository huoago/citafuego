import { canvas2d, canvasBlob, stem, type LocalOutput, type LocalProgress } from './shared';

export const dataFormats = ['json', 'yaml', 'xml', 'csv'] as const;
export type DataFormat = typeof dataFormats[number];
export type TextOperation = 'data' | 'markdown-html' | 'markdown-pdf' | 'base64-encode' | 'base64-decode';

const xmlList = 'cf-item';
const xmlValue = 'cf-value';
const xmlType = '@_cf-type';
const xmlTag = /^[\p{L}_][\p{L}\p{N}_.-]*$/u;

function xmlEntry(value: unknown): unknown {
  if (value === null) return { [xmlType]: 'null' };
  if (Array.isArray(value)) return { [xmlType]: 'array', [xmlList]: value.map(xmlEntry) };
  if (typeof value === 'object') {
    return { [xmlType]: 'object', ...Object.fromEntries(Object.entries(value).map(([key, item]) => {
      if (key.startsWith('@_') || key === '#text') return [key, item];
      if (!xmlTag.test(key)) throw new Error(`La clave "${key}" no se puede usar como etiqueta XML.`);
      return [key, xmlEntry(item)];
    })) };
  }
  return { [xmlType]: typeof value, [xmlValue]: String(value) };
}

function unwrapXml(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(unwrapXml);
  if (!value || typeof value !== 'object') return value;
  const { [xmlType]: type, ...entries } = value as Record<string, unknown>;
  const scalar = entries[xmlValue];
  if (type === 'null') return null;
  if (type === 'array') {
    const list = entries[xmlList];
    return list === undefined ? [] : (Array.isArray(list) ? list : [list]).map(unwrapXml);
  }
  if (type === 'string') return typeof scalar === 'string' ? scalar : '';
  if (type === 'boolean') return scalar === 'true';
  if (type === 'number') return Number(scalar);
  return Object.fromEntries(Object.entries(entries).map(([key, item]) => [key, unwrapXml(item)]));
}

async function readData(source: string, format: DataFormat): Promise<unknown> {
  if (format === 'json') return JSON.parse(source);
  if (format === 'yaml') {
    const { parse } = await import('yaml');
    return parse(source, { maxAliasCount: 0 });
  }
  if (format === 'xml') {
    const { XMLParser, XMLValidator } = await import('fast-xml-parser');
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(source) || XMLValidator.validate(source) !== true) {
      throw new Error('XML inválido o con declaraciones DOCTYPE o ENTITY.');
    }
    const data = new XMLParser({ ignoreAttributes: false, parseTagValue: false, trimValues: false, ignoreDeclaration: true }).parse(source);
    return Object.keys(data).length === 1 && data.data?.[xmlType] ? unwrapXml(data.data) : data;
  }
  const { default: Papa } = await import('papaparse');
  const result = Papa.parse(source, { header: true, skipEmptyLines: 'greedy' });
  const issue = result.errors.find(error => error.code !== 'UndetectableDelimiter');
  if (issue) throw new Error(`CSV inválido. Revisa las comillas y el número de columnas${issue.row === undefined ? '' : ` en la fila ${issue.row + 2}`}.`);
  if (result.meta.renamedHeaders) throw new Error('El CSV contiene encabezados duplicados.');
  return result.data;
}

async function writeData(value: unknown, format: DataFormat) {
  if (format === 'json') return JSON.stringify(value, null, 2);
  if (format === 'yaml') {
    const { stringify } = await import('yaml');
    return stringify(value);
  }
  if (format === 'xml') {
    const { XMLBuilder } = await import('fast-xml-parser');
    const builder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true });
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + builder.build({ data: xmlEntry(value) });
  }
  const { default: Papa } = await import('papaparse');
  const rows = Array.isArray(value) ? value : [value];
  if (!rows.length) throw new Error('El CSV necesita al menos una fila.');
  const records = rows.map<Record<string, unknown>>(row => row !== null && typeof row === 'object' && !Array.isArray(row)
    ? row as Record<string, unknown> : { valor: row });
  const fields = [...new Set(records.flatMap(Object.keys))];
  if (!fields.length) throw new Error('El CSV necesita al menos una columna.');
  return Papa.unparse([
    fields,
    ...records.map(row => fields.map(key => {
      const cell = Object.hasOwn(row, key) ? row[key] : '';
      return cell !== null && typeof cell === 'object' ? JSON.stringify(cell) : cell;
    })),
  ], { escapeFormulae: true });
}

async function markdownHtml(value: string) {
  const [{ marked }, { default: purifier }] = await Promise.all([import('marked'), import('dompurify')]);
  const markup = marked.parse(value, { async: false, gfm: true });
  return purifier.sanitize(markup, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['img', 'picture', 'source', 'video', 'audio', 'link', 'style', 'iframe', 'form', 'input', 'object', 'embed'],
    FORBID_ATTR: ['style', 'src', 'srcset', 'background'],
  });
}

async function markdownPdf(html: string, report: LocalProgress) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const { canvas, context } = canvas2d(1190, 1684);
  context.scale(2, 2);
  let y = 56;
  const clear = () => {
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 595, 842);
    context.fillStyle = '#151b29';
  };
  clear();
  async function addPage() {
    const image = await pdf.embedPng(await (await canvasBlob(canvas, 'image/png')).arrayBuffer());
    pdf.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
    y = 56;
    clear();
  }
  async function line(text: string, leading: number) {
    if (y + leading > 792) await addPage();
    context.fillText(text, 48, y);
    y += leading;
  }
  const blocks = [...doc.body.childNodes];
  try {
    for (const [index, block] of blocks.entries()) {
      const text = block.textContent?.trim();
      if (!text) continue;
      const tag = block.nodeName.toLowerCase();
      const heading = /^h[1-6]$/.test(tag);
      const fontSize = heading ? Math.max(14, 25 - Number(tag[1]) * 2) : 11;
      context.font = `${heading ? 'bold ' : ''}${fontSize}px ${tag === 'pre' ? 'monospace' : 'sans-serif'}`;
      const paragraphs = text.split('\n');
      for (const paragraph of paragraphs) {
        let current = '';
        for (const word of paragraph.split(/(\s+)/)) {
          if (current && context.measureText(current + word).width > 499) {
            await line(current, fontSize * 1.5);
            current = '';
          }
          if (context.measureText(word).width <= 499) {
            current += word;
            continue;
          }
          for (const character of word) {
            if (context.measureText(current + character).width > 499) {
              await line(current, fontSize * 1.5);
              current = '';
            }
            current += character;
          }
        }
        await line(current, fontSize * 1.5);
      }
      y += 8;
      report((index + 1) / blocks.length, 'Preparando el PDF');
    }
    await addPage();
    return new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function convertText(value: string, name: string, operation: TextOperation, from: DataFormat, to: DataFormat, report: LocalProgress): Promise<LocalOutput> {
  const base = stem(name);
  if (operation === 'data') {
    const parsed = await readData(value, from);
    const result = await writeData(parsed, to);
    return { name: `${base}.${to}`, blob: new Blob([result], { type: to === 'json' ? 'application/json' : 'text/plain' }) };
  }
  if (operation === 'base64-encode') {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { name: `${base}.base64.txt`, blob: new Blob([btoa(binary)], { type: 'text/plain' }) };
  }
  if (operation === 'base64-decode') {
    try {
      const bytes = Uint8Array.from(atob(value.replace(/\s/g, '')), character => character.charCodeAt(0));
      const result = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return { name: `${base}.txt`, blob: new Blob([result], { type: 'text/plain' }) };
    } catch {
      throw new Error('Introduce Base64 válido que represente texto UTF-8.');
    }
  }
  const html = await markdownHtml(value);
  if (operation === 'markdown-pdf') return { name: `${base}.pdf`, blob: await markdownPdf(html, report) };
  return { name: `${base}.html`, blob: new Blob([`<!doctype html><html lang="es"><meta charset="utf-8"><title>Documento Markdown</title><body>${html}</body></html>`], { type: 'text/html' }) };
}
