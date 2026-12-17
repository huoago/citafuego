// Temporary site-wide access mode. Historic receipts and provider callbacks keep working.
export const freeAccess = true;

export function freeAccessResponse() {
  return Response.json({ error: 'free_access_active' }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
}

export const freeAccessLabel = { es: 'Gratis', en: 'Free', pt: 'Grátis', zh: '免费' };

// Shop-only rollout. Disabled by default; the legacy gifts/social mode is unchanged.
export const shopFreeAccess = process.env.NEXT_PUBLIC_CITAFUEGO_SHOP_SALES !== 'true';
