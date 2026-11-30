import Link from 'next/link';
import { PublicFeaturePage } from '@/components/public/PublicFeaturePage';
import { getPublicFeature } from '@/lib/public-features';

export default function SwipePage() {
  return <>
    <PublicFeaturePage feature={getPublicFeature('/swipe')!} />
    <section className="commercialInlineCta">
      <div><strong>¿Quieres más visibilidad en Descubrir?</strong><span>Impulso de perfil – 7 días por US$1.99. Pago único y sin renovación automática.</span></div>
      <Link className="ctaButton" href="/boost">Ver impulso</Link>
    </section>
  </>;
}
