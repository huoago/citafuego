import { cp, mkdir } from 'node:fs/promises';

const source = new URL('../node_modules/@mediabunny/mp3-encoder/', import.meta.url);
const destination = new URL('../public/media-runtime/', import.meta.url);
await mkdir(destination, { recursive: true });
await Promise.all([
  cp(new URL('dist/bundles/mediabunny-mp3-encoder.worker.js', source), new URL('mediabunny-mp3-encoder.worker.js', destination)),
  cp(new URL('licenses/lame/COPYING', source), new URL('lame-license.txt', destination)),
]);
