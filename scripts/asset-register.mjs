import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync,readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LAUNCH_SKUS } from '../src/lib/shop/launch-catalog.ts';

const read = path => readFileSync(path);
const hash = path => createHash('sha256').update(read(path)).digest('hex');
const manifest='assets/original-art-manifest.json';
const generated = new Set(JSON.parse(read(manifest)).assets.map(a=>a.path));
const samples=new Map(LAUNCH_SKUS.map(sku=>['public/samples/'+sku+'.webp',sku]));
const svg=new Set(['public/icon.svg','public/mascot-logo.svg','public/profile-placeholder.svg','public/images/correspondencia.svg']);
const paths=[...generated,...samples.keys(),...svg,'public/favicon.ico'].sort();
const dependencies=['dm-sans','cormorant-garamond'];
for(const name of dependencies){
  if(hash('public/licenses/'+name+'.txt')!==hash('node_modules/@fontsource-variable/'+name+'/LICENSE')) throw Error(name+' license changed');
}
function validatePublic(dir) {
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    const file=join(dir,entry.name);
    if(entry.isDirectory()){
      if(!/^public\/(ocr|pdf|media)-runtime$/.test(file)) validatePublic(file);
    } else if(/\.(?:png|jpe?g|webp|gif|avif|svg|ico|pdf|ttf|woff2?|mp[34]|ogg|mov|webm|wav)$/i.test(file)&&!paths.includes(file)){
      throw Error('Asset outside register: '+file);
    }
  }
}
validatePublic('public');
const rows=paths.map(path=>{
  if(svg.has(path)&&/<image\b|data:image|<script\b|<foreignObject\b|\bhref="(?!#)/i.test(read(path).toString()))throw Error('Embedded reference: '+path);
  const sample=samples.get(path);
  const source=sample?'scripts/render-samples.mjs':generated.has(path)?'scripts/prepare-original-art.mjs':path;
  return {id:path.slice(7),path,product:sample||'site',method:sample?'Synthetic local export, reduced and marked':generated.has(path)?'Procedural raster':svg.has(path)?'Vector paths':'ICO from generated icons',
    source,sourceSHA256:hash(source),sha256:hash(path),created:path.endsWith('profile-placeholder.svg')?null:sample==='ASTRO_YEAR_REPORT'?'2026-12-17':'2026-12-16',
    author:'CitaFuego project contributors · attribution pending verification',license:'Project source, title pending review',
    commercial:'pending',redistribution:'pending',evidence:sample?'e2e/product-samples.mjs':generated.has(path)?manifest:source,
    review:'technical inventory only'};
});
for(const name of dependencies){
  const dir='node_modules/@fontsource-variable/'+name;
  for(const style of name==='dm-sans'?['normal']:['normal','italic']){
    const path=dir+'/files/'+name+'-latin-wght-'+style+'.woff2';
    const license='public/licenses/'+name+'.txt';
    rows.push({id:name+'-'+style,path,product:'site',method:'npm',source:dir,author:read(license).toString().split('\n')[0],
      license:'OFL-1.1',commercial:'subject to OFL',redistribution:'include copyright and license',created:null,
      evidence:license,sha256:hash(path),sourceSHA256:hash(license),review:'upstream notice retained'});
  }
}
const data=JSON.stringify(rows,null,2)+'\n';
const output='ASSET_PROVENANCE_REGISTER.json';
if(process.argv.includes('--write')) writeFileSync(output,data);
else if(read(output).toString()!==data) throw Error('Asset register mismatch. Review sources before updating.');
console.log('Verified '+rows.length+' entries. No commercial rights inferred.');
