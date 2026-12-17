// Render only synthetic free-build fixtures produced by e2e/product-samples.mjs.
// No paid orders, customer files, remote resources or storage buckets are read.
import { execFileSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { LAUNCH_SKUS } from '../src/lib/shop/launch-catalog.ts';

const dir=process.argv[2] || 'test-results/samples';
const rows=JSON.parse(await readFile(join(dir,'results.json'),'utf8'));
await mkdir('public/samples',{recursive:true});
for(const sku of LAUNCH_SKUS) {
  const row=rows.find(r=>r.sku===sku);
  if(!row || row.error) throw Error('Missing export: '+sku);
  const page=['FAMILY_YEAR_BOOK','LOVE_STORY_BOOK','DESIGN_DIGITAL_PLANNER'].includes(sku)?'2':'1';
  const bytes=row.formats.includes('png')?await readFile(join(dir,sku+'.png')):
    execFileSync('pdftoppm',['-png','-singlefile','-scale-to','960','-f',page,join(dir,sku+'.pdf')],{maxBuffer:8000000});
  const stamp=Buffer.from('<svg width="480" height="680" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-28 240 340)"><rect x="0" y="315" width="480" height="50" fill="#fff" opacity=".72"/><text x="240" y="348" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#482029">CITAFUEGO · MUESTRA</text></g></svg>');
  await sharp(bytes).resize(480,680,{fit:'contain',background:'white'}).composite([{input:stamp}])
    .webp({quality:82}).toFile('public/samples/'+sku+'.webp');
}
