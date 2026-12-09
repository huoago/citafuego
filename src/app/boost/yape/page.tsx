import { redirect } from 'next/navigation';
import { freeAccess } from '@/lib/features/free-access';
import Link from 'next/link';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { isModuleEnabled } from '@/lib/features/modules';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getSupabaseServerSecret } from '@/lib/supabase/service';
import { createClient } from '@/lib/supabase/server';
import { YapePaymentForm } from '@/components/commercial/yape-payment-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pago con Yape', robots: { index: false, follow: false } };

export default async function YapeCheckoutPage() {
  if (freeAccess) redirect('/boost');
  const config = getYapeConfiguration();
  const available = config && getSupabaseServerSecret() && await isModuleEnabled('PAID_BOOST_ENABLED');
  const user = available ? await getAuthenticatedUserId() : null;
  let eligible = false;
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase.rpc('can_purchase_boost');
    eligible = data?.eligible === true;
  }

  return <main className="commercialPage boostPage">
    <section className="commercialHero">
      <Link href="/boost">← Volver al impulso</Link>
      <h1>Paga con Yape</h1>
      <p>Impulso de perfil por 7 días · S/6.99 · pago único.</p>
      {!available || !config ? <p>Yape todavía no está disponible.</p>
        : !user ? <Link href="/iniciar-sesion?next=%2Fboost%2Fyape">Inicia sesión para continuar</Link>
        : eligible ? <YapePaymentForm publicKey={config.publicKey} />
        : <p>Tu perfil todavía no cumple los requisitos para comprar un impulso.</p>}
    </section>
  </main>;
}
