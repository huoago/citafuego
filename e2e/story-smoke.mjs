import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=(process.env.E2E_BASE_URL||'http://127.0.0.1:3000').replace('127.0.0.1','localhost').replace(/\/$/,'');
const out='test-output/visual/story';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});const assert=(ok,m)=>{if(!ok)throw Error(m);};
const id='abcdefghijklmnopqrstuvwxABCDEFGH';let envelope;
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 // Isolated network fixture verifies the client encrypt/share/decrypt flow, not production storage.
 await context.route('**/api/gifts/story*',async route=>{
   const req=route.request();
   if(req.method()==='POST'){
     envelope=req.postDataJSON();assert(Object.keys(envelope).sort().join(',')==='ciphertext,iv,version','Cleartext leaked in request');
     assert(!JSON.stringify(envelope).includes('Una carta privada'),'Cleartext letter leaked');
     await route.fulfill({status:201,json:{id}});return;
   }
   if(req.method()==='GET'&&new URL(req.url()).searchParams.get('id')===id&&envelope){await route.fulfill({status:200,json:envelope});return;}
   await route.fulfill({status:404,json:{error:'not_found'}});
 });
 await page.goto(base+'/gifts/historia',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Tu nombre',{exact:true}).fill('Alex');
 await page.getByLabel('Nombre de la persona',{exact:true}).fill('Sofía');
 await page.getByLabel('Juntos desde',{exact:true}).fill('2023-03-06');
 await page.getByLabel('Carta de amor',{exact:true}).fill('Una carta privada');
 await page.getByLabel('Vale de regalo',{exact:false}).fill('Una cena juntos');
 await page.getByRole('button',{name:'+ Añadir pregunta',exact:true}).click();
 await page.getByLabel('Pregunta 1',{exact:true}).fill('¿Quién dijo hola?');
 await page.getByLabel('Opción 1',{exact:true}).fill('Yo');
 await page.getByLabel('Opción 2',{exact:true}).fill('Tú');
 await page.getByRole('checkbox',{name:/Tengo permiso/}).check();
 await page.getByRole('button',{name:'Crear enlace privado',exact:true}).click();
 const link=page.getByLabel('Enlace privado',{exact:true});await link.waitFor({timeout:20000});const url=await link.inputValue();
 assert(new URL(url).hash.startsWith('#'+id+'.'),'Missing fragment-only key');
 await page.getByAltText('Código QR del enlace privado').waitFor();
 await page.screenshot({path:out+'/editor-share.png',fullPage:true});
 const receiver=await context.newPage();await receiver.goto(url,{waitUntil:'domcontentloaded'});
 await receiver.getByRole('button',{name:'Abrir nuestro regalo'}).click();
 await receiver.getByText('Una carta privada',{exact:true}).waitFor();
 await receiver.getByRole('button',{name:'Descubrir la sorpresa ♥'}).click();
 await receiver.getByRole('button',{name:'Tú',exact:true}).click();await receiver.getByRole('button',{name:'Continuar',exact:true}).click();
 assert(await receiver.getByText('Casi… inténtalo otra vez ♥').isVisible(),'Wrong answer was not rejected');
 assert(await receiver.locator('[data-voucher]').count()===0,'Voucher unlocked early');
 await receiver.getByRole('button',{name:'Yo',exact:true}).click();await receiver.getByRole('button',{name:'Continuar',exact:true}).click();
 await receiver.locator('[data-voucher]').waitFor();
 await receiver.screenshot({path:out+'/recipient.png',fullPage:true});
 await context.close();console.log('Encrypted story UI fixture passed; production database not tested.');
}finally{await browser.close();}
