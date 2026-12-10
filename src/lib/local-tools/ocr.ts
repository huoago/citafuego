import { createWorker, OEM } from 'tesseract.js';

export type OcrLanguage = 'spa' | 'eng' | 'spa+eng';

function bounded<T>(work: Promise<T>, signal: AbortSignal, timeout: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    };
    const abort = () => { finish(); reject(signal.reason); };
    const timer = setTimeout(() => { finish(); reject(new Error(message)); }, timeout);
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    work.then(
      value => { finish(); resolve(value); },
      error => { finish(); reject(error); },
    );
  });
}

export async function createPdfOcr(language: OcrLanguage, signal: AbortSignal, onProgress: (fraction: number) => void) {
  const assets = new URL('/ocr-runtime/', window.location.origin).href;
  const pending = createWorker(language, OEM.LSTM_ONLY, {
    workerPath: assets + 'worker.min.js',
    corePath: assets,
    langPath: assets,
    workerBlobURL: false,
    errorHandler: () => {},
    logger: event => {
      if (!signal.aborted && event.status === 'recognizing text') onProgress(event.progress);
    },
  });
  // If initialization finishes after cancellation or a timeout, release the late worker.
  let worker;
  try {
    worker = await bounded(pending, signal, 90_000, 'No se pudo iniciar el reconocimiento de texto.');
  } catch (error) {
    void pending.then(lateWorker => lateWorker.terminate(), () => {}).catch(() => {});
    throw error;
  }
  return {
    async read(canvas: HTMLCanvasElement) {
      signal.throwIfAborted();
      const result = await bounded(worker.recognize(canvas, { rotateAuto: true }), signal, 90_000, 'El reconocimiento tardó demasiado en esta página.');
      return result.data.text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    },
    async close() { await worker.terminate(); },
  };
}
