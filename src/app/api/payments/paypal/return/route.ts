import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { captureInternalOrder, CommercialError } from '@/lib/commercial/payments';
import { PaypalError } from '@/lib/paypal/client';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token')?.trim() ?? '';
  const origin = url.origin;
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.redirect(`${origin}/iniciar-sesion?next=%2Fme%2Fboost`, 303);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(token)) return NextResponse.redirect(`${origin}/me/boost?payment=error&reason=invalid_token`, 303);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('payment_orders')
    .select('id,user_id,product_id,provider,provider_order_id,amount_minor,currency,status')
    .eq('provider', 'paypal')
    .eq('provider_order_id', token)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return NextResponse.redirect(`${origin}/me/boost?payment=error&reason=order_not_found`, 303);

  try {
    const result = await captureInternalOrder(data as never);
    const orderId = typeof result.orderId === 'string' ? result.orderId : data.id;
    return NextResponse.redirect(`${origin}/me/boost?payment=success&order=${encodeURIComponent(orderId)}`, 303);
  } catch (error) {
    if (error instanceof CommercialError && error.code === 'service_role_not_configured') {
      return NextResponse.redirect(`${origin}/me/boost?payment=pending&reason=server_configuration`, 303);
    }
    if (error instanceof PaypalError) {
      return NextResponse.redirect(`${origin}/me/boost?payment=error&reason=provider`, 303);
    }
    return NextResponse.redirect(`${origin}/me/boost?payment=pending&reason=capture`, 303);
  }
}
