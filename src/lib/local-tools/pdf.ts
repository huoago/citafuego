import { canvas2d, canvasBlob, stem, type LocalOutput, type LocalProgress } from './shared';
import { drawImage } from './images';
import type { OcrLanguage, createPdfOcr } from './ocr';

export type PdfOperation = 'merge' | 'split' | 'to-images' | 'to-word' | 'compress' | 'from-images';
type PdfOptions = { ranges: string; imageFormat: 'jpg' | 'png'; quality: number; compression?: 'structure' | 'raster'; ocr?: OcrLanguage };

async function compactPdf(file: File, report: LocalProgress): Promise<LocalOutput[]> {
  const { PDFDocument, PDFName, PDFSignature } = await import('pdf-lib');
  report(.15, 'Leyendo la estructura del PDF');
  const source = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  if (source.catalog.get(PDFName.of('AcroForm')) && source.getForm().getFields().some(field => field instanceof PDFSignature)) {
    return [{ name: file.name, blob: file, note: 'Se conservó el original para proteger la firma digital.' }];
  }
  report(.6, 'Optimizando objetos del documento');
  const data = await source.save({ useObjectStreams: true, updateFieldAppearances: false });
  if (data.byteLength >= file.size) return [{ name: file.name, blob: file, note: 'Se conservó el original porque ya ocupa menos o lo mismo.' }];
  return [{ name: stem(file.name) + '-optimizado.pdf', blob: new Blob([new Uint8Array(data)], { type: 'application/pdf' }), note: 'Optimización de estructura sin rasterizar el contenido.' }];
}

export function pageGroups(value: string, count: number) {
  if (!value.trim()) return Array.from({ length: count }, (_, index) => [index]);
  return value.split(',').map(group => {
    const range = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(group.trim());
    const first = Number(range?.[1]);
    const last = Number(range?.[2] ?? first);
    if (!range || first < 1 || last > count || first > last) {
      throw new Error(`Escribe páginas entre 1 y ${count}, por ejemplo 1-3, 5.`);
    }
    return Array.from({ length: last - first + 1 }, (_, index) => first - 1 + index);
  });
}

export async function combinePdf(files: File[], operation: 'merge' | 'from-images', report: LocalProgress) {
  const { PDFDocument } = await import('pdf-lib');
  const document = await PDFDocument.create();
  for (const [index, file] of files.entries()) {
    report(index / files.length, file.name);
    try {
      if (operation === 'merge') {
        const source = await PDFDocument.load(await file.arrayBuffer());
        const pages = await document.copyPages(source, source.getPageIndices());
        pages.forEach(page => document.addPage(page));
      } else {
        const canvas = await drawImage(file);
        try {
          const png = await canvasBlob(canvas, 'image/png');
          const image = await document.embedPng(await png.arrayBuffer());
          const size = image.scale(Math.min(1, 842 / Math.max(image.width, image.height)));
          const page = document.addPage([size.width, size.height]);
          page.drawImage(image, { x: 0, y: 0, ...size });
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
    } catch (error) {
      throw new Error(`${file.name}: ${error instanceof Error ? error.message : 'no se pudo procesar.'}`);
    }
    report((index + 1) / files.length, file.name);
  }
  return [{ name: operation === 'merge' ? 'pdf-combinado.pdf' : 'imagenes.pdf', blob: new Blob([new Uint8Array(await document.save())], { type: 'application/pdf' }) }];
}

export async function processPdf(file: File, operation: Exclude<PdfOperation, 'merge' | 'from-images'>, options: PdfOptions, report: LocalProgress, signal = new AbortController().signal): Promise<LocalOutput[]> {
  if (operation === 'compress' && options.compression !== 'raster') return compactPdf(file, report);
  if (operation === 'split') {
    const { PDFDocument } = await import('pdf-lib');
    const source = await PDFDocument.load(await file.arrayBuffer());
    const groups = pageGroups(options.ranges, source.getPageCount());
    const results: LocalOutput[] = [];
    for (const [index, indices] of groups.entries()) {
      const output = await PDFDocument.create();
      const pages = await output.copyPages(source, indices);
      pages.forEach(page => output.addPage(page));
      const range = indices.length === 1 ? indices[0] + 1 : `${indices[0] + 1}-${indices[indices.length - 1] + 1}`;
      results.push({ name: `${stem(file.name)}-${range}.pdf`, blob: new Blob([new Uint8Array(await output.save())], { type: 'application/pdf' }) });
      report((index + 1) / groups.length, `Grupo ${index + 1} de ${groups.length}`);
    }
    return results;
  }

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-runtime/pdf.worker.min.mjs';
  const origin = new URL('/pdf-runtime/', window.location.origin);
  const loading = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: new URL('cmaps/', origin).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', origin).href,
    iccUrl: new URL('iccs/', origin).href,
    wasmUrl: new URL('wasm/', origin).href,
    useWasm: false,
    stopAtErrors: true,
  });
  let ocr: Awaited<ReturnType<typeof createPdfOcr>> | undefined;
  let ocrProgress: LocalProgress | undefined;
  try {
    const source = await loading.promise;
    const { PDFDocument } = operation === 'compress' ? await import('pdf-lib') : { PDFDocument: undefined };
    const compressed = await PDFDocument?.create();
    const results: LocalOutput[] = [];
    const textPages: string[][] = [];
    let hasText = false;
    let scannedPages = 0;
    let recognizedPages = 0;
    for (let number = 1; number <= source.numPages; number++) {
      signal.throwIfAborted();
      const page = await source.getPage(number);
      if (operation === 'to-word') {
        const { items } = await page.getTextContent();
        const lines: string[] = [];
        let line = '';
        let lineY: number | undefined;
        for (const item of items) {
          if (!('str' in item)) continue;
          const y = item.transform[5];
          if (line && lineY !== undefined && Math.abs(lineY - y) > Math.max(2, item.height / 2)) {
            lines.push(line.trim());
            line = '';
          }
          line += item.str + ' ';
          lineY = y;
          if (item.hasEOL) {
            lines.push(line.trim());
            line = '';
          }
        }
        if (line.trim()) lines.push(line.trim());
        if (!lines.some(Boolean) && options.ocr) {
          scannedPages++;
          ocrProgress = (fraction, stage) => report((number - 1 + fraction) / source.numPages, stage);
          ocrProgress(0, `Preparando OCR para la página ${number}`);
          if (!ocr) {
            const { createPdfOcr } = await import('./ocr');
            ocr = await createPdfOcr(options.ocr, signal, fraction => ocrProgress?.(fraction, 'Reconociendo texto'));
          }
          const original = page.getViewport({ scale: 1 });
          const scale = Math.min(3, 4096 / Math.max(original.width, original.height), Math.sqrt(8_000_000 / (original.width * original.height)));
          const viewport = page.getViewport({ scale });
          const { canvas, context } = canvas2d(Math.ceil(viewport.width), Math.ceil(viewport.height));
          try {
            await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
            const recognized = await ocr.read(canvas);
            if (recognized.length) recognizedPages++;
            lines.push(...recognized);
          } finally {
            canvas.width = 0;
            canvas.height = 0;
          }
        }
        hasText ||= lines.some(Boolean);
        textPages.push(lines);
      } else {
        const original = page.getViewport({ scale: 1 });
        const scale = Math.min(compressed ? 1.2 : 2, 8192 / Math.max(original.width, original.height), Math.sqrt(16_000_000 / (original.width * original.height)));
        const viewport = page.getViewport({ scale });
        const { canvas, context } = canvas2d(Math.ceil(viewport.width), Math.ceil(viewport.height));
        try {
          await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
          const format = compressed ? 'jpg' : options.imageFormat;
          const image = await canvasBlob(canvas, format === 'jpg' ? 'image/jpeg' : 'image/png', options.quality);
          if (compressed) {
            const embedded = await compressed.embedJpg(await image.arrayBuffer());
            compressed.addPage([original.width, original.height]).drawImage(embedded, {
              x: 0, y: 0, width: original.width, height: original.height,
            });
          } else {
            results.push({ name: `${stem(file.name)}-${number}.${format}`, blob: image });
          }
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      page.cleanup();
      report(number / source.numPages, `Página ${number} de ${source.numPages}`);
    }
    if (compressed) {
      const blob = new Blob([new Uint8Array(await compressed.save())], { type: 'application/pdf' });
      return blob.size < file.size
        ? [{ name: `${stem(file.name)}-comprimido.pdf`, blob, note: 'Las páginas comprimidas son imágenes.' }]
        : [{ name: file.name, blob: file, note: 'Se conservó el original porque ocupa menos.' }];
    }
    if (operation === 'to-word') {
      signal.throwIfAborted();
      if (!hasText) throw new Error(options.ocr ? 'El OCR no detectó texto legible. Comprueba el idioma y la calidad del escaneo.' : 'No se encontró texto seleccionable. Activa el reconocimiento de escaneos (OCR) y vuelve a intentarlo.');
      const { Document, Packer, Paragraph } = await import('docx');
      const sections = textPages.map((lines, index) => ({
        children: lines.length ? lines.map((line, row) => new Paragraph({ text: line, pageBreakBefore: index > 0 && row === 0 })) : [new Paragraph({ pageBreakBefore: index > 0 })],
      }));
      const document = new Document({ sections: [{ children: sections.flatMap(section => section.children) }] });
      return [{ name: `${stem(file.name)}.docx`, blob: await Packer.toBlob(document),
        note: scannedPages ? `OCR detectó texto en ${recognizedPages} de ${scannedPages} páginas escaneadas. Revisa el texto antes de usarlo.` : undefined }];
    }
    return results;
  } finally {
    await Promise.all([loading.destroy(), ocr?.close()]);
  }
}
