import { canvas2d, canvasBlob, stem, type LocalOutput } from './shared';

export const imageFormats = ['jpg', 'png', 'webp', 'svg', 'ico'] as const;
export type ImageFormat = typeof imageFormats[number];
export type ImageOptions = {
  format: ImageFormat;
  width?: number;
  height?: number;
  quality: number;
  backgroundTolerance?: number;
};

const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;

async function imageSource(file: File) {
  const extension = file.name.split('.').at(-1)?.toLowerCase();
  if (extension === 'ico' || ['image/x-icon', 'image/vnd.microsoft.icon'].includes(file.type)) {
    const { decodeIco } = await import('icojs/browser');
    const images = await decodeIco(await file.arrayBuffer(), 'image/png');
    const frame = images.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!frame) throw new Error('El archivo ICO no contiene imágenes.');
    return new Blob([frame.buffer], { type: 'image/png' });
  }
  if (extension === 'svg' || file.type === 'image/svg+xml') {
    return new Blob([file], { type: 'image/svg+xml' });
  }
  return file;
}

export async function drawImage(file: File, options: Pick<ImageOptions, 'width' | 'height' | 'backgroundTolerance'> = {}, opaque = false, icon = false) {
  const url = URL.createObjectURL(await imageSource(file));
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => { throw new Error('No se pudo abrir la imagen. Comprueba el formato y que el archivo esté completo.'); });
    const ratio = image.naturalWidth / image.naturalHeight;
    const width = options.width ?? (options.height ? Math.max(1, Math.round(options.height * ratio)) : image.naturalWidth);
    const height = options.height ?? (options.width ? Math.max(1, Math.round(options.width / ratio)) : image.naturalHeight);
    const scale = Math.min(1, 8192 / Math.max(width, height), Math.sqrt(24_000_000 / (width * height)));
    const outputWidth = Math.max(1, Math.floor(width * scale));
    const outputHeight = Math.max(1, Math.floor(height * scale));
    const { canvas, context } = canvas2d(icon ? 256 : outputWidth, icon ? 256 : outputHeight, options.backgroundTolerance !== undefined);
    if (opaque) {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    const iconScale = 256 / Math.max(outputWidth, outputHeight);
    const drawnWidth = icon ? Math.max(1, Math.round(outputWidth * iconScale)) : outputWidth;
    const drawnHeight = icon ? Math.max(1, Math.round(outputHeight * iconScale)) : outputHeight;
    context.drawImage(image, (canvas.width - drawnWidth) / 2, (canvas.height - drawnHeight) / 2, drawnWidth, drawnHeight);
    if (options.backgroundTolerance !== undefined) removeFlatBackground(context, options.backgroundTolerance);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function removeFlatBackground(context: CanvasRenderingContext2D, tolerance: number) {
  const { width, height } = context.canvas;
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const pixelCount = width * height;
  const queue = new Uint32Array(pixelCount);
  const visited = new Uint8Array(pixelCount);
  const corners = [0, width - 1, pixelCount - width, pixelCount - 1];
  const reference = corners.slice().sort((a, b) => {
    const score = (p: number) => corners.reduce((sum, corner) => sum + colorDistance(data, p, corner), 0);
    return score(a) - score(b);
  })[0];
  const threshold = 3 * tolerance ** 2;
  let head = 0;
  let tail = 0;
  function visit(pixel: number) {
    if (visited[pixel]) return;
    visited[pixel] = 1;
    if (data[pixel * 4 + 3] === 0 || colorDistance(data, reference, pixel) <= threshold) {
      queue[tail++] = pixel;
    }
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(pixelCount - width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (head < tail) {
    const pixel = queue[head++];
    data[pixel * 4 + 3] = 0;
    const x = pixel % width;
    if (x > 0) visit(pixel - 1);
    if (x + 1 < width) visit(pixel + 1);
    if (pixel >= width) visit(pixel - width);
    if (pixel + width < pixelCount) visit(pixel + width);
  }
  context.putImageData(image, 0, 0);
}

function colorDistance(data: Uint8ClampedArray, a: number, b: number) {
  return (data[a * 4] - data[b * 4]) ** 2
    + (data[a * 4 + 1] - data[b * 4 + 1]) ** 2
    + (data[a * 4 + 2] - data[b * 4 + 2]) ** 2;
}

export async function convertImage(file: File, options: ImageOptions, compression = false): Promise<LocalOutput> {
  const { format, quality } = options;
  const canvas = await drawImage(file, options, format === 'jpg', format === 'ico');
  const name = `${stem(file.name)}${compression ? '-optimizada' : ''}.${format}`;
  try {
    if (format === 'ico') {
      const { encodeIco } = await import('icojs/browser');
      const buffer = await (await canvasBlob(canvas, 'image/png')).arrayBuffer();
      return { name, blob: new Blob([await encodeIco([{ buffer, usePngIcon: true }])], { type: 'image/x-icon' }) };
    }
    if (format === 'svg') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="${canvas.width}" height="${canvas.height}" href="${canvas.toDataURL('image/png')}"/></svg>`;
      return { name, blob: new Blob([svg], { type: 'image/svg+xml' }) };
    }
    const blob = await canvasBlob(canvas, mime[format], quality);
    const sameFormat = file.type.toLowerCase() === mime[format]
      || (format === 'jpg' ? /\.jpe?g$/i.test(file.name) : file.name.toLowerCase().endsWith(`.${format}`));
    if (compression && sameFormat && blob.size >= file.size) {
      return { name: file.name, blob: file, note: 'Se conservó el original porque ocupa menos.' };
    }
    return { name, blob, note: compression && blob.size >= file.size ? 'El formato elegido ocupa más que el original.' : undefined };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
