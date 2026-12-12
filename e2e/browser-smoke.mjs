import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

const appUrl = new URL(process.env.E2E_BASE_URL || 'http://localhost:3000');
// Next normalizes the loopback IP to localhost in its same-origin guard.
if (appUrl.hostname === '127.0.0.1') appUrl.hostname = 'localhost';
const base = appUrl.href.replace(/\/$/, '');
let submittedIdea = false;
function expect(value,message){if(!value)throw new Error(message);}

const publicRoutes=['/','/fitness','/fitness/territorio','/fitness/puntos','/iniciar-sesion','/registro','/community-guidelines','/help','/como-funciona','/explorar','/lima','/lima/miraflores','/guias','/guias/seguridad-en-citas-online','/safety','/seguridad-privacidad','/privacidad','/terminos','/verificacion','/blog-info','/stories-info','/premium-info','/para-ti-info','/random-connect','/match-intelligence'];
const giftTiles = ['Amigo Secreto', 'Calendario', 'Tarjetas', 'Cumpleaños'];

async function assertHomeInteractions(page) {
  const mascots=page.locator('[data-mascot]');
  expect(await mascots.count()===6,'home must expose six individual mascot hotspots');
  for (const [index,href] of ['/tools','/shop','/ai','/tools/pdf','/gifts','/astro'].entries()) {
    const group=mascots.nth(index);
    await group.locator('button[aria-expanded]').hover();
    const target=group.locator(`a[href="${href}"]`);
    await target.waitFor();
    const selected = group.locator('[data-mascot-actor]');
    const card = group.locator('div[id^="mascot-preview"]');
    await page.waitForFunction(({name}) => {
      const group = document.querySelector('[data-mascot="' + name + '"]');
      const figure = group?.querySelector('[data-mascot-actor]');
      const card = group?.querySelector('div[id^="mascot-preview"]');
      const trigger = group?.querySelector('button[aria-expanded]');
      if (!(figure && card && trigger)) return false;
      const actor = figure.getBoundingClientRect();
      const origin = trigger.getBoundingClientRect();
      return card.getBoundingClientRect().left > actor.right
        && actor.x + actor.width / 2 < origin.x + origin.width / 2 - 4;
    }, { name: await group.getAttribute('data-mascot') });
    expect(await selected.isVisible() && await card.isVisible(), 'selected mascot and preview card must share the stage');
    expect(await mascots.nth((index + 1) % 6).getAttribute('data-highlight') === 'false', 'other mascots must be out of the spotlight');
    await target.hover();
    expect(await target.isVisible(),'mascot preview must stay open under the pointer');
    await page.keyboard.press('Escape');
    await target.waitFor({state:'hidden'});
  }
  await page.keyboard.press('Control+k');
  const search=page.getByRole('dialog',{name:'Buscar una herramienta'});
  await search.getByRole('searchbox').fill('carta astral');
  await search.locator('a[href="/astro/carta-natal"]').waitFor();
  await page.keyboard.press('ArrowDown');
  expect(await search.locator('a[href="/astro/carta-natal"]').evaluate(a=>a===document.activeElement),'quick search cannot select a result by keyboard');
  await page.keyboard.press('Escape');
  await search.waitFor({state:'hidden'});
  try{
    await page.getByRole('button',{name:/Qué función gratis/}).hover();
    await page.getByText('Una idea pública de ejemplo.').waitFor();
    await page.getByLabel('Tu idea').fill('Un conversor gratuito para calendarios.');
    await page.getByRole('button',{name:'Enviar idea'}).click();
    await page.getByText(/Recibimos tu idea/).waitFor();
    expect(submittedIdea,'guest feedback did not reach the API');
    await page.keyboard.press('Escape');
  }finally{/* route stays installed for the page lifetime */}
}

async function assertTikTokTool(page) {
  await page.goto(base+'/tools');
  await page.locator('main a[href="/tools/tiktok"]').first().waitFor();
  await page.goto(base+'/tools/tiktok');
  const box=page.getByLabel('Enlace de TikTok');
  await box.fill('https://www.tiktok.com.attacker.test/@persona/video/6718335390845095173');
  await page.getByRole('button',{name:'Buscar descargas'}).click();
  await page.getByText('Pega un enlace a un video o a una publicación de fotos de TikTok.').waitFor();
  const routePattern='**/api/tools/tiktok';
  await page.route(routePattern,async route=>{
    const data=route.request().postDataJSON();
    expect(data.link==='https://www.tiktok.com/@scout2015/video/6718335390845095173','TikTok request contains tracking parameters');
    await route.fulfill({json:{id:'6718335390845095173',title:'Ejemplo de descarga',author:'Creador',cover:null,duration:10,assets:[
      {kind:'hd',index:0,clean:true,href:'/api/tools/tiktok/download?t=demo',direct:'https://v16m.tiktokcdn-us.com/video'},
      {kind:'audio',index:0,href:'/api/tools/tiktok/download?t=audio',direct:'https://v16m.tiktokcdn-us.com/audio'},
      {kind:'photo',index:1,href:'/api/tools/tiktok/download?t=photo',direct:'https://v16m.tiktokcdn-us.com/photo'},
    ]}});
  });
  try {
    await box.fill('https://www.tiktok.com/@scout2015/video/6718335390845095173?tracking=discard');
    await page.getByRole('button',{name:'Buscar descargas'}).click();
    await page.getByRole('heading',{name:'Archivos disponibles'}).waitFor();
    expect(await page.getByRole('link',{name:'Descargar MP4 HD sin marca'}).isVisible(),'TikTok HD download missing');
    expect(await page.getByRole('link',{name:'Descargar Audio de la publicación'}).isVisible(),'TikTok audio download missing');
    expect(await page.getByRole('link',{name:'Descargar Foto 1'}).isVisible(),'TikTok photo download missing');
  } finally {
    await page.unroute(routePattern);
  }
}

async function assertFitnessPoints(page) {
  const routePattern=/\/api\/fitness\/points(?:\?.*)?$/;
  const commitment='a'.repeat(64);
  const hash=createHash('sha256').update('0'.repeat(64)+':1:65536:'+commitment+':conquest:0').digest('hex');
  let redeemed=false;
  await page.route(routePattern,async route=>{
    const request=route.request();
    if(request.method()==='POST'){
      redeemed=true;
      return route.fulfill({json:{status:'ok'}});
    }
    return route.fulfill({json:{issued:65536,serial:1,hash,balance:redeemed?57344:65536,palette:redeemed,
      epoch:0,retiredUnits:0,nextHalving:'2030-12-11T18:00:00Z',pools:{signup:0,referral:0,conquest:65536,reserve:0,retirement:0},
      history:[],receipts:[{serial:1,units:65536,commitment,hash,pool:'conquest',epoch:0}]}});
  });
  try {
    await page.goto(base+'/fitness/puntos');
    await page.getByRole('heading',{level:1,name:'Puntos de territorio.'}).waitFor();
    await page.getByRole('button',{name:'Verificar registro'}).click();
    await page.getByText(/Emisiones verificadas: 1/).waitFor();
    await page.getByRole('button',{name:/Desbloquear/}).click();
    await page.getByText(/Paleta desbloqueada/).waitFor();
    expect(await page.getByText('56 pts',{exact:true}).isVisible(),'points redemption did not show the updated balance');
    expect(await page.getByRole('link',{name:'Usar en el mapa'}).isVisible(),'redeemed palette has no map entry');
  } finally {
    await page.unroute(routePattern);
  }
}

async function assertFitness(page) {
  await page.goto(base + '/fitness');
  await page.getByText('Circuito de ejemplo').waitFor();
  await page.locator('.globalSiteMenu summary').click();
  expect(await page.locator('.globalSiteMenuPanel a[href="/fitness"]').isVisible(), 'fitness missing from the grouped navigation menu');
  await page.keyboard.press('Escape');
  const file = page.getByLabel('Importar GPX');
  await file.setInputFiles({name:'bad.gpx', mimeType:'application/gpx+xml', buffer:Buffer.from('<xml/>')});
  await page.locator('#territorio [role="status"]').filter({hasText:'El archivo debe ser un GPX válido.'}).waitFor();
  const track = [[0,0],[0,.002],[.002,.002],[.002,0],[0,0]]
    .map(([lat,lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('');
  await file.setInputFiles({name:'loop.gpx', mimeType:'application/gpx+xml', buffer:Buffer.from(`<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>${track}</trkseg></trk></gpx>`)});
  await page.getByText('¡Territorio conquistado!').waitFor();
  await page.getByRole('button',{name:'Guardar carrera'}).click();
  await page.getByRole('button',{name:/Eliminar carrera/}).waitFor();
  const training = page.locator('#entrenamiento');
  await training.getByRole('button',{name:'Semana 2',exact:true}).click();
  await training.getByRole('checkbox',{name:/Sesión 1/}).check();
  await page.reload();
  await training.getByRole('button',{name:'Semana 2',exact:true}).click();
  expect(await training.getByRole('checkbox',{name:/Sesión 1/}).isChecked(),'fitness plan lost its saved progress');
  await page.getByRole('button',{name:/Eliminar carrera/}).click();
  await page.getByText('Cuando guardes tu primera carrera, podrás comparar tus resultados aquí.').waitFor();
  await page.evaluate(() => {
    navigator.geolocation.watchPosition = (_success, error) => {
      setTimeout(() => error({code:1}), 0);
      return -1;
    };
  });
  await page.getByRole('button',{name:'Iniciar carrera GPS'}).click();
  await page.locator('#territorio [role="status"]').filter({hasText:/El permiso de ubicación fue rechazado/}).waitFor();
}

function wavFixture() {
  const count = 4000;
  const wav = Buffer.alloc(44 + count * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) wav.writeInt16LE(Math.round(Math.sin(i * Math.PI * .15) * 8000), 44 + i * 2);
  return wav;
}

async function assertLocalTools(page) {
  await page.goto(base + '/tools/imagenes');
  expect(!(await page.getByRole('dialog', {name:'Preferencias de medición'}).isVisible()), 'the converter is covered by the analytics prompt');
  const image = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="purple"/></svg>';
  const requests = [];
  const record = request => { if (request.method() !== 'GET') requests.push(request.url()); };
  page.on('request', record);
  try {
    await page.getByLabel('Formato de salida').selectOption('png');
    await page.locator('input[type="file"]').setInputFiles([
      {name:'primera.svg', mimeType:'image/svg+xml', buffer:Buffer.from(image)},
      {name:'segunda.svg', mimeType:'image/svg+xml', buffer:Buffer.from(image)},
    ]);
    await page.getByRole('button', {name:'Procesar en mi dispositivo'}).click();
    await page.getByText('Archivos listos (2)', {exact:true}).waitFor();
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', {name:'Descargar ZIP'}).click(),
    ]);
    expect(download.suggestedFilename() === 'citafuego-archivos.zip', 'the batch did not provide a ZIP download');

    await page.goto(base + '/tools/texto');
    await page.getByLabel('Operación').selectOption('base64-encode');
    await page.getByLabel('Pega o escribe texto').fill('Hola, CitaFuego');
    await page.getByRole('button', {name:'Procesar en mi dispositivo'}).click();
    await page.getByText('Archivos listos (1)', {exact:true}).waitFor();
    await page.getByLabel('Operación').selectOption('data');
    await page.getByLabel('Formato de entrada').selectOption('json');
    await page.getByLabel('Formato de salida').selectOption('xml');
    await page.getByLabel('Pega o escribe texto').fill('{"text":" value " ,"items":[1,false,null]}');
    await page.getByRole('button', {name:'Procesar en mi dispositivo'}).click();
    await page.getByText('Archivos listos (1)', {exact:true}).waitFor();
    const [xml] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', {name:'Descargar', exact:true}).click(),
    ]);
    expect(xml.suggestedFilename() === 'texto.xml', 'XML conversion did not generate its output file');

    const mediaPage = await page.goto(base + '/tools/multimedia');
    expect(mediaPage.headers()['content-security-policy']?.includes("connect-src 'self';"), 'media conversion cannot use the network outside CitaFuego');
    await page.locator('input[type="file"]').setInputFiles({ name: 'sample.wav', mimeType: 'audio/wav', buffer: wavFixture() });
    await page.getByRole('button', { name: 'Procesar en mi dispositivo' }).click();
    await page.getByText('Archivos listos (1)', { exact: true }).waitFor();
    const [mp3] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar', exact: true }).click(),
    ]);
    const encoded = await readFile(await mp3.path());
    expect(mp3.suggestedFilename() === 'sample.mp3' && encoded.length > 100 &&
      (encoded.subarray(0, 3).toString() === 'ID3' || (encoded[0] === 255 && (encoded[1] & 224) === 224)), 'MP3 conversion must return encoded audio bytes');

    await page.goto(base + '/tools/pdf');
    await page.getByLabel('Operación').selectOption('to-word');
    await page.getByLabel('Reconocimiento de escaneos (OCR)').selectOption('spa');
    const scan = await readFile(new URL('./fixtures/spanish-scan.pdf', import.meta.url));
    await page.locator('input[type="file"]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: scan });
    await page.getByRole('button', { name: 'Procesar en mi dispositivo' }).click();
    await page.getByText('Archivos listos (1)', { exact: true }).waitFor({ timeout: 60000 });
    const [docx] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar', exact: true }).click(),
    ]);
    const word = await JSZip.loadAsync(await readFile(await docx.path()));
    const editable = await word.file('word/document.xml')?.async('string');
    expect(editable?.includes('Factura de prueba') && editable.includes('Total de servicio: 45'), 'PDF OCR failed to generate editable Spanish text');
    expect(requests.length === 0, 'local conversion sent a non-GET request');
  } finally {
    page.off('request', record);
  }
}

async function assertPublicQualityFixes(page) {
  const widget = await page.goto(base + '/tools/widget/generador-qr');
  expect(widget?.status() === 200, 'the QR embed route is missing');
  expect(!widget.headers()['x-frame-options'], 'the public tool widget is blocked from embedding');
  expect(widget.headers()['content-security-policy']?.includes('frame-ancestors https: http:'), 'the widget embedding policy is missing');
  await page.locator('[data-tool-widget]').getByRole('heading', {name:'Generador de QR'}).waitFor();
  const normalTool = await page.request.get(base + '/tools/generador-qr');
  expect(normalTool.headers()['x-frame-options'] === 'DENY', 'the full tool page lost framing protection');

  await page.goto(base + '/tools/embed');
  const code = await page.getByLabel('Código para Horóscopo de hoy').inputValue();
  const host = createServer((request, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(code.replace('https://citafuego.com', base));
  });
  await new Promise(resolve => host.listen(0, 'localhost', resolve));
  try {
    await page.goto('http://localhost:' + host.address().port);
    const horoscope = page.frameLocator('iframe');
    await horoscope.locator('form.astroForm:not([inert])').waitFor();
    await horoscope.locator('[name="solar-date"]').fill('1993-05-02');
    await horoscope.getByRole('button', {name:'Ver mi signo y lectura de hoy'}).click();
    await horoscope.getByText(/de iluminación al mediodía/).waitFor();
  } finally {
    host.close();
  }

  await page.goto(base + '/shop/agenda-digital');
  const [sample] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', {name:'Descargar muestra PDF'}).click(),
  ]);
  expect(/^muestra-agenda-\d{4}\.pdf$/.test(sample.suggestedFilename()), 'the planner sample did not download as PDF');
}

async function assertFreeReport(page, heading) {
  const report=page.locator('[data-report-mode="free"]');
  await report.getByRole('heading', {name:heading, exact:true}).waitFor();
  expect(await report.locator('article').count() > 1, 'the free report omitted the full reading');
  await report.getByRole('button',{name:'Descargar informe PDF'}).waitFor();
}

async function assertAstro(page) {
  await page.goto(base + '/experiencias', { waitUntil: 'domcontentloaded' });
  const planner = page.locator('[data-home-products] a[href="/shop/agenda-digital"]');
  await planner.waitFor();
  expect(await page.locator('[data-home-carousel]').count() === 0, 'the homepage still rotates content');
  await page.locator('[data-home-destinations] a[href="/astro"]').click();
  await page.getByRole('heading', { name: 'Cartas e informes personalizados' }).waitFor();

  await page.getByRole('link', { name: /Carta BaZi/ }).click();
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="first-date"]').fill('2024-02-04');
  await page.locator('[name="first-time"]').fill('03:28');
  await page.getByRole('button', { name: 'Calcular mi carta BaZi' }).click();
  await assertFreeReport(page,'Pilares de nacimiento');
  await page.getByLabel('Comparar con otra persona').check();
  await page.locator('[name="second-date"]').fill('1998-07-08');
  await page.getByRole('button', { name: 'Comparar cartas BaZi' }).click();
  await assertFreeReport(page,'Segunda carta y afinidad');

  await page.goto(base + '/astro/carta-natal');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="natal-date"]').fill('2000-01-01');
  await page.locator('[name="natal-time"]').fill('07:00');
  await page.getByRole('button', { name: 'Calcular carta natal' }).click();
  await page.getByText(/Ascendente Capricornio/).waitFor();
  await assertFreeReport(page,'Aspectos principales');

  await page.goto(base + '/astro/zi-wei');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="date"]').fill('1998-07-08');
  await page.locator('[name="time"]').fill('13:00');
  await page.getByLabel('Parámetro tradicional').selectOption('male');
  await page.getByRole('button', { name: 'Calcular carta Zi Wei' }).click();
  await assertFreeReport(page,'Doce palacios y estrellas mayores');

  await page.goto(base + '/astro/calendario-lunar');
  await page.locator('.astroForm:not([inert])').filter({ has:page.getByLabel('Fecha gregoriana', { exact:true }) }).waitFor();
  await page.getByLabel('Fecha gregoriana').fill('2024-02-10');
  await page.getByRole('button', { name: 'Consultar calendario lunar' }).click();
  await page.getByText(/Año 2024 · Mes 1 · Día 1 · Dragón/).waitFor();
  expect(await page.locator('.astroTable tbody tr').count() === 24, 'solar terms missing calendar rows');
  await page.getByText('Convertir una fecha lunar a gregoriana', { exact:true }).click();
  await page.getByLabel('Año lunar').fill('2027');
  await page.getByLabel('Mes lunar').fill('1');
  await page.getByLabel('Día lunar').fill('1');
  await page.getByRole('button', { name:'Calcular fecha gregoriana' }).click();
  await page.getByRole('heading', { name:'Fecha lunar · 2027-02-06' }).waitFor();

  await page.goto(base + '/astro/horoscopo-2027');
  await page.getByLabel('Elige tu signo').selectOption('0');
  await assertFreeReport(page,'Diciembre');
  expect(await page.locator('.interiorIntro h1').count() === 1, 'annual guide does not use the shared compact heading');

  await page.goto(base + '/astro/cielo');
  await page.getByLabel('Tipo de evento').selectOption('eclipses');
  await page.getByText('Eclipse solar total', { exact: true }).waitFor();

  await page.goto(base + '/astro/horoscopo-chino');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.getByLabel('Fecha de nacimiento').fill('2027-02-05');
  await page.getByRole('button', { name: 'Generar informe' }).click();
  await page.getByText(/Caballo · Fuego Yang/).waitFor();
  await page.getByLabel('Fecha de nacimiento').fill('2027-02-06');
  await page.getByRole('button', { name: 'Generar informe' }).click();
  await page.getByText(/Cabra · Fuego Yin/).waitFor();

  await page.goto(base + '/astro/iching');
  const hexagrams = page.getByLabel('Elegir hexagrama');
  expect(await hexagrams.locator('option').count() === 64, 'the entire I Ching index should be open');
  await page.getByRole('button',{name:'Lanzar las tres monedas'}).click();
  await assertFreeReport(page,'Tu tirada');
}

async function assertTraditionalTools(page) {
  await page.goto(base + '/astro');
  await page.getByRole('heading', {name:'Adivinación y atlas de la tradición china'}).waitFor();
  await page.getByRole('link', {name:/Liu Yao · I Ching/}).click();
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.getByLabel(/Hora de consulta/).fill('16:00');
  await page.getByLabel(/Fecha de consulta/).fill('2025-01-16');
  await page.getByLabel('Método de consulta').selectOption('manual');
  await page.getByRole('combobox', {name:'Línea 1',exact:true}).selectOption('9');
  await page.getByRole('button',{name:'Generar carta Liu Yao'}).click();
  await page.getByText('44. 姤',{exact:true}).waitFor();
  expect(await page.locator('.oracleTable tbody tr').count() === 6,'Liu Yao must show all lines');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button',{name:'Guardar consulta (JSON)'}).click();
  expect((await downloadPromise).suggestedFilename() === 'citafuego-liu-yao.json','Liu Yao record did not download');
  await page.getByLabel('Método de consulta').selectOption('yarrow');
  await page.getByRole('button',{name:'Generar carta Liu Yao'}).click();
  await page.getByText('Ver las 18 operaciones de milenrama',{exact:true}).click();
  expect(await page.locator('.astroAspects ol ul li').count() === 18,'Yarrow trace must show three operations for each line');

  await page.goto(base + '/astro/mei-hua');
  await page.getByRole('button',{name:'Recrear el caso clásico del ciruelo'}).click();
  for (const hex of ['49. 革','44. 姤','31. 咸']) await page.getByText(hex,{exact:true}).waitFor();
  await page.getByLabel('Método de consulta').selectOption('numbers');
  await page.getByLabel('Primer número').fill('8');
  await page.getByLabel('Segundo número').fill('16');
  await page.getByRole('button',{name:'Generar carta Mei Hua'}).click();
  await page.getByRole('article').filter({has:page.getByRole('heading',{name:'Principal',exact:true})}).getByText('2. 坤',{exact:true}).waitFor();

  await page.goto(base + '/astro/quiromancia-china');
  await page.locator('.astroForm:not([inert])').filter({has:page.locator('.oracleAtlasDrawing')}).waitFor();
  const palm = page.locator('.oracleAtlasDrawing');
  expect(await palm.getAttribute('data-mirrored') === 'true','right hand drawing should be mirrored');
  await page.locator('.oracleAtlasDiagram').getByRole('button',{name:'Pliegue humano',exact:true}).click();
  await page.getByRole('heading',{name:'Pliegue humano',exact:true}).waitFor();
  await page.getByLabel('Anota lo que observas en esta zona').selectOption('clear');
  await page.getByLabel(/Elige la mano/).selectOption('left');
  expect(await palm.getAttribute('data-mirrored') === 'false','left hand drawing did not update');
  expect(await page.getByLabel('Anota lo que observas en esta zona').inputValue() === '', 'left and right observations must be separate');
  await page.getByLabel(/Elige la mano/).selectOption('right');
  expect(await page.getByLabel('Anota lo que observas en esta zona').inputValue() === 'clear', 'right hand observation should still exist');

  const photo = await page.evaluate(() => {
    const canvas=document.createElement('canvas');
    canvas.width=320;
    canvas.height=450;
    const context=canvas.getContext('2d');
    context.fillStyle='#c4a083';
    context.fillRect(0,0,canvas.width,canvas.height);
    return canvas.toDataURL().split(',')[1];
  });
  for (const panel of await page.locator('.astroComparePane').all()) {
    await panel.getByLabel('Elegir foto',{exact:true}).setInputFiles({
      name:'test-palm.png',mimeType:'image/png',buffer:Buffer.from(photo,'base64'),
    });
    await panel.locator('img[src^="blob:"]').waitFor();
    await panel.getByRole('combobox').nth(0).selectOption('1');
    await panel.getByRole('combobox').nth(1).selectOption('2');
  }
  await page.getByRole('button',{name:'Generar informe completo gratis'}).click();
  await assertFreeReport(page,'Comparación por zona');

  await page.goto(base + '/astro/fisonomia-china');
  await page.getByLabel('Mapa del rostro').selectOption('palaces');
  expect(await page.locator('.oracleAtlasChoices button').count() === 12,'face atlas must include the twelve historical palaces');
  await page.locator('.oracleAtlasChoices').getByRole('button',{name:'Palacio Tianzhai',exact:true}).click();
  await page.getByText('Ambos ojos',{exact:true}).waitFor();
  await page.getByRole('link',{name:'Consultar ediciones y fuentes'}).click();
  await page.getByRole('link',{name:/Brhiza\/mingyu/}).waitFor();
  await page.locator('.globalSiteLanguage summary').click();
  await page.getByRole('button',{name:'简体中文'}).click();
  await page.getByRole('heading',{name:'传统卦术与相术 · 方法与古籍'}).waitFor();
  await page.goto(base + '/astro/fisonomia-china');
  await page.getByLabel('图谱索引').selectOption('palaces');
  await page.locator('.oracleAtlasChoices').getByRole('button',{name:'田宅宫',exact:true}).click();
  await page.getByText('两眼',{exact:true}).waitFor();
  await page.locator('.globalSiteLanguage summary').click();
  await page.getByRole('button',{name:'Español'}).click();
}

async function assertAstroProducts(page) {
  const reports = ['informe-astrologico-2027','carta-astral','informe-pareja-astrologico','informe-tarot-amor','informe-numerologia',
    'informe-horoscopo-chino','informe-bazi','informe-feng-shui','manual-iching','manual-autoexploracion','informe-zi-wei','informe-quiromancia','informe-fisonomia'];
  for (const slug of reports) {
    const path = '/shop/' + slug;
    await page.goto(base + path);
    const tool = page.getByRole('link', { name:'Abrir herramienta gratuita' });
    expect((await tool.getAttribute('href'))?.startsWith('/astro/'), `${slug} has no working free tool`);
    await page.getByText('Ver ejemplo parcial',{exact:true}).click();
    expect(await page.locator('details[open] article').count() === 1, `${slug} has no preview excerpt`);
    expect(!(await page.getByRole('button', { name:'Descargar ejemplo PDF' }).isVisible()), `${slug} exposes a sample download`);
    await page.goto(base + path + '/descarga');
    await page.getByRole('heading', { name:'Personaliza y descarga gratis' }).waitFor();
  }
}

async function assertFreeAccess(page) {
  await page.goto(base+'/shop/cartas-de-amor');
  await page.getByRole('button',{name:'Guardar en favoritos'}).click();
  await page.getByRole('button',{name:'Quitar de favoritos'}).waitFor();
  await page.goto(base+'/shop/favorites');
  await page.getByRole('link',{name:'Carta de amor premium'}).waitFor();
  await page.goto(base+'/shop/checkout?producto=30-dias-vida-verde');
  await page.getByRole('link',{name:'Personalizar y descargar gratis'}).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button',{name:/Descargar manual PDF/}).click(),
  ]);
  expect(download.suggestedFilename() === '30-dias-vida-verde.pdf', 'the free product download is missing');
  const checkout = await page.request.post(base+'/api/shop/checkout/paypal');
  expect(checkout.status() === 409 && (await checkout.json()).error === 'free_access_active', 'a new paid checkout can still start');

  await page.goto(base+'/astro/tarot-del-amor');
  await page.getByRole('button',{name:'Sacar 3 cartas del amor'}).click();
  await page.locator('[data-report-mode=free]').waitFor();
  const [pdf] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button',{name:'Descargar informe PDF'}).click(),
  ]);
  expect(pdf.suggestedFilename().endsWith('.pdf'), 'the complete free PDF did not download');

  await page.goto(base+'/ai');
  expect(await page.locator('[data-site-ad]').count() === 1, 'the shared ad slot is missing');
  expect(await page.locator('#guest a[target="_blank"]').count() >= 2, 'guest image and video destinations are missing');
  await page.goto(base+'/github-projects');
  for (const period of ['overall','weekly','monthly']) {
    expect(await page.locator(`[data-github-ranking="${period}"] ol li`).count() === 10, `the ${period} ranking is incomplete`);
  }

  await page.goto(base+'/shop/orders');
  await page.getByRole('heading',{name:'Mis pedidos'}).waitFor();
}

async function assertGiftTiles(page, expectedColumns) {
  const grid = page.getByRole('region', { name: 'Herramientas de regalos gratis' });
  expect(await grid.getByRole('link').count() === giftTiles.length, 'The gift shortcut grid must contain only digital gift links');
  for (const name of giftTiles) {
    expect(await grid.getByRole('link', { name, exact: true }).locator('svg[aria-hidden="true"]').count() === 1,
      `Gift shortcut ${name} is missing its accessible icon treatment`);
  }
  const columns = await grid.locator('.interfaceTiles').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(columns === expectedColumns, `The gift shortcut grid has ${columns} columns instead of ${expectedColumns}`);
}

async function assertServiceRail(page) {
  const rail = page.locator('[data-service-rail]');
  const support = await rail.evaluate(element => ({
    position: getComputedStyle(element).position,
    belowContent: element.getBoundingClientRect().top >= document.querySelector('main').getBoundingClientRect().bottom - 1,
  }));
  expect(support.position === 'static' && support.belowContent, 'support overlaps the main content');
  await rail.getByRole('link', { name: 'Dejar un mensaje' }).click();
  await page.waitForURL('**/contacto#comentarios');
  await page.getByLabel('Tu correo electrónico').fill('browser-check@example.test');
  await page.getByLabel('Asunto').fill('   ');
  await page.getByLabel('Mensaje', { exact: true }).fill('This route check never writes to the mailbox.');
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
  await page.getByRole('alert').filter({ hasText: 'Revisa el correo' }).waitFor();
  expect(await page.getByLabel('Tu correo electrónico').inputValue() === 'browser-check@example.test', 'feedback form lost data after validation error');
}

async function assertGlobalNavigation(page,route){
  expect(await page.locator('[data-global-site-nav]').count()===1,`${route} does not render exactly one global site navigation`);
  expect(await page.locator('[data-global-site-nav] [data-home-link]').getAttribute('href')==='/',`${route} has no working home link in the global navigation`);
  expect(await page.locator('[data-global-site-nav] a[href="/"]').count()>=1,`${route} has no Inicio/home target`);
  const overlaps = await page.locator('[data-global-site-nav]').evaluate(header => {
    const brand = header.querySelector('.globalSiteBrand').getBoundingClientRect();
    const account = header.querySelector('.globalSiteActions').getBoundingClientRect();
    return [...header.querySelectorAll('.globalSitePrimary a, .globalMobileTools a')].some(link => {
      const box = link.getBoundingClientRect();
      return box.width && (box.left < brand.right - 1 || box.right > account.left + 1);
    });
  });
  expect(!overlaps, `${route} navigation links overlap the brand or the account controls`);
  const dead=await page.locator('button:visible:not([disabled])').evaluateAll(nodes=>nodes.filter(node=>{
    const rect=node.getBoundingClientRect();
    const style=getComputedStyle(node);
    return rect.width<1||rect.height<1||style.pointerEvents==='none'||style.visibility==='hidden';
  }).length);
  expect(dead===0,`${route} contains ${dead} visible non-disabled button(s) that cannot be interacted with`);
  expect(await page.locator('a[href="#"],a[href=""]').count()===0,`${route} contains placeholder links`);
}

async function declineAnalytics(page) {
  const dialog=page.getByRole('dialog',{name:'Preferencias de medición'});
  await dialog.getByRole('button',{name:'Rechazar',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  expect(await page.evaluate(()=>localStorage.getItem('cf_analytics_consent'))==='denied','analytics consent was not saved');
}

const browser=await chromium.launch({headless:true});
try{
  const desktop=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await desktop.newPage();
  /* Stub the community board before the first navigation: an earlier hover
     would otherwise cache the real unavailable response for this page. */
  await page.route('**/api/home/ideas',async route=>{
    if(route.request().method()==='POST'){
      submittedIdea=route.request().postDataJSON().message==='Un conversor gratuito para calendarios.';
      return route.fulfill({json:{status:'sent'}});
    }
    return route.fulfill({json:{messages:[{id:'preview',body:'Una idea pública de ejemplo.'}]}});
  });
  let response=await page.goto(`${base}/`,{waitUntil:'networkidle'});
  await declineAnalytics(page);
  expect(response?.status()===200,`home returned ${response?.status()}`);
  expect((await page.title()).includes('CitaFuego'),'home title missing CitaFuego');
  expect(await page.locator('link[rel="canonical"]').count()===1,'home canonical missing');
  expect(await page.locator('meta[property="og:title"]').count()===1,'home Open Graph title missing');
  expect(await page.locator('meta[name="twitter:card"]').count()===1,'home Twitter card missing');
  expect(await page.locator('[data-preview-profile]').count()===0,'fictional directory cards are visible');
  expect(await page.locator('[data-home-directory] a[href="/explorar"]').count()===1,'public directory link missing');
  await assertGlobalNavigation(page,'/');
  const compactHome=page.locator('[data-compact-home]');
  await compactHome.getByRole('heading',{level:1,name:'Herramientas gratis, astrología y regalos digitales.'}).waitFor();
  expect(await compactHome.getByRole('button',{name:/Buscar una herramienta/i}).count()>=2,'home command palette trigger is not exposed in the first viewport');
  expect(await compactHome.locator('#herramientas-estudio nav[aria-label="Explorar CitaFuego"] a').count()===5,'home must expose exactly five concrete tool shortcuts');
  expect(await compactHome.locator('#herramientas-estudio nav[aria-label="Explorar CitaFuego"] a[href="/tools/pdf"]').isVisible(),'home PDF shortcut missing');
  expect(await compactHome.locator('#herramientas-estudio a[href="/fitness"]').count()===0,'fitness must not re-enter the homepage shortcuts');
  expect(await compactHome.locator('[data-flame-studio], [data-flame-customizer]').count()===0,'the full studio is still mounted on the homepage');
  expect(await page.locator('.globalSiteBrandMascot').evaluate(mark=>getComputedStyle(mark).backgroundImage.includes('/images/fuego/mascot.webp')),'the fire dragon logo is missing');
  expect(await page.locator('link[rel="icon"][href="/fuego-icon-32.png"]').count()===1,'the browser tab has the wrong icon');
  await compactHome.locator('img[src="/images/fuego/cosmic-cliffs.webp"]').waitFor();
  await assertHomeInteractions(page);
  await compactHome.getByRole('link',{name:'Ver recorrido 3D'}).click();
  await page.waitForURL('**/#recorrido');
  const tour=compactHome.locator('[data-home-studio-tour]');
  await tour.locator('[data-tour-stage] [data-studio-scene="tools"]').waitFor();
  await tour.locator('#estudio-creacion').evaluate(step=>{
    const rect=step.getBoundingClientRect();
    const stage=document.querySelector('[data-tour-stage]').parentElement;
    const readingLine=parseFloat(getComputedStyle(stage).top)+stage.offsetHeight/2;
    window.scrollTo(0, window.scrollY+rect.top+rect.height/2-readingLine);
  });
  await tour.locator('[data-tour-stage] [data-studio-scene="design"]').waitFor();
  await tour.getByRole('button',{name:'Estudio completo',exact:true}).click();
  await tour.locator('[data-tour-stage] [data-studio-scene="rooms"]').waitFor();
  await tour.getByRole('link',{name:'Entrar al estudio',exact:true}).click();
  await page.waitForURL('**/estudio');
  const flameStudio=page.locator('[data-flame-studio]');
  await flameStudio.getByRole('heading',{level:1,name:'Estudio de CitaFuego'}).waitFor();
  await flameStudio.getByLabel('Texto de entrada').fill('Hola');
  await flameStudio.getByRole('button',{name:'Convertir',exact:true}).click();
  await flameStudio.locator('[data-base64-result]').getByText('SG9sYQ==').waitFor();
  const custom=flameStudio.locator('[data-flame-customizer]');
  await custom.getByRole('button',{name:'Cereza',exact:true}).click();
  await custom.getByRole('button',{name:'Guiño',exact:true}).click();
  await custom.getByRole('button',{name:'Gel translúcido',exact:true}).click();
  await flameStudio.locator('[data-flame-customizer][data-color="#f13743"][data-eyes="wink"][data-finish="jelly"]').waitFor();
  expect(await flameStudio.locator('#equipo [data-fuego]').count()===6,'the six fire dragon portraits are missing');
  const portrait=custom.locator('[data-fuego="cereza"] img[src="/images/fuego/cereza.webp"]');
  await portrait.waitFor({state:'visible'});
  expect(await portrait.evaluate(img=>img.getBoundingClientRect().width>40),'the matching fire dragon portrait is collapsed');
  await page.goto(base+'/gifts',{waitUntil:'domcontentloaded'});
  await assertGiftTiles(page, 4);
  await page.goto(base+'/marca',{waitUntil:'domcontentloaded'});
  const liquidHero=page.locator('[data-liquid-hero]');
  await liquidHero.getByRole('heading',{level:1,name:/TU VIDA,\s*TUS REGLAS/}).waitFor();
  expect(await liquidHero.getByRole('link',{name:'EXPLORA AHORA'}).getAttribute('href')==='/explorar','liquid homepage missed the public directory');
  const liquidStage=liquidHero.locator('[data-liquid-stage]');
  await liquidStage.getByRole('slider').fill('100');
  await liquidHero.locator('[data-liquid-stage][data-phase="4"]').waitFor();
  for (const path of ['/gifts/amigo-secreto','/shop/calendario-personalizado','/gifts/canvas','/astro/carta-natal']) {
    expect(await page.locator(`#herramientas-destacadas a[href="${path}"]`).count()===1,`missing liquid showcase destination ${path}`);
  }
  await page.goto(base+'/experiencias',{waitUntil:'domcontentloaded'});
  const featuredAstro = page.locator('#astro-destacados');
  for (const path of ['/astro/carta-natal','/astro/horoscopo-2027','/astro/liu-yao','/astro/mei-hua','/astro/quiromancia-china','/astro/fisonomia-china']) {
    expect(await featuredAstro.locator(`a[href="${path}"]`).count() === 1, `missing featured link ${path}`);
  }
  for (const scene of ['wheel','zodiac','crystal','book','converter','studio']) {
    expect(await page.locator(`[data-scene="${scene}"]`).count() === 1, `missing home scene ${scene}`);
  }
  const zodiacStage=featuredAstro.locator('[data-scene="zodiac"]');
  const dial=zodiacStage.getByRole('group',{name:/Rueda zodiacal · Flechas/});
  const stagePose=zodiacStage.locator('[data-dragging]');
  const initialPose=await stagePose.getAttribute('style');
  await dial.focus();
  await dial.press('ArrowRight');
  expect(await stagePose.getAttribute('style') !== initialPose, 'keyboard rotation did not move the zodiac scene');
  await dial.getByRole('button',{name:'Seleccionar Leo',exact:true}).click();
  await dial.locator('button[aria-label="Seleccionar Leo"][aria-pressed="true"]').waitFor();
  expect(await featuredAstro.getByRole('link',{name:/Ver signo/}).getAttribute('href') === '/astro/signos/leo', 'sign selection did not resolve to its own page');
  const planner=page.locator('[data-scene="book"]');
  await planner.getByRole('button',{name:'Pasar la página en escena'}).click();
  await planner.locator('[data-page="2"]').waitFor();
  expect(await planner.getByRole('link',{name:/Abrir producto/}).getAttribute('href') === '/shop/calendario-personalizado', 'the scene did not turn the planner page');
  const converter=page.locator('[data-scene="converter"]');
  await converter.getByRole('button',{name:'Seleccionar PDF',exact:true}).click();
  await converter.locator('button[aria-label="Seleccionar PDF"][aria-pressed="true"]').waitFor();
  expect(await page.getByRole('link',{name:/Usar herramienta/}).getAttribute('href') === '/tools/pdf', 'converter selection lost its actual tool');
  const studio=page.locator('[data-scene="studio"]');
  await studio.getByRole('button',{name:'Seleccionar Álbum',exact:true}).click();
  await studio.locator('button[aria-label="Seleccionar Álbum"][aria-pressed="true"]').waitFor();
  expect(await studio.getByRole('link',{name:/Abrir editor/}).getAttribute('href') === '/gifts/album', 'the gallery scene did not open the selected editor');
  const adminMetrics = await page.request.get(base+'/api/admin/observatory');
  expect(adminMetrics.status() === 401, 'unauthenticated admin metrics were exposed');
  expect(await page.locator('main a[href="/shop#astro"]').count() === 1, 'missing digital report catalog link');
  expect(await page.locator('.globalSitePrimary a[href="/tools"]').isVisible(), 'free tools missing from desktop navigation');
  const closedGames = ['/games','/games/tres-en-raya','/games/memoria','/games/piedra-papel-tijera','/tools/juegos-para-fiestas','/tools/verdad-o-reto','/tools/test-de-amistad','/gifts/sorteador-de-nombres','/gifts/ruleta-de-nombres','/zh/games/memoria'];
  for (const path of closedGames) {
    const retired = await page.request.get(base + path, {maxRedirects:0});
    expect(retired.status() === 307 && new URL(retired.headers().location,base).pathname === '/astro', `game route remains open: ${path}`);
  }

  await assertFitness(page);
  await assertFitnessPoints(page);
  await assertTikTokTool(page);
  await assertLocalTools(page);
  await assertPublicQualityFixes(page);

  for(const route of publicRoutes.filter(route=>route!=='/')){
    response=await page.goto(`${base}${route}`,{waitUntil:'domcontentloaded'});
    expect(response&&response.status()<400,`${route} returned ${response?.status()}`);
    await assertGlobalNavigation(page,route);
    if(route==='/explorar'){
      const ageGate=page.locator('[data-age-declaration]');
      expect(await ageGate.isVisible(),'anonymous directory did not show the age declaration');
      expect((await page.request.get(`${base}/api/profiles/public`)).status()===403,'directory API returned data without an age declaration');
      await ageGate.getByRole('button',{name:'Salir del directorio'}).click();
      await page.waitForURL(url=>url.pathname==='/safety');
      expect((await page.request.get(`${base}/api/profiles/public`)).status()===403,'declining age confirmation granted directory access');
      await page.goto(`${base}/explorar?orden=newest`,{waitUntil:'networkidle'});
      await ageGate.getByRole('button',{name:'Tengo 18 años o más'}).click();
      await page.waitForURL(url=>url.pathname==='/explorar'&&url.searchParams.get('orden')==='newest');
      await ageGate.waitFor({state:'detached'});
      expect((await page.request.get(`${base}/api/profiles/public`)).status()!==403,'acknowledged directory request was blocked by the age declaration');
      const filters=page.locator('[data-directory-filters]');
      const department=filters.getByRole('combobox',{name:'Departamento',exact:true});
      const province=filters.getByRole('combobox',{name:'Provincia',exact:true});
      const district=filters.getByRole('combobox',{name:'Distrito INEI',exact:true});
      expect(await department.locator('option').count()===26,'national departments are missing');
      await department.selectOption('15');
      await province.selectOption('1501');
      await district.selectOption('150122');
      await filters.getByRole('button',{name:'Filtrar'}).click();
      await page.waitForURL(url=>url.searchParams.get('ubigeo')==='150122');
      expect(await district.inputValue()==='150122','district filter was lost after navigation');
      await department.selectOption('08');
      expect(await province.inputValue()===''&&await district.isDisabled(),'changing department did not reset the other levels');
      await province.selectOption('0801');
      await district.selectOption('080101');
    }
  }

  await page.goto(`${base}/community-guidelines`,{waitUntil:'domcontentloaded'});
  expect(await page.getByText(/Prostitución|escorts|pago por encuentros|servicios sexuales/i).count()===0,'removed community-guideline prohibition is still visible');
  const menu=page.locator('.globalSiteMenu');
  await menu.locator('summary').click();
  expect(await menu.locator('.globalSiteMenuPanel').isVisible(),'global navigation menu is not interactive');

  await page.goto(`${base}/login`,{waitUntil:'domcontentloaded'});
  expect(new URL(page.url()).pathname==='/iniciar-sesion','/login did not resolve to /iniciar-sesion');
  expect(await page.getByRole('heading',{name:/bienvenido de nuevo/i}).count()>=1,'login heading missing');
  await assertGlobalNavigation(page,'/login redirect');

  await page.goto(`${base}/register`,{waitUntil:'domcontentloaded'});
  expect(new URL(page.url()).pathname==='/registro','/register did not resolve to /registro');
  expect(await page.getByRole('heading',{name:/crea tu cuenta/i}).count()>=1,'registration heading missing');
  await assertGlobalNavigation(page,'/register redirect');

  const protectedResponse=await desktop.request.get(`${base}/perfil`,{maxRedirects:0});
  expect([302,303,307,308].includes(protectedResponse.status()),`/perfil returned ${protectedResponse.status()} instead of auth redirect`);
  expect((protectedResponse.headers()['x-robots-tag']||'').toLowerCase().includes('noindex'),'/perfil missing noindex header');
  for (const route of ['/admin/email/buzon', '/admin/payments/shop', '/admin/payments/alipay', '/admin/analytics', '/admin/merchant/products', '/admin/merchant/ads']) {
    const guestResponse = await desktop.request.get(base + route, { maxRedirects: 0 });
    expect([302, 303, 307, 308].includes(guestResponse.status()), `${route} must send guests to login`);
  }

  const sitemapResponse=await desktop.request.get(`${base}/sitemap.xml`);
  expect(sitemapResponse.status()===200,'sitemap unavailable');
  const sitemap=await sitemapResponse.text();
  for (const path of closedGames) expect(!sitemap.includes(path + '</loc>'), `game route remains in the sitemap: ${path}`);
  const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
  expect(urls.length>=50,`sitemap contains only ${urls.length} URLs`);
  for(const token of ['/admin','/api','/chat','/perfil','/matches','/premium','/onboarding']){
    expect(!urls.some(url=>{const pathname=new URL(url).pathname;return pathname==='/perfiles-destacados'?false:pathname.startsWith(token);}),`private ${token} URL leaked into sitemap`);
  }
  await page.goto(base + '/en/gifts?source=language#selection');
  const language = page.locator('.globalSiteLanguage');
  await language.locator('summary').focus();
  await page.keyboard.press('Enter');
  await language.getByRole('button', { name: 'Português' }).click();
  await page.waitForURL('**/pt/gifts?source=language#selection');
  await page.locator('html[lang="pt"]').waitFor({ state: 'attached' });
  await language.locator('summary').click();
  await language.getByRole('button', { name: '简体中文' }).click();
  await page.waitForURL('**/zh/gifts?source=language#selection');
  expect(await page.getByRole('heading', { name: '和朋友一起制作数字礼物' }).isVisible(), 'Chinese gifts page did not render');
  await page.goto(base + '/');
  await language.locator('summary[aria-label="语言 · 简体中文"]').waitFor();
  expect(await page.locator('#herramientas-estudio nav[aria-label="Explorar CitaFuego"] a[href="/gifts/canvas"]').isVisible(), 'Chinese preference did not persist');
  await language.locator('summary').click();
  await page.keyboard.press('Escape');
  expect(!(await language.getByRole('button', { name: 'Español' }).isVisible()), 'Escape did not close the language menu');
  await language.locator('summary').click();
  await language.getByRole('button', { name: 'Español' }).click();
  await page.locator('#herramientas-estudio nav[aria-label="Explorar CitaFuego"] a[href="/gifts/canvas"]').waitFor();
  await assertServiceRail(page);
  await assertAstro(page);
  await assertTraditionalTools(page);
  await assertAstroProducts(page);
  await assertFreeAccess(page);
  await page.goto(base+'/gifts/navidad',{waitUntil:'domcontentloaded'});
  const holiday=page.locator('[data-holiday]');
  await holiday.getByRole('heading',{level:1,name:/Que la luz te encuentre/}).waitFor();
  const stage=holiday.locator('[data-holiday-stage]');
  await stage.getByRole('button',{name:'La cinta',exact:true}).click();
  await holiday.locator('[data-holiday-stage="3"]').waitFor();
  await stage.getByRole('slider').fill('17.8');
  await holiday.locator('[data-holiday-stage="4"]').waitFor();
  expect(await stage.locator('li[data-current=true]').innerText()==='heart.sendWish()','holiday HUD lost its timeline state');
  expect(await holiday.getByRole('link',{name:/Agenda digital/}).getAttribute('href')==='/shop/agenda-digital/descarga','holiday agenda offer lost its download');
  await desktop.close();

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const mobilePage=await mobile.newPage();
  await mobilePage.goto(`${base}/`,{waitUntil:'networkidle'});
  await declineAnalytics(mobilePage);
  await assertGlobalNavigation(mobilePage,'mobile /');
  expect(await mobilePage.locator('.globalSiteBrandMascot').isVisible(),'the mascot is hidden on mobile');
  const mobileMascots = mobilePage.locator('[data-mascot] button[aria-expanded]');
  const rowPositions = await mobileMascots.evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
  expect(rowPositions[3] - rowPositions[0] >= 90, 'mobile mascots must occupy two rows');
  for (let index = 0; index < 6; index++) {
    const trigger = mobileMascots.nth(index);
    const panel = mobilePage.locator('#' + await trigger.getAttribute('aria-controls'));
    await trigger.tap();
    await panel.getByRole('link').waitFor();
    await panel.getByRole('button', {name:'Cerrar vista previa'}).tap();
    await panel.waitFor({state:'hidden'});
  }

  await mobilePage.goto(base+'/gifts',{waitUntil:'domcontentloaded'});
  await assertGiftTiles(mobilePage, 2);
  await mobilePage.goto(base+'/',{waitUntil:'domcontentloaded'});
  expect(await mobilePage.locator('.globalMobileTools a[href="/tools"]').isVisible(), 'free tools missing from mobile navigation');
  const mobileLanguage = mobilePage.locator('.globalSiteLanguage');
  await mobileLanguage.locator('summary').tap();
  await mobileLanguage.getByRole('button', { name: 'English' }).tap();
  await mobilePage.locator('#herramientas-estudio nav[aria-label="Explorar CitaFuego"] a[href="/gifts/canvas"]').waitFor();
  await mobilePage.goto(base+'/experiencias',{waitUntil:'domcontentloaded'});
  await mobilePage.getByRole('heading', { name: 'Digital products and astrology', exact: true }).waitFor();
  await mobilePage.locator('#astro-destacados a[href="/astro/horoscopo-2027"]').waitFor();
  await mobilePage.goto(base+'/',{waitUntil:'domcontentloaded'});
  const dimensions=await mobilePage.evaluate(()=>({width:window.innerWidth,scroll:document.documentElement.scrollWidth}));
  expect(dimensions.scroll<=dimensions.width+2,`mobile home horizontally overflows: ${JSON.stringify(dimensions)}`);
  const mobileRail = mobilePage.locator('[data-service-rail]');
  await mobileRail.getByRole('link', { name: 'Leave feedback' }).tap();
  await mobilePage.waitForURL('**/contacto#comentarios');
  await mobilePage.getByLabel('Your email address').waitFor();
  await mobilePage.goto(`${base}/lima`,{waitUntil:'domcontentloaded'});
  expect(await mobilePage.getByRole('heading',{name:'Perfiles personales en Lima'}).count()===1,'mobile Lima hub missing');
  await assertGlobalNavigation(mobilePage,'mobile /lima');
  await mobile.close();

  console.log(`Playwright browser acceptance passed for universal navigation, controls, desktop/mobile directory, SEO, auth and privacy across ${publicRoutes.length} public UI routes.`);
}finally{
  await browser.close();
}
