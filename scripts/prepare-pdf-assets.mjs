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
