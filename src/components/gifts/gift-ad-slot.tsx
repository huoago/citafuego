// Editable ad slot for public gift/tool pages. Server component reads the
// active ad; empty/inactive slots render the "广告招商" (ad space) placeholder.
import Link from 'next/link';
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

export async function GiftAdSlot({ slotKey }: { slotKey: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_site_ad', { p_slot_key: slotKey });
  const ad = (data ?? null) as { found?: boolean; title?: string; body?: string; ctaText?: string; ctaUrl?: string; imageUrl?: string } | null;
  if (!ad?.found) {
    return (
      <aside className="giftAdSlot giftAdSlotVacant" aria-label="Espacio publicitario disponible">
        <span className="giftAdSlotBadge">Publicidad</span>
        <p><strong>广告招商</strong> · Espacio publicitario disponible</p>
        <p className="giftAdSlotHint">Promociona tu marca aquí. Interesados: <Link href="/contacto">contáctanos</Link>.</p>
      </aside>
    );
  }
  return (
    <aside className="giftAdSlot" aria-label="Publicidad">
      <span className="giftAdSlotBadge">Publicidad</span>
      {ad.title ? <strong>{ad.title}</strong> : null}
      {ad.body ? <p>{ad.body}</p> : null}
      {ad.ctaText && ad.ctaUrl ? (
        <a className="giftAdSlotCta" href={ad.ctaUrl} target="_blank" rel="noopener noreferrer">{ad.ctaText}</a>
      ) : null}
    </aside>
  );
}
