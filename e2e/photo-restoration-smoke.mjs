import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=(process.env.E2E_BASE_URL||'http://127.0.0.1:3000').replace('127.0.0.1','localhost').replace(/\/$/,'');
const out='test-output/visual/photo';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});const assert=(ok,m)=>{if(!ok)throw Error(m);};
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await context.newPage();
 await page.goto(base+'/tools/restaurar-fotos',{waitUntil:'domcontentloaded'});
 const decline=page.getByRole('button',{name:'Rechazar',exact:true});if(await decline.isVisible())await decline.click();
 const fixture=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=220;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,300,220);g.addColorStop(0,'#736f69');g.addColorStop(1,'#b4ada4');x.fillStyle=g;x.fillRect(0,0,300,220);x.fillStyle='#938a7e';x.fillRect(72,48,150,120);x.fillStyle='#69615a';x.beginPath();x.arc(150,110,45,0,2*Math.PI);x.fill();return c.toDataURL('image/png').split(',')[1];});
 await page.locator('input[type=file]').setInputFiles({name:'synthetic-photo.png',mimeType:'image/png',buffer:Buffer.from(fixture,'base64')});
 await page.getByAltText('Fotografía original',{exact:true}).waitFor();
 assert(await page.getByRole('radio',{name:/CodeFormer/}).isDisabled(),'Unconfigured AI must not be enabled');
 let uploads=0;page.on('request',req=>{if(req.method()==='POST'&&req.url().includes('/api/tools/photo-restoration'))uploads++;});
 await page.getByRole('button',{name:'Restaurar en un clic'}).click();
 await page.getByAltText('Fotografía mejorada',{exact:true}).waitFor({timeout:15000});
 assert(uploads===0,'Local processing unexpectedly uploaded the image');
 const changed=await page.evaluate(async()=>{const images=[...document.images].filter(i=>['Fotografía original','Fotografía mejorada'].includes(i.alt));await Promise.all(images.map(i=>i.decode()));const pixels=images.map(i=>{const c=document.createElement('canvas');c.width=300;c.height=220;const x=c.getContext('2d');x.drawImage(i,0,0,300,220);return x.getImageData(0,0,300,220).data;});return pixels[0].some((v,i)=>Math.abs(v-pixels[1][i])>15);});
 assert(changed,'The local enhancement did not actually change image pixels');
 await page.getByRole('slider',{name:'Comparar antes y después'}).fill('35');
 await page.screenshot({path:out+'/local-before-after.png',fullPage:true});
 const download=page.waitForEvent('download');await page.getByRole('link',{name:'Descargar resultado'}).click();assert((await download).suggestedFilename()==='citafuego-foto-restaurada.jpg','Missing restored image download');
 const r=await context.request.post(base+'/api/tools/photo-restoration',{data:Buffer.from(fixture,'base64'),headers:{'Content-Type':'image/png'}});
 assert(r.status()===503,'Unconfigured inference endpoint did not fail closed');
 await context.close();console.log('Local photo enhancement, pixel comparison, download and disabled AI endpoint verified.');
}finally{await browser.close();}
