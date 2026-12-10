import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const base=(process.env.E2E_BASE_URL||'http://127.0.0.1:3000').replace('127.0.0.1','localhost').replace(/\/$/,'');
const out='test-output/visual';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  const consent=page.getByRole('button',{name:'Rechazar',exact:true});
  if(await consent.isVisible())await consent.click();
  await page.locator('[data-robot-studio] [data-mode="hero"]').screenshot({path:out+'/studio-hero.png'});
  const studio=page.locator('[data-robot-studio]');
  assert(await studio.locator('[data-mode="hero"][data-mascot="flame"] svg').count()===6,'Fallback must show all six branded flame characters');
  await studio.getByRole('button',{name:'Activar estudio 3D',exact:true}).click();
  await studio.locator('[data-mode="hero"][data-ready="true"] [data-mascot-geometry="flame-v1"]').waitFor({timeout:20000});
  await studio.locator('[data-mode="hero"]').screenshot({path:out+'/studio-hero-webgl.png'});
  // Capture all five editorial chapters without scrolling the canvas again during capture.
  const story=studio.locator('[data-scene-side]');
  const chapters=['automation','creative','review','whiteboard','desk'];
  for(const [index,mode] of chapters.entries()){
    await story.locator('[aria-label="Escenas del recorrido"] button').nth(index).click();
    await story.locator('[data-mode="'+mode+'"][data-ready="true"] [data-rendered-mode="'+mode+'"]').waitFor({timeout:20000});
    assert(await story.getAttribute('data-scene-side')===([1,2,4].includes(index)?'right':'left'),'Wrong editorial scene side for '+mode);
    await page.screenshot({path:out+'/studio-chapter-'+mode+'.png'});
  }
  await studio.getByRole('button',{name:'Azul',exact:true}).click();
  await studio.getByRole('button',{name:'Gel translúcido',exact:true}).click();
  await studio.locator('[data-mode="custom"][data-ready="true"]').waitFor({timeout:20000});
  await studio.locator('[data-mode="custom"]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.screenshot({path:out+'/studio-custom-workspace.png'});
  await studio.locator('[data-mode="custom"]').screenshot({path:out+'/studio-custom.png'});
  await studio.getByRole('button',{name:'Seleccionar Astrología',exact:true}).click();
  await studio.getByRole('button',{name:'Mate',exact:true}).click();
  assert(await studio.locator('[data-mode="custom"]').getAttribute('data-character')==='3','Wrong character selected');
  await studio.getByRole('button',{name:'Seleccionar Regalos',exact:true}).click();
  assert(await studio.locator('[data-mode="custom"]').getAttribute('data-finish')==='jelly','Customizer lost independent character material');
  assert(await studio.locator('[data-mode="custom"]').getAttribute('data-color')==='#2d8dff','Customizer lost independent character color');
  await studio.locator('[data-mode="rooms"]').scrollIntoViewIfNeeded();
  await studio.locator('[data-mode="rooms"][data-ready="true"]').waitFor({timeout:20000});
  await studio.locator('[data-mode="rooms"]').screenshot({path:out+'/studio-rooms.png'});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(base+'/marca',{waitUntil:'domcontentloaded'});
  const liquid=page.locator('[data-liquid-stage]');
  await liquid.getByRole('button',{name:'Activar vista 3D'}).click();
  await page.locator('[data-liquid-stage][data-3d="true"]').waitFor({timeout:20000});
  for(const value of [0,15,23,35,50,58,64,80,100]){
    await liquid.getByRole('slider').fill(String(value));
    await page.locator('[data-liquid-hero]').screenshot({path:out+'/brand-'+value+'.png'});
  }
  // Verify continuous playback independently of slider-driven still captures.
  const chromeProgress=liquid.getByRole('slider');
  await chromeProgress.fill('0');
  await liquid.getByRole('button',{name:'Reproducir animación'}).click();
  await page.waitForFunction(()=>Number(document.querySelector('[data-liquid-stage] input[type=range]')?.value)>5,{},{timeout:15000});
  await liquid.getByRole('button',{name:'Pausar animación'}).click();
  const pausedAt=Number(await chromeProgress.inputValue());
  await page.waitForTimeout(450);
  assert(Math.abs(Number(await chromeProgress.inputValue())-pausedAt)<=1,'Chrome timeline advanced after pause');
  await page.locator('[data-liquid-hero]').screenshot({path:out+'/brand-playback-paused.png'});
  await chromeProgress.fill('0');
  assert(Number(await chromeProgress.inputValue())===0,'Chrome rewind did not restore beginning');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base+'/gifts/navidad',{waitUntil:'domcontentloaded'});
  const holiday=page.locator('[data-holiday-stage]');
  for(const [phase,time] of [[0,1.9],[1,6.8],[2,10.5],[3,15.8],[4,21.5]]){
    await holiday.getByRole('slider').fill(String(time));
    await page.locator('[data-holiday-stage="'+phase+'"]').waitFor();
    await page.locator('[data-holiday] section').first().screenshot({path:out+'/christmas-'+phase+'.png'});
  }
  // This route exists only in this local CI build. It uses explicitly marked fixture data.
  await page.goto(base+'/visual-admin-fixture',{waitUntil:'domcontentloaded'});
  await page.getByText('CI · DATOS SINTÉTICOS / TEST ONLY',{exact:true}).waitFor();
  const admin=page.locator('[data-observatory]');
  await admin.locator('canvas[data-rendered=true]').waitFor({timeout:20000});
  assert(!(await admin.locator('[data-observatory-nav]').isVisible()),'Duplicate observatory sidebar is visible');
  const width=await page.locator('.adminLayout').evaluate(el=>({page:window.innerWidth,actual:el.getBoundingClientRect().width}));
  assert(width.actual>=width.page-2,'Admin is not full width: '+JSON.stringify(width));
  await page.screenshot({path:out+'/admin-overview.png'});
  await admin.locator('details').filter({hasText:'Laboratorio de efectos'}).locator('summary').click();
  const effects=admin.locator('[data-command-effects]');
  for(const mode of ['Red','Code body','Layer explode','Particle fracture']){
    await effects.getByRole('button',{name:mode,exact:true}).click();
    if(mode==='Layer explode'){
      const layers=effects.getByRole('slider',{name:'Separación de capas'});
      await effects.getByRole('button',{name:'Reunir capas',exact:true}).click();
      assert(await layers.inputValue()==='0','Layer stack did not collapse');
      await effects.screenshot({path:out+'/admin-layer-collapsed.png'});
      await effects.getByRole('button',{name:'Expandir capas',exact:true}).click();
      assert(await layers.inputValue()==='100','Layer stack did not expand');
    }
    if(mode==='Particle fracture')await effects.getByRole('button',{name:'Dispersar',exact:true}).click();
    await effects.screenshot({path:out+'/admin-'+mode.toLowerCase().replaceAll(' ','-')+'.png'});
  }
  await effects.getByRole('button',{name:'Reunir',exact:true}).click();
  const slider=effects.getByRole('slider',{name:'Dispersión de partículas'});
  assert(await slider.inputValue()==='0','Particle reconstruction did not reset');
  const video=admin.locator('[data-video-command]');
  await video.getByRole('searchbox',{name:'Buscar concepto'}).fill('Ingresos');
  assert(await video.getByRole('button',{name:'Ingresos capturados',exact:true}).isVisible(),'Dictionary search lost its result');
  assert(await video.getByRole('heading',{name:'Ingresos capturados',exact:true}).isVisible(),'Dictionary detail did not follow the search result');
  await video.screenshot({path:out+'/admin-data-review.png'});
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const p=await mobile.newPage();
  await p.goto(base+'/',{waitUntil:'domcontentloaded'});
  const decline=p.getByRole('button',{name:'Rechazar',exact:true});
  if(await decline.isVisible())await decline.click();
  await p.screenshot({path:out+'/mobile-home.png'});
  const link=p.locator('[data-service-rail] a[href="/contacto#comentarios"]');
  await link.scrollIntoViewIfNeeded();
  await p.screenshot({path:out+'/mobile-feedback-before.png'});
  try{
    await link.tap();
    await p.waitForURL('**/contacto#comentarios',{timeout:15000});
    await p.locator('#comentarios').waitFor();
    await p.screenshot({path:out+'/mobile-feedback-after.png'});
  }catch(err){await p.screenshot({path:out+'/mobile-feedback-failure.png'});console.error('Feedback navigation location:',p.url());throw err;}
  await mobile.close();
  console.log('Visual fixture and public scene captures completed.');
}finally{await browser.close();}
