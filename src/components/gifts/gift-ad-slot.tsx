// Editable ad slot for public gift/tool pages. Server component reads the
// active ad; empty/inactive slots render the "广告招商" (ad space) placeholder.
import Link from 'next/link';
import { MerchantAdLink,MerchantAdView } from '@/components/analytics/merchant-ad-view';
import { safeAdUrl } from '@/lib/gifts/ad-slots';
import { createClient } from '@/lib/supabase/server';

export const GIFT_AD_SLOTS = {
  amigoSecreto: 'gifts-tool-amigo-secreto',
  sorteador: 'gifts-tool-sorteador',
  adviento: 'gifts-tool-adviento',
  ruleta: 'gifts-tool-ruleta',
  tarjetas: 'gifts-tool-tarjetas',
  cumpleanos: 'gifts-tool-cumpleanos',
  navidad: 'gifts-navidad',
  hub: 'gifts-hub',
} as const;

export async function GiftAdSlot({slotKey,showVacancy=true}: {slotKey:string;showVacancy?:boolean}) {
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_site_ad', { p_slot_key: slotKey });
  const ad = (data ?? null) as { found?: boolean; title?: string; body?: string; ctaText?: string; ctaUrl?: string; imageUrl?: string; videoUrl?:string } | null;
  if (!ad?.found) {
    if(!showVacancy) return null;
    return (
      <aside className="giftAdSlot giftAdSlotVacant" aria-label="Espacio publicitario disponible">
        <span className="giftAdSlotBadge">Publicidad</span>
        <p><strong>广告招商</strong> · Espacio publicitario disponible</p>
        <p className="giftAdSlotHint">Promociona tu marca aquí. Interesados: <Link href="/contacto">contáctanos</Link>.</p>
      </aside>
    );
  }
  const photo=safeAdUrl(ad.imageUrl),clip=safeAdUrl(ad.videoUrl),destination=safeAdUrl(ad.ctaUrl);
  return (
    <aside className="giftAdSlot" aria-label="Publicidad">
      <span className="giftAdSlotBadge">Publicidad</span>
      {ad.title ? <strong>{ad.title}</strong> : null}
      {ad.body ? <p className="merchantAdText">{ad.body}</p> : null}
      {clip ? <video className="merchantAdMedia" src={clip} poster={photo??undefined} controls preload="none" playsInline
        aria-label={ad.title || 'Video publicitario'}/>
      : photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Advertiser images can use administrator-supplied HTTPS URLs.
        <img className="merchantAdMedia" src={photo} alt={ad.title || 'Imagen publicitaria'} loading="lazy" referrerPolicy="no-referrer"/>
      ) : null}
      {ad.ctaText && destination && <MerchantAdLink slot={slotKey} href={destination} label={ad.ctaText}/>}
      <MerchantAdView slot={slotKey}/>
    </aside>
  );
}
