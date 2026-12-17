import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const base=process.env.E2E_BASE_URL||'http://localhost:3091';
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.cameraCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.cameraCalls++;throw Error('camera denied')}});
 await page.goto(base+'/shop');
 const list=page.locator('[data-preview]');
 assert.equal(await list.count(),12);
 assert.equal(await page.locator('dialog canvas').count(),0);
 for(let i=0;i<12;i++){
  const width=[1440,390,768,360][i%4];
  await page.setViewportSize({width,height:890});
  const trigger=list.nth(i);
  await trigger.click();
  const dialog=page.locator('dialog[open]');
  const canvas=dialog.locator('canvas[data-ready=yes]');
  await canvas.waitFor({timeout:15000});
  const id=await trigger.getAttribute('data-preview');
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const button=name=>dialog.getByRole('button',{name,exact:true});
  await canvas.press('ArrowLeft');
  await canvas.click();
  for(const name of ['Girar','Pausa','Separar','Pasar hoja','Transparencia','Interior','Acercar','Restablecer'])await button(name).click();
  if(process.env.PREVIEW_SHOTS)await dialog.screenshot({path:process.env.PREVIEW_SHOTS+'/'+id+'.png'});
  if(!i){
   assert.equal(await page.evaluate(()=>window.cameraCalls),0);
   await button('Movimiento con cámara local').click();
   await button('Sin cámara · Usa los controles').waitFor();
   await button('2D').click();await dialog.locator('img').waitFor();
  }
  await button('Cerrar').click();
  await dialog.waitFor({state:'detached'});
  console.log(id,width,'OK');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
