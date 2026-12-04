import { chromium } from 'playwright';

const base=(process.env.E2E_BASE_URL||'http://127.0.0.1:3000').replace(/\/$/,'');
function expect(value,message){if(!value)throw new Error(message);}

const publicRoutes=['/','/iniciar-sesion','/registro','/community-guidelines','/help','/como-funciona','/explorar','/lima','/lima/miraflores','/guias','/guias/seguridad-en-citas-online','/safety','/seguridad-privacidad','/privacidad','/terminos','/verificacion','/blog-info','/stories-info','/premium-info','/para-ti-info','/random-connect','/match-intelligence'];
const giftTiles = ['Amigo Secreto', 'Sorteador', 'Calendario', 'Ruleta', 'Tarjetas', 'Cumpleaños'];

async function assertReportDownload(page, name) {
  const nextDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar informe PDF' }).click();
  const download = await nextDownload;
  expect(download.suggestedFilename() === `citafuego-${name}.pdf`, `incorrect ${name} report download`);
  expect(await download.failure() === null, `${name} report PDF did not finish downloading`);
}

async function assertAstro(page) {
  const carousel = page.locator('[data-home-carousel]');
  await page.clock.install();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await carousel.getByRole('heading', { name: 'Calendario de Adviento con Amigos' }).waitFor();
  await page.clock.fastForward(9_100);
  await carousel.getByRole('heading', { name: 'Astrología y cultura oriental' }).waitFor();
  await carousel.getByRole('button', { name: 'Tienda', exact: true }).click();
  await carousel.getByRole('link', { name: 'Ver tienda' }).waitFor();
  await page.clock.fastForward(9_100);
  expect(await carousel.getByRole('link', { name: 'Ver tienda' }).isVisible(), 'selected slide did not remain paused');
  await carousel.getByRole('button', { name: 'Astrología', exact: true }).click();
  await carousel.getByRole('link', { name: 'Explorar informes' }).click();
  await page.getByRole('heading', { name: 'Cartas e informes personalizados' }).waitFor();

  await page.getByRole('link', { name: /Carta BaZi/ }).click();
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="first-date"]').fill('2024-02-04');
  await page.locator('[name="first-time"]').fill('03:28');
  await page.getByRole('button', { name: 'Calcular mi carta BaZi' }).click();
  await page.getByRole('heading', { name: 'Tu carta BaZi' }).waitFor();
  expect(await page.getByText('甲辰', { exact: true }).isVisible(), 'BaZi after Lichun missing the expected pillar');
  await assertReportDownload(page, 'bazi');
  await page.getByLabel('Comparar con otra persona').check();
  await page.locator('[name="second-date"]').fill('1998-07-08');
  await page.getByRole('button', { name: 'Comparar cartas BaZi' }).click();
  await page.getByRole('heading', { name: 'Afinidad simbólica' }).waitFor();

  await page.goto(base + '/astro/carta-natal');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="natal-date"]').fill('2000-01-01');
  await page.locator('[name="natal-time"]').fill('07:00');
  await page.getByRole('button', { name: 'Calcular carta natal' }).click();
  await page.getByRole('img', { name: /Rueda zodiacal/ }).waitFor();
  expect(await page.getByText('Ascendente Capricornio', { exact: true }).isVisible(), 'expected Lima ascendant is missing');
  await assertReportDownload(page, 'carta-natal');

  await page.goto(base + '/astro/zi-wei');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.locator('[name="date"]').fill('1998-07-08');
  await page.locator('[name="time"]').fill('13:00');
  await page.getByLabel('Parámetro tradicional').selectOption('male');
  await page.getByRole('button', { name: 'Calcular carta Zi Wei' }).click();
  await page.getByRole('heading', { name: 'Tus doce palacios' }).waitFor();
  expect(await page.locator('.astroPalaces article').count() === 12, 'Zi Wei did not render 12 palaces');
  await assertReportDownload(page, 'zi-wei');

  await page.goto(base + '/astro/calendario-lunar');
  await page.locator('.astroForm:not([inert])').waitFor();
  await page.getByLabel('Fecha gregoriana').fill('2024-02-10');
  await page.getByRole('button', { name: 'Consultar calendario lunar' }).click();
  await page.getByText(/Año 2024 · Mes 1 · Día 1 · Dragón/).waitFor();
  expect(await page.locator('.astroTable tbody tr').count() === 24, 'solar terms missing calendar rows');
}

async function assertGiftTiles(page) {
  const grid = page.getByRole('region', { name: 'Herramientas de regalos gratis' });
  expect(await grid.getByRole('link').count() === 6, 'The gift shortcut grid must contain six links');
  for (const name of giftTiles) {
    expect(await grid.getByRole('link', { name, exact: true }).locator('svg[aria-hidden="true"]').count() === 1,
      `Gift shortcut ${name} is missing its accessible icon treatment`);
  }
  const columns = await grid.locator('.interfaceTiles').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(columns === 3, `The gift shortcut grid has ${columns} columns`);
}

async function assertGlobalNavigation(page,route){
  expect(await page.locator('[data-global-site-nav]').count()===1,`${route} does not render exactly one global site navigation`);
  expect(await page.locator('[data-global-site-nav] [data-home-link]').getAttribute('href')==='/',`${route} has no working home link in the global navigation`);
  expect(await page.locator('[data-global-site-nav] a[href="/"]').count()>=1,`${route} has no Inicio/home target`);
  const dead=await page.locator('button:visible:not([disabled])').evaluateAll(nodes=>nodes.filter(node=>{
    const rect=node.getBoundingClientRect();
    const style=getComputedStyle(node);
    return rect.width<1||rect.height<1||style.pointerEvents==='none'||style.visibility==='hidden';
  }).length);
  expect(dead===0,`${route} contains ${dead} visible non-disabled button(s) that cannot be interacted with`);
  expect(await page.locator('a[href="#"],a[href=""]').count()===0,`${route} contains placeholder links`);
}

const browser=await chromium.launch({headless:true});
try{
  const desktop=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await desktop.newPage();
  let response=await page.goto(`${base}/`,{waitUntil:'networkidle'});
  expect(response?.status()===200,`home returned ${response?.status()}`);
  expect((await page.title()).includes('CitaFuego'),'home title missing CitaFuego');
  expect(await page.locator('link[rel="canonical"]').count()===1,'home canonical missing');
  expect(await page.locator('meta[property="og:title"]').count()===1,'home Open Graph title missing');
  expect(await page.locator('meta[name="twitter:card"]').count()===1,'home Twitter card missing');
  expect(await page.locator('[data-preview-profile]').count()===4,'compact directory preview cards missing');
  await assertGlobalNavigation(page,'/');
  await assertGiftTiles(page);

  await page.getByRole('button',{name:'Mujeres',exact:true}).click();
  expect(await page.locator('[data-preview-profile]:visible').count()===2,'gender directory filter failed');
  await page.getByRole('button',{name:'Todos',exact:true}).click();
  await page.locator('[data-preview-query]').fill('Barranco');
  expect(await page.locator('[data-preview-profile]:visible').count()===1,'keyword directory filter failed');
  await page.locator('[data-preview-query]').fill('');
  const gridClass=await page.locator('[data-preview-grid]').getAttribute('class');
  await page.getByRole('button',{name:'Vista en lista'}).click();
  expect((await page.locator('[data-preview-grid]').getAttribute('class'))!==gridClass,'list view toggle failed');

  for(const route of publicRoutes.filter(route=>route!=='/')){
    response=await page.goto(`${base}${route}`,{waitUntil:'domcontentloaded'});
    expect(response&&response.status()<400,`${route} returned ${response?.status()}`);
    await assertGlobalNavigation(page,route);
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
  for (const route of ['/admin/email/buzon', '/admin/payments/shop', '/admin/payments/alipay']) {
    const guestResponse = await desktop.request.get(base + route, { maxRedirects: 0 });
    expect([302, 303, 307, 308].includes(guestResponse.status()), `${route} must send guests to login`);
  }

  const sitemapResponse=await desktop.request.get(`${base}/sitemap.xml`);
  expect(sitemapResponse.status()===200,'sitemap unavailable');
  const sitemap=await sitemapResponse.text();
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
  expect(await page.getByRole('link', { name: '惊喜日历', exact: true }).isVisible(), 'Chinese preference did not persist');
  await language.locator('summary').click();
  await page.keyboard.press('Escape');
  expect(!(await language.getByRole('button', { name: 'Español' }).isVisible()), 'Escape did not close the language menu');
  await language.locator('summary').click();
  await language.getByRole('button', { name: 'Español' }).click();
  await page.getByRole('link', { name: 'Calendario', exact: true }).waitFor();
  await assertAstro(page);
  await desktop.close();

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const mobilePage=await mobile.newPage();
  await mobilePage.goto(`${base}/`,{waitUntil:'networkidle'});
  await assertGlobalNavigation(mobilePage,'mobile /');
  await assertGiftTiles(mobilePage);
  const mobileLanguage = mobilePage.locator('.globalSiteLanguage');
  await mobileLanguage.locator('summary').tap();
  await mobileLanguage.getByRole('button', { name: 'English' }).tap();
  await mobilePage.getByRole('link', { name: 'Calendar', exact: true }).waitFor();
  await mobilePage.locator('[data-home-carousel]').getByRole('button', { name: 'Astrology', exact: true }).tap();
  await mobilePage.getByRole('heading', { name: 'Astrology and East Asian traditions' }).waitFor();
  const dimensions=await mobilePage.evaluate(()=>({width:window.innerWidth,scroll:document.documentElement.scrollWidth}));
  expect(dimensions.scroll<=dimensions.width+2,`mobile home horizontally overflows: ${JSON.stringify(dimensions)}`);
  await mobilePage.goto(`${base}/lima`,{waitUntil:'domcontentloaded'});
  expect(await mobilePage.getByRole('heading',{name:'Perfiles personales en Lima'}).count()===1,'mobile Lima hub missing');
  await assertGlobalNavigation(mobilePage,'mobile /lima');
  await mobile.close();

  console.log(`Playwright browser acceptance passed for universal navigation, controls, desktop/mobile directory, SEO, auth and privacy across ${publicRoutes.length} public UI routes.`);
}finally{
  await browser.close();
}
