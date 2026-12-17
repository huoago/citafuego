import { readFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('assets/original-art-manifest.json',root),'utf8'));
const palettes = [
  ['#25142f','#a8496c','#f8c89b'],['#142a36','#457f89','#d5eed7'],
  ['#242447','#7564a8','#e6d6ff'],['#39222e','#c36c73','#ffe0b7'],
  ['#22382f','#649477','#f5dfab'],['#18243c','#516d9f','#f5c38b'],
];
const hash = value => [...value].reduce((acc,c)=>(acc*31+c.charCodeAt(0))>>>0,0);
const header = (w,h) => '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 1000 1000">';
function flame(p,face=false){
  return '<path d="M505 126 C548 252 469 300 548 405 C607 385 650 311 651 255 C779 379 842 532 797 691 C757 835 646 911 499 911 C335 911 211 806 202 652 C190 498 286 409 359 324 C354 416 402 465 433 475 C395 338 489 268 505 126Z" fill="'+p[1]+'"/><path d="M504 482 C539 571 636 604 626 702 C618 775 570 821 502 821 C420 821 370 766 374 699 C379 622 448 575 504 482Z" fill="'+p[2]+'"/>'+(face?'<g fill="'+p[0]+'"><circle cx="450" cy="682" r="13"/><circle cx="550" cy="682" r="13"/><path d="M469 723 Q500 749 531 723" fill="none" stroke="'+p[0]+'" stroke-width="9" stroke-linecap="round"/></g>':'');
}
function icon(p){return '<rect width="1000" height="1000" rx="225" fill="'+p[0]+'"/>'+flame(p);}
function profile(p){return '<rect width="1000" height="1000" fill="'+p[0]+'"/><circle cx="500" cy="365" r="154" fill="'+p[1]+'"/><path d="M180 860 C200 625 350 555 500 555 S800 625 820 860Z" fill="'+p[1]+'"/><circle cx="500" cy="500" r="420" fill="none" stroke="'+p[2]+'" opacity=".35" stroke-width="4"/>';}
function scene(p,seed,hero=false){
  const dots=Array.from({length:32},(_,i)=>'<circle cx="'+((i*173+seed)%980+10)+'" cy="'+((i*211+seed*3)%980+10)+'" r="'+(2+(i%4)*2)+'" fill="'+p[2]+'" opacity="'+(0.18+(i%4)*.12)+'"/>').join('');
  const x=hero?715:500;
  return '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient><linearGradient id="box" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[2]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient></defs><rect width="1000" height="1000" fill="url(#bg)"/>'+dots+'<g transform="translate('+x+' 525)"><circle r="330" fill="none" stroke="'+p[2]+'" opacity=".25" stroke-width="2"/><circle r="290" fill="none" stroke="'+p[2]+'" opacity=".15" stroke-width="2"/><g transform="rotate(-8)"><rect x="-175" y="-80" width="350" height="248" rx="26" fill="url(#box)"/><rect x="-195" y="-125" width="390" height="82" rx="21" fill="'+p[2]+'"/><path d="M-19 -125 H19 V168 H-19Z" fill="'+p[0]+'" opacity=".8"/><path d="M0 -125 C-174 -130 -151 -285 -60 -235 C-20 -213 0 -163 0 -125 C174 -130 151 -285 60 -235 C20 -213 0 -163 0 -125Z" fill="none" stroke="'+p[2]+'" stroke-width="15" stroke-linejoin="round"/></g><path d="M-245 -205 l12 26 28 10-28 10-12 26-10-26-28-10 28-10Z M247 128 l9 20 22 8-22 8-9 20-8-20-22-8 22-8Z" fill="'+p[2]+'"/></g>';
}
await Promise.all(manifest.assets.map(async asset=>{
  const seed=hash(asset.name);
  const palette=asset.kind==='icon'?palettes[3]:palettes[seed%palettes.length];
  const body=asset.kind==='icon'?icon(palette):asset.kind==='mascot'?flame(palette,true):asset.kind==='profile'?profile(palette):scene(palette,seed,asset.kind==='hero');
  const svg=header(asset.width,asset.height)+body+'</svg>';
  const file=resolve(new URL(asset.path,root).pathname);
  await mkdir(dirname(file),{recursive:true});
  const image=sharp(Buffer.from(svg));
  await (asset.path.endsWith('.png')?image.png():image.webp({quality:86})).toFile(file);
}));
console.log('Generated '+manifest.assets.length+' original CitaFuego raster assets.');
