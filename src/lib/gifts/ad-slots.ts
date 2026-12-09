export const adSlots=[
  ['sitewide','Todo el sitio'],['home','Inicio'],['shop','Tienda'],['astro','Astrología y cultura'],
  ['gifts-hub','Centro de regalos'],['gifts-navidad','Navidad'],
  ['gifts-tool-amigo-secreto','Amigo Secreto'],['gifts-tool-sorteador','Sorteador de nombres'],
  ['gifts-tool-adviento','Calendario de Adviento'],['gifts-tool-ruleta','Ruleta'],
  ['gifts-tool-tarjetas','Tarjetas navideñas'],['gifts-tool-cumpleanos','Caja de cumpleaños'],
] as const;
export const adMediaBucket='site-ads-media';
export const adMimeTypes={
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm',
} as const;
export function safeAdUrl(value:string|null|undefined) {
  if (!value || value.length>1500) return null;
  try {
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password ? url.href : null;
  } catch {return null;}
}
