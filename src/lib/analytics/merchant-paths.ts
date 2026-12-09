import { SHOP_PRODUCTS } from '../shop/catalog.ts';
import { adSlots } from '../gifts/ad-slots.ts';

const knownPaths=new Set([
  '/', '/shop','/shop/cart','/shop/checkout','/shop/favorites','/shop/orders',
  '/gifts','/gifts/crear','/gifts/temas','/gifts/album','/gifts/canvas','/gifts/amigo-secreto','/gifts/cumpleanos',
  '/gifts/christmas-advent-calendar','/gifts/navidad','/gifts/ruleta-de-nombres','/gifts/sorteador-de-nombres','/gifts/tarjetas-navidenas',
  '/astro','/astro/autoexploracion','/astro/bazi','/astro/calendario-lunar','/astro/carta-natal','/astro/cielo',
  '/astro/cinco-elementos','/astro/compatibilidad-de-signos','/astro/feng-shui','/astro/fisonomia-china',
  '/astro/horoscopo-2027','/astro/horoscopo-chino','/astro/horoscopo-hoy','/astro/iching','/astro/liu-yao',
  '/astro/mei-hua','/astro/metodos','/astro/numerologia','/astro/quiromancia-china','/astro/sinastria',
  '/astro/tarot-del-amor','/astro/tradicion-fuentes','/astro/zi-wei',
  '/tools','/tools/imagenes','/tools/pdf','/tools/texto','/ai','/github-projects',
  '/explorar','/events','/como-funciona','/help','/safety','/contacto','/registro','/iniciar-sesion','/privacidad','/terminos',
]);
const products=new Map(SHOP_PRODUCTS.map(p=>['/shop/'+p.slug,p.sku]));

export function merchantPage(path:string) {
  const normalized=path.replace(/^\/(en|pt|zh)(?=\/|$)/,'').replace(/\/$/,'') || '/';
  const product=products.get(normalized)??'';
  if(!knownPaths.has(normalized)&&!product) return null;
  return {dimension:normalized,section:normalized.split('/')[1]||'home',sku:product};
}

export function merchantAd(slot:string) {
  return adSlots.some(([id])=>id===slot) ? {dimension:slot,section:'ads',sku:''} : null;
}
