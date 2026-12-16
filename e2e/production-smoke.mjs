const base=process.env.E2E_BASE_URL||'https://citafuego.com';
const productionOrigin='https://citafuego.com';
const userAgent={'user-agent':'CitaFuego-Production-Smoke/6.0'};
const homepage=await fetch(new URL('/',base),{headers:userAgent});
const homeHtml=await homepage.text();
const profilesOpen=homeHtml.includes('data-profiles-enabled="true"');
if (!profilesOpen && !homeHtml.includes('data-profiles-enabled="false"')) throw new Error('No profile release marker in the homepage');

const readinessResponse=await fetch(new URL('/api/auth/readiness',base),{headers:userAgent});
if(readinessResponse.status!==200)throw new Error(`/api/auth/readiness returned ${readinessResponse.status}; expected 200`);
const authReadiness=await readinessResponse.json();
if(authReadiness?.checked!==true)throw new Error('/api/auth/readiness did not confirm provider readiness');

const moderationReadinessResponse=await fetch(new URL('/api/media/moderation/readiness',base),{headers:userAgent});
if(moderationReadinessResponse.status!==200)throw new Error(`/api/media/moderation/readiness returned ${moderationReadinessResponse.status}; expected 200`);
const moderationReadiness=await moderationReadinessResponse.json();
if(moderationReadiness?.checked!==true||moderationReadiness?.profilePhotoAutoReview!==true)throw new Error(`/api/media/moderation/readiness is not ready: ${JSON.stringify(moderationReadiness)}`);

const aggregateReadiness=await fetch(new URL('/api/ready',base),{headers:userAgent});
if(aggregateReadiness.status!==200)throw new Error(`/api/ready returned ${aggregateReadiness.status}; expected 200`);
const aggregateBody=await aggregateReadiness.json();
if(aggregateBody?.ready!==true||aggregateBody?.service!=='citafuego')throw new Error(`/api/ready identity/readiness mismatch: ${JSON.stringify(aggregateBody)}`);

const legacyApis=[['POST','/api/interactions','SWIPE_ENABLED'],['GET','/api/chat-read','CHAT_ENABLED'],['POST','/api/random/match','SWIPE_ENABLED'],['POST','/api/messages','CHAT_ENABLED'],['GET','/api/discovery','SWIPE_ENABLED']];
for(const [method,path,module] of legacyApis){
  const r=await fetch(new URL(path,base),{method,headers:{...userAgent,'content-type':'application/json'},body:method==='GET'?undefined:'{}'});
  if(!profilesOpen && path==='/api/discovery'){
    if(r.status!==403 || (await r.json()).error!=='profiles_disabled')throw new Error('paused discovery is accepting requests');
    continue;
  }
  if(r.status!==503)throw new Error(`${path} returned ${r.status}; legacy module ${module} must be closed server-side`);
  const body=await r.json().catch(()=>null);
  if(!body||body.error!=='module_disabled')throw new Error(`${path} did not report module_disabled: ${JSON.stringify(body)}`);
}
console.log(`legacy module APIs ${legacyApis.length}/${legacyApis.length} closed server-side`);

const publicChecks=[
  '/',
  '/iniciar-sesion','/registro',
  '/verificacion','/stories-info','/blog-info','/seguridad-privacidad',
  '/terminos','/privacidad','/safety','/community-guidelines','/help','/explorar','/offline','/manifest.webmanifest','/api/health',
  '/robots.txt','/sitemap.xml','/lima','/guias','/guias/seguridad-en-citas-online',
  '/peru','/callao','/boost','/invite','/reembolsos','/cookies','/libro-de-reclamaciones','/contacto',
  '/ciudades','/perfiles-destacados','/arequipa','/cusco','/trujillo','/ayuda','/favoritos',
];
const legacyRedirects=[['/swipe','/explorar'],['/chat-privado','/ayuda'],['/random-connect','/explorar'],['/match-intelligence','/explorar'],['/para-ti-info','/explorar'],['/album-privado','/explorar'],['/como-funciona','/explorar']];
const protectedChecks=['/para-ti','/descubrir','/matches','/likes','/chats','/perfil','/stories','/blog','/guardados','/albumes','/citas','/premium'];

function requireText(body,path,label){
  if(!body.toLowerCase().includes(label.toLowerCase()))throw new Error(`${path} missing expected auth method ${label}`);
}
function requireMarker(body,path,marker){
  if(!body.includes(marker))throw new Error(`${path} missing expected state marker ${marker}`);
}

let sitemapUrls=[];
for(const path of publicChecks){
  const r=await fetch(new URL(path,base),{redirect:'manual',headers:userAgent});
  if(r.status!==200)throw new Error(`${path} returned ${r.status}; expected 200`);
  if(path==='/api/health'){
    const body=await r.json();
    if(body?.ok!==true||body?.service!=='citafuego')throw new Error('/api/health service identity mismatch');
    const expectedVersion=process.env.GITHUB_SHA?.slice(0,12);
    if(expectedVersion&&body?.version!==expectedVersion)throw new Error(`/api/health version ${body?.version} does not match deploying commit ${expectedVersion}; production alias is stale`);
  }else if(path==='/manifest.webmanifest'){
    const body=await r.json();
    if(body?.name!=='CitaFuego'||body?.display!=='standalone')throw new Error('PWA manifest mismatch');
  }else if(path==='/robots.txt'){
    const contentType=(r.headers.get('content-type')||'').toLowerCase();
    if(!contentType.includes('text/plain'))throw new Error(`robots.txt content-type is ${contentType}; expected text/plain`);
    const body=await r.text();
    if(!body.includes('Sitemap: https://citafuego.com/sitemap.xml')||!body.includes('/admin/')||!body.includes('/api/'))throw new Error('robots.txt missing canonical sitemap or private exclusions');
  }else if(path==='/sitemap.xml'){
    const contentType=(r.headers.get('content-type')||'').toLowerCase();
    if(!contentType.includes('xml'))throw new Error(`sitemap.xml content-type is ${contentType}; expected XML`);
    const body=await r.text();
    if(!/<urlset\b[^>]*xmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["']/.test(body))throw new Error('sitemap.xml is not a standard sitemap <urlset> document');
    const urls=[...body.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
    sitemapUrls=urls;
    if(urls.length<50)throw new Error(`sitemap only contains ${urls.length} URLs`);
    const privateTokens=['/admin','/api','/chat','/messages','/account','/settings','/verification','/private-album','/album-privado','/perfil','/matches','/likes','/premium','/onboarding','/registro/completar'];
    for(const url of urls){
      const parsed=new URL(url);
      if(parsed.origin!==productionOrigin)throw new Error(`non-canonical sitemap origin: ${url}`);
      for(const token of privateTokens){if(parsed.pathname==='/perfiles-destacados')continue;if(parsed.pathname.startsWith(token))throw new Error(`private URL leaked into sitemap: ${url}`);}
    }
  }else if(path==='/iniciar-sesion'){
    const body=await r.text();
    requireText(body,path,'Correo');
    if(authReadiness.account)requireText(body,path,'Cuenta');
    if(authReadiness.phone)requireText(body,path,'SMS');
    if(authReadiness.google)requireText(body,path,'Google');
  }else if(path==='/registro'){
    const body=await r.text();
    if(!profilesOpen) requireMarker(body,path,'data-profiles-coming-soon');
    else {
      if(authReadiness.account)requireText(body,path,'Cuenta');
      if(authReadiness.emailRegistration)requireText(body,path,'Correo');
      if(authReadiness.phone)requireText(body,path,'Teléfono');
      if(authReadiness.google)requireText(body,path,'Google');
      if(!authReadiness.account&&!authReadiness.emailRegistration&&!authReadiness.phone&&!authReadiness.google)requireMarker(body,path,'data-auth-unavailable="register"');
    }
  }else if(!path.startsWith('/api/')&&!path.endsWith('.xml')&&!path.endsWith('.txt')){
    const body=await r.text();
    const lower=body.toLowerCase();
    if(path==='/'){
      requireMarker(body,path,'data-compact-home');
      requireMarker(body,path,'data-gift-first');
      requireMarker(body,path,'/fuego-icon-32.png');
      requireMarker(body,path,'data-featured-products');
      requireMarker(body,path,'/images/correspondencia.svg');
      if(profilesOpen) requireMarker(body,path,'data-home-directory');
      else if(body.includes('data-home-directory'))throw new Error('homepage promotes paused profiles');
      if(body.includes('data-preview-profile'))throw new Error('home contains illustrative profiles');
    }
    if(['/','/lima','/guias','/guias/seguridad-en-citas-online'].includes(path)){
      for(const marker of ['<title','name="description"','rel="canonical"','property="og:title"','name="twitter:card"'])if(!lower.includes(marker))throw new Error(`${path} missing SEO marker ${marker}`);
    }
  }
  console.log('public',path,r.status);
}

for(const url of sitemapUrls){
  const r=await fetch(url,{redirect:'follow',headers:userAgent});
  if(r.status!==200)throw new Error(`sitemap target ${url} returned ${r.status}; expected 200`);
  if(new URL(r.url).origin!==productionOrigin)throw new Error(`sitemap target ${url} escaped canonical origin to ${r.url}`);
}
console.log(`sitemap targets ${sitemapUrls.length}/ ${sitemapUrls.length} returned 200 on canonical origin`);

const missing=await fetch(new URL(`/this-page-must-not-exist-${Date.now()}`,base),{redirect:'manual',headers:userAgent});
if(missing.status!==404)throw new Error(`unknown route returned ${missing.status}; expected true HTTP 404`);

for(const [from,to] of legacyRedirects){
  const r=await fetch(new URL(from,base),{redirect:'manual',headers:userAgent});
  if(![301,307,308].includes(r.status))throw new Error(`${from} returned ${r.status}; expected permanent redirect`);
  const location=r.headers.get('location')||'';
  if(!location.includes(to))throw new Error(`${from} redirect target mismatch: ${location}`);
}
console.log(`legacy redirects ${legacyRedirects.length}/${legacyRedirects.length} point to the showcase product`);

for(const [from,to] of [['/login','/iniciar-sesion'],['/signup','/registro'],['/register','/registro']]){
  const r=await fetch(new URL(from,base),{redirect:'manual',headers:userAgent});
  if(![301,308].includes(r.status))throw new Error(`${from} returned ${r.status}; expected permanent redirect`);
  const location=r.headers.get('location')||'';
  if(!location.includes(to))throw new Error(`${from} redirect target mismatch: ${location}`);
}

const hiddenMembership=await fetch(new URL('/premium-info',base),{redirect:'manual',headers:userAgent});
if (profilesOpen) {
  if(![301,302,303,307,308].includes(hiddenMembership.status))throw new Error(`/premium-info returned ${hiddenMembership.status}; expected hidden redirect`);
} else {
  if(hiddenMembership.status!==200 || !(hiddenMembership.headers.get('x-robots-tag')||'').includes('noindex'))throw new Error('membership is not paused');
  requireMarker(await hiddenMembership.text(),'/premium-info','data-profiles-coming-soon');
}
console.log('hidden membership /premium-info',hiddenMembership.status,hiddenMembership.headers.get('location')||'');

for(const path of protectedChecks){
  const r=await fetch(new URL(path,base),{redirect:'manual',headers:userAgent});
  if (!profilesOpen && ['/para-ti','/descubrir','/matches','/likes','/chats','/stories','/blog','/guardados','/albumes','/citas'].includes(path)) {
    if(r.status!==200 || !(r.headers.get('x-robots-tag')||'').includes('noindex'))throw new Error(path+' is not paused');
    requireMarker(await r.text(),path,'data-profiles-coming-soon');
    continue;
  }
  if(![302,303,307,308].includes(r.status))throw new Error(`${path} returned ${r.status}; expected auth redirect`);
  const robots=(r.headers.get('x-robots-tag')||'').toLowerCase();
  if(!robots.includes('noindex'))throw new Error(`${path} missing noindex response header`);
  const location=r.headers.get('location')||'';
  if(!location.includes('/iniciar-sesion')&&!location.includes('/onboarding')&&!location.includes('/registro/completar'))throw new Error(`${path} redirect target is not an auth/onboarding gate: ${location}`);
  console.log('protected',path,r.status,location);
}

console.log(`CitaFuego production readiness + current-release identity + SEO + account auth + visual moderation (${moderationReadiness.provider}/${moderationReadiness.model}) + protected journey smoke passed`);
