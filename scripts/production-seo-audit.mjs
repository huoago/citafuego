import {isProfilePage} from '../src/lib/features/profiles.ts';
import {isIndexablePath} from './search-indexable.mjs';

const base=(process.env.SEO_AUDIT_BASE_URL||'https://citafuego.com').replace(/\/$/,'');
const auditOrigin=new URL(base).origin;
const productionOrigin='https://citafuego.com';
const ua={'user-agent':'CitaFuego-SEO-Audit/2.2'};

async function get(path,{redirect='follow'}={}){
  const response=await fetch(`${base}${path}`,{headers:ua,redirect});
  const text=await response.text();
  return {response,text};
}
function expect(condition,message){if(!condition)throw new Error(message);}

const health=await get('/api/health');
expect(health.response.status===200,`/api/health returned ${health.response.status}`);
const healthJson=JSON.parse(health.text);
expect(healthJson.ok===true&&healthJson.service==='citafuego','health identity mismatch');
const expectedVersion=process.env.EXPECTED_DEPLOYMENT_SHA?.slice(0,12);
if(expectedVersion)expect(healthJson.version===expectedVersion,`production health version ${healthJson.version} does not match expected deployment ${expectedVersion}`);

for(const [from,to] of [['/login','/iniciar-sesion'],['/signup','/registro'],['/register','/registro']]){
  const result=await get(from,{redirect:'manual'});
  expect([301,308].includes(result.response.status),`${from} returned ${result.response.status}; expected permanent redirect`);
  const location=result.response.headers.get('location')||'';
  expect(location.includes(to),`${from} redirect target ${location} does not include ${to}`);
}

const robots=await get('/robots.txt');
expect(robots.response.status===200,'robots.txt unavailable');
expect((robots.response.headers.get('content-type')||'').toLowerCase().includes('text/plain'),'robots.txt is not text/plain');
expect(robots.text.includes('Sitemap: https://citafuego.com/sitemap.xml'),'robots.txt missing canonical sitemap declaration');
for(const token of ['/admin/','/api/','/chat/','/perfil/','/onboarding/'])expect(robots.text.includes(token),`robots.txt missing ${token}`);

const sitemap=await get('/sitemap.xml');
expect(sitemap.response.status===200,'sitemap.xml unavailable');
expect((sitemap.response.headers.get('content-type')||'').toLowerCase().includes('xml'),'sitemap.xml did not return XML content-type');
expect(/<urlset\b[^>]*xmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["']/.test(sitemap.text),'sitemap.xml is not a standard sitemap urlset');
const locations=[...sitemap.text.matchAll(/<loc>(.*?)<\/loc>/g)].map((match)=>match[1]);
expect(locations.length>=50,`sitemap only exposes ${locations.length} URLs; expected at least 50 curated public URLs`);
expect(locations.filter(url=>new URL(url).pathname.startsWith('/shop/')).length===12,'wrong storefront size');
for(const url of locations){
  const parsed=new URL(url);
  expect(parsed.origin===productionOrigin,`non-canonical sitemap origin: ${url}`);
  expect(isIndexablePath(parsed.pathname),'private path leaked into sitemap');
}

const homepage=await get('/');
const profilesOpen=homepage.text.includes('data-profiles-enabled="true"');
for(const url of locations){
  const parsed=new URL(url);
  const response=await fetch(`${base}${parsed.pathname}`,{headers:ua,redirect:'follow'});
  expect(response.status===200,`sitemap target ${url} returned ${response.status}`);
  expect(new URL(response.url).origin===auditOrigin,`sitemap target ${url} escaped audit origin to ${response.url}`);
  if (!profilesOpen) {
    const text=await response.text();
    for (const [, href] of text.matchAll(/<a\b[^>]*\bhref="(\/[^"]+)"/g)) {
      expect(!isProfilePage(new URL(href,auditOrigin).pathname), `${parsed.pathname} links to paused profiles: ${href}`);
    }
  }
}

for(const path of ['/','/astro/carta-natal','/guias','/help','/community-guidelines']){
  const page=await get(path);
  expect(page.response.status===200,`${path} returned ${page.response.status}`);
  const lower=page.text.toLowerCase();
  expect(lower.includes('<title'),`${path} missing title`);
  expect(lower.includes('name="description"'),`${path} missing description`);
  expect(lower.includes('rel="canonical"'),`${path} missing canonical`);
  expect(lower.includes('property="og:title"'),`${path} missing Open Graph title`);
  expect(lower.includes('name="twitter:card"'),`${path} missing Twitter card`);
  if(path==='/'){
    expect(page.text.includes('data-compact-home'),'production homepage is not the compact release');
    expect(page.text.includes('data-gift-first') && page.text.includes('data-featured-products') && !page.text.includes('data-home-studio-tour'),'gift storefront missing');
    expect(page.text.includes('data-home-directory')===profilesOpen,'homepage directory does not follow its switch');
    if(!profilesOpen) expect(!locations.includes(productionOrigin+'/lima'),'paused city directory leaked into sitemap');
    expect(!page.text.includes('data-preview-profile'),'production homepage contains illustrative profiles');
  }
}

for(const path of ['/admin','/perfil','/chats']){
  const page=await get(path,{redirect:'manual'});
  const robotsHeader=(page.response.headers.get('x-robots-tag')||'').toLowerCase();
  expect(robotsHeader.includes('noindex'),`${path} missing X-Robots-Tag noindex`);
}

const missing=await get(`/seo-audit-not-found-${Date.now()}`,{redirect:'manual'});
expect(missing.response.status===404,`unknown route returned ${missing.response.status}; expected 404`);

console.log(`SEO production audit passed for ${base}: ${locations.length} public sitemap URLs, canonical XML, all targets 200, no private leakage, true 404.`);
