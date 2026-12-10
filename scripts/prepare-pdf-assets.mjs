import { cp, mkdir } from 'node:fs/promises';

const source = new URL('../node_modules/pdfjs-dist/', import.meta.url);
const destination = new URL('../public/pdf-runtime/', import.meta.url);
await mkdir(destination, { recursive: true });
await Promise.all([
  cp(new URL('LICENSE', source), new URL('LICENSE', destination)),
  cp(new URL('legacy/build/pdf.worker.min.mjs', source), new URL('pdf.worker.min.mjs', destination)),
  ...['cmaps', 'standard_fonts', 'iccs', 'wasm'].map(folder =>
    cp(new URL(folder, source), new URL(folder, destination), { recursive: true })),
]);

const ocr = new URL('../public/ocr-runtime/', import.meta.url);
const packages = new URL('../node_modules/', import.meta.url);
await mkdir(ocr, { recursive: true });
await Promise.all([
  cp(new URL('tesseract.js/dist/worker.min.js', packages), new URL('worker.min.js', ocr)),
  cp(new URL('tesseract.js-core/LICENSE', packages), new URL('LICENSE', ocr)),
  ...['lstm', 'simd-lstm', 'relaxedsimd-lstm'].map(build => {
    const file = `tesseract-core-${build}.wasm.js`;
    return cp(new URL('tesseract.js-core/' + file, packages), new URL(file, ocr));
  }),
  ...['eng', 'spa'].map(language => {
    const file = language + '.traineddata.gz';
    return cp(new URL(`@tesseract.js-data/${language}/4.0.0_best_int/${file}`, packages), new URL(file, ocr));
  }),
]);
