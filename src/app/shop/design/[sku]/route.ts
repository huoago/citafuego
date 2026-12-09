import { freeAccess } from '@/lib/features/free-access';
import { generateStudioArtwork, studioDesignBrief } from '@/lib/shop/studio-art';
import { isDesignEdition } from '@/lib/shop/studio-products';

export async function POST(request: Request, context: { params: Promise<{ sku: string }> }) {
  const { sku } = await context.params;
  if (!freeAccess || !isDesignEdition(sku)) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const body = await request.text();
  if (body.length > 4000) return new Response(null, { status: 413 });
  const fields = Object.fromEntries(new URLSearchParams(body));
  const brief = studioDesignBrief.safeParse({ ...fields, date: fields.date || undefined });
  if (!brief.success) return new Response('Revisa los campos del diseño.', { status: 422 });
  return new Response(generateStudioArtwork(sku, brief.data).artwork, { headers: {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Content-Disposition': 'attachment; filename="citafuego-diseno.svg"',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  } });
}
