import { z } from 'zod';
import { quoteGiftCart } from '@/lib/gifts/cart';

export async function POST(request: Request) {
  const schema = z.object({ skus:z.array(z.string().max(55)).min(1).max(4) }).strict();
  const input = schema.safeParse(await request.json().catch(() => null));
  const quote = input.success && quoteGiftCart(input.data.skus);
  return Response.json(quote || { error: 'invalid_items' }, { status: quote ? 200 : 400, headers: { 'Cache-Control': 'no-store' } });
}
