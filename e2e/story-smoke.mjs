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
 // Generate our own media fixtures: no third-party photos, music or personal details.
 const picture=async color=>Buffer.from(await page.evaluate(color=>{const c=document.createElement('canvas');c.width=240;c.height=300;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,240,300);x.fillStyle='#fff3e8';x.beginPath();x.arc(120,120,50,0,Math.PI*2);x.fill();return c.toDataURL('image/png').split(',')[1];},color),'base64');
 const red=await picture('#a13e68'),blue=await picture('#4c7097');
 await page.getByLabel('Foto de portada',{exact:true}).setInputFiles({name:'cover.png',mimeType:'image/png',buffer:red});
 await page.getByAltText('Portada',{exact:true}).waitFor();
 await page.getByLabel(/Añadir fotografía/).setInputFiles({name:'one.png',mimeType:'image/png',buffer:red});
 await page.getByAltText('Foto 1',{exact:true}).waitFor();
 await page.getByLabel('Pie de foto',{exact:true}).first().fill('Recuerdo uno');
 await page.getByLabel(/Añadir fotografía/).setInputFiles({name:'two.png',mimeType:'image/png',buffer:blue});
 await page.getByAltText('Foto 2',{exact:true}).waitFor();
 await page.getByLabel('Pie de foto',{exact:true}).last().fill('Recuerdo dos');
 const rate=16000,samples=rate*3,wav=Buffer.alloc(44+samples*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++)wav.writeInt16LE(Math.round(Math.sin(i/rate*440*Math.PI*2)*3500),44+i*2);
 await page.getByLabel('Título de nuestra canción',{exact:true}).fill('Melodía de prueba');
 await page.getByLabel(/Archivo de audio/).setInputFiles({name:'tone.wav',mimeType:'audio/wav',buffer:wav});
 await page.getByRole('button',{name:'Quitar canción',exact:true}).waitFor();
 await page.getByLabel(/Mensaje de voz \(archivo/).setInputFiles({name:'voice.wav',mimeType:'audio/wav',buffer:wav});
 await page.getByRole('button',{name:'Quitar mensaje de voz',exact:true}).waitFor();
 await page.getByRole('button',{name:'+ Añadir recuerdo',exact:true}).click();
 await page.getByLabel('Título',{exact:true}).last().fill('Nuestro paseo');
 await page.getByLabel('Recuerdo',{exact:true}).fill('Una tarde especial');
 await page.getByRole('button',{name:'+ Añadir lugar',exact:true}).click();
 await page.getByLabel('Lugar',{exact:true}).fill('Lugar de prueba');
 await page.getByLabel('Latitud',{exact:true}).fill('-12.0464');
 await page.getByLabel('Longitud',{exact:true}).fill('-77.0428');
 await page.getByLabel('Historia',{exact:true}).fill('Historia del lugar de prueba');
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
 await receiver.getByAltText('Nuestra fotografía de portada',{exact:true}).waitFor();
 await receiver.getByAltText('Recuerdo uno',{exact:true}).waitFor();
 await receiver.getByRole('button',{name:'Foto siguiente',exact:true}).click();
 await receiver.getByAltText('Recuerdo dos',{exact:true}).waitFor();
 await receiver.getByText('Una tarde especial',{exact:true}).waitFor();
 await receiver.getByText('Historia del lugar de prueba',{exact:true}).waitFor();
 await receiver.getByRole('button',{name:'Reproducir Melodía de prueba',exact:true}).click();
 await receiver.waitForFunction(()=>document.querySelector('audio')?.currentTime>.15,{},{timeout:12000});
 await receiver.getByRole('button',{name:'Pausar Melodía de prueba',exact:true}).click();
 await receiver.getByRole('button',{name:'Reproducir De Alex',exact:true}).click();
 await receiver.waitForFunction(()=>document.querySelectorAll('audio')[1]?.currentTime>.15,{},{timeout:12000});
 await receiver.getByRole('button',{name:'Pausar De Alex',exact:true}).click();
 await receiver.screenshot({path:out+'/recipient-with-media.png',fullPage:true});
 await receiver.getByRole('button',{name:'Descubrir la sorpresa ♥'}).click();
 await receiver.getByRole('button',{name:'Tú',exact:true}).click();await receiver.getByRole('button',{name:'Continuar',exact:true}).click();
 assert(await receiver.getByText('Casi… inténtalo otra vez ♥').isVisible(),'Wrong answer was not rejected');
 assert(await receiver.locator('[data-voucher]').count()===0,'Voucher unlocked early');
 await receiver.getByRole('button',{name:'Yo',exact:true}).click();await receiver.getByRole('button',{name:'Continuar',exact:true}).click();
 await receiver.locator('[data-voucher]').waitFor();
 await receiver.screenshot({path:out+'/recipient.png',fullPage:true});
 await context.close();console.log('Encrypted story UI fixture passed; production database not tested.');
}finally{await browser.close();}
