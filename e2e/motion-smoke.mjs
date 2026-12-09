import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const base=(process.env.E2E_BASE_URL||'http://127.0.0.1:3000').replace('127.0.0.1','localhost').replace(/\/$/,'');
const out='test-output/visual/motion';
await mkdir(out,{recursive:true});
const results=[];
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const assert=(ok,message)=>{if(!ok)throw new Error(message);};
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
async function cadence(page){
  return page.evaluate(()=>new Promise(resolve=>{
    const samples=[];let first=0,last=0;
    function frame(now){
      if(!first)first=now;
      if(last)samples.push(now-last);
      last=now;
      if(now-first<1800)requestAnimationFrame(frame);
      else{
        const sorted=[...samples].sort((a,b)=>a-b);
        resolve({durationMs:now-first,callbacks:samples.length,medianIntervalMs:sorted[Math.floor(sorted.length/2)]??null,p95IntervalMs:sorted[Math.floor((sorted.length-1)*.95)]??null,maxIntervalMs:sorted.at(-1)??null});
      }
    }
    requestAnimationFrame(frame);
  }));
}
async function record(name,run){
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',recordVideo:{dir:out,size:{width:1280,height:800}}});
  const page=await context.newPage();
  const clip=page.video();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{const measurements=await run(page);results.push({name,ok:true,...measurements,errors});}
  catch(error){results.push({name,ok:false,error:String(error),errors});throw error;}
  finally{await context.close();if(clip){await clip.saveAs(out+'/'+name+'.webm');await clip.delete();}}
}
async function consent(page){const decline=page.getByRole('button',{name:'Rechazar',exact:true});if(await decline.isVisible())await decline.click();}
try{
  await record('studio-live',async page=>{
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});await consent(page);
    const studio=page.locator('[data-robot-studio]');
    const enable=studio.getByRole('button',{name:'Activar estudio 3D',exact:true});
    if(await enable.isVisible())await enable.click();
    const hero=studio.locator('[data-mode="hero"][data-ready="true"]');
    await hero.waitFor({timeout:25000});await hero.scrollIntoViewIfNeeded();
    const canvas=hero.locator('canvas');
    const before=hash(await canvas.screenshot());const timing=await cadence(page);const after=hash(await canvas.screenshot());
    assert(before!==after,'The visible 3D hero did not change across live frames');
    await studio.locator('[aria-label="Escenas del recorrido"] button').first().click();
    await studio.locator('[data-mode="automation"][data-ready="true"] [data-rendered-mode="automation"]').waitFor({timeout:25000});
    const typing=await cadence(page);
    return {hero:timing,automation:typing,changed:true};
  });
  await record('chrome-live',async page=>{
    await page.goto(base+'/marca',{waitUntil:'domcontentloaded'});await consent(page);
    const liquid=page.locator('[data-liquid-stage]');await liquid.scrollIntoViewIfNeeded();
    const enable=liquid.getByRole('button',{name:'Activar vista 3D'});if(await enable.isVisible())await enable.click();
    await page.locator('[data-liquid-stage][data-3d="true"]').waitFor({timeout:25000});
    const slider=liquid.getByRole('slider');await slider.fill('0');
    await liquid.getByRole('button',{name:'Reproducir animación'}).click();
    const start=Date.now();const timing=await cadence(page);
    await page.waitForFunction(()=>Number(document.querySelector('[data-liquid-stage] input[type=range]')?.value)>=99,{},{timeout:45000});
    return {timing,elapsedMs:Date.now()-start,end:Number(await slider.inputValue())};
  });
  await record('christmas-live',async page=>{
    await page.goto(base+'/gifts/navidad',{waitUntil:'domcontentloaded'});await consent(page);
    const stage=page.locator('[data-holiday-stage]');await stage.scrollIntoViewIfNeeded();
    const slider=stage.getByRole('slider');await slider.fill('0');
    await stage.getByRole('button',{name:'Reproducir Navidad'}).click();
    const timing=await cadence(page);
    await stage.getByRole('button',{name:'Pausar Navidad'}).click();
    const stopped=await slider.inputValue();const canvas=stage.locator('canvas');
    const before=hash(await canvas.screenshot());await page.waitForTimeout(650);const after=hash(await canvas.screenshot());
    assert(await slider.inputValue()===stopped,'Christmas time advanced while paused');
    assert(before===after,'Christmas canvas changed while paused');
    await stage.getByRole('button',{name:'Reiniciar Navidad'}).click();
    const start=Date.now();
    await page.waitForFunction(()=>Number(document.querySelector('[data-holiday-stage] input[type=range]')?.value)>=21.9,{},{timeout:45000});
    return {timing,elapsedMs:Date.now()-start,pausedAt:stopped,pauseStable:true,end:Number(await slider.inputValue())};
  });
}finally{
  await browser.close();
  await writeFile(out+'/motion-report.json',JSON.stringify({environment:'CI Chromium software rendering; rAF callback cadence is not GPU frame presentation rate',results},null,2));
}
