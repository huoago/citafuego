export type LocalOutput = { name: string; blob: Blob; note?: string };
export type LocalProgress = (fraction: number, stage: string) => void;

export function stem(name: string) {
  return name.replace(/\.[^.]+$/, '') || 'archivo';
}

export function downloadBlob({ name, blob }: LocalOutput) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function canvas2d(width: number, height: number, readPixels = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: readPixels });
  if (!context) throw new Error('Este navegador no pudo crear una imagen.');
  return { canvas, context };
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.type === type) resolve(blob);
    else reject(new Error('El navegador no pudo generar este formato.'));
  }, type, quality));
}

export function sizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}
