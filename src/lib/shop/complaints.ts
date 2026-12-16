// Server configuration must point at the operator's verified digital book.
export function complaintsUrl(raw=process.env.CITAFUEGO_CLAIMS_BOOK_URL) {
  if(!raw) return null;
  try {
    const url=new URL(raw);
    if(url.protocol!=='https:' || url.username || url.password ||
      (['citafuego.com','www.citafuego.com'].includes(url.hostname) && url.pathname.replace(/\/$/,'')==='/libro-de-reclamaciones')) return null;
    return url.href;
  } catch {return null;}
}
