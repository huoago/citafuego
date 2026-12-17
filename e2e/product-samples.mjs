// Only the isolated local, free build. Never attach test data to a customer order.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { SHOP_PRODUCTS } from '../src/lib/shop/catalog.ts';
import { LAUNCH_SKUS } from '../src/lib/shop/launch-catalog.ts';

const base='http://localhost:3000';
const dir=process.argv[2] || 'test-results/samples';
await mkdir(dir,{recursive:true});
const fields={'first-date':'2000-01-01','first-time':'07:00','first-offset':'-300',
  'second-date':'1998-07-08','second-time':'13:00','second-offset':'-300'};
const png=await sharp(await readFile('public/images/correspondencia.svg')).png().toBuffer();
const photo={name:'tarjeta.png',mimeType:'image/png',buffer:png};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const results=[];
try {
  const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
  await page.addInitScript(()=>localStorage.setItem('cf_analytics_consent','denied'));
  page.setDefaultTimeout(9000);
  for(const sku of LAUNCH_SKUS){
    const {slug}=SHOP_PRODUCTS.find(p=>p.sku===sku);
    const row={sku,slug};
    results.push(row);
    try {
      const response=await page.goto(base+'/shop/'+slug);
      if(!response.ok()) throw Error('shop '+response.status());
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) throw Error('sales page overflow');
      if(sku.startsWith('ASTRO_')){
        const res=await page.request.post(base+'/shop/report/'+sku,{headers:{origin:base},data:{fields,download:true}});
        if(!res.ok()) throw Error('report '+res.status());
        await writeFile(join(dir,sku+'.pdf'),await res.body());
        row.formats=['pdf'];
      } else {
        await page.goto(base+'/shop/'+slug+'/descarga',{waitUntil:'networkidle'});
        const area=page.locator('main > section.giftPanel');
        await area.getByRole('heading',{name:'Personaliza y descarga gratis'}).waitFor();
        for(const field of await area.locator('input:not([type]),input[type=text],textarea').all()){
          if(await field.isEditable()) await field.fill(await field.evaluate(el=>el.tagName==='TEXTAREA')?'Gracias por compartir este año conmigo.':'Ana y José');
        }
        for(const type of ['date','time']) for(const field of await area.locator('input[type='+type+']').all()) await field.fill(type==='date'?'2027-05-10':'18:30');
        for(const field of await area.locator('input[type=file]').all()) await field.setInputFiles(photo);
        for(const box of await area.locator('input[type=checkbox][required]').all()) await box.check();
        if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) throw Error('editor overflow');
        const buttons=area.getByRole('button',{name:/Descargar.*(PNG|PDF)/i});
        row.formats=[];
        for(const button of await buttons.all()){
          const [download]=await Promise.all([page.waitForEvent('download'),button.click()]);
          const ext=download.suggestedFilename().split('.').at(-1).toLowerCase();
          if(!['png','pdf'].includes(ext)) throw Error('format');
          await download.saveAs(join(dir,sku+'.'+ext));
          row.formats.push(ext);
        }
        if(!row.formats.length) throw Error('no file');
      }
      for(const ext of row.formats){
        const bytes=await readFile(join(dir,sku+'.'+ext));
        if(ext==='pdf'){
          row.pages=(await PDFDocument.load(bytes)).getPageCount();
          if(!row.pages) throw Error('empty PDF');
        } else {
          const img=await sharp(bytes).metadata();
          if(img.format!=='png'||!img.width||!img.height) throw Error('invalid PNG');
          row.pixels=[img.width,img.height];
        }
      }
    } catch(error){ row.error=error.message.split('\n')[0]; process.exitCode=1; }
    console.log(row.sku,row.error||row.formats);
  }
} finally {
  await browser.close();
  await writeFile(join(dir,'results.json'),JSON.stringify(results,null,2));
}
