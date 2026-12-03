import Link from 'next/link';
import { GIFT_GROWTH, type GrowthTool } from '@/lib/gifts/growth';
import { createClient } from '@/lib/supabase/server';
import { GrowthActions } from './growth-actions';
import styles from './growth-panel.module.css';

function sponsorLink(raw: unknown) {
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

async function GiftSponsor({ tool }: { tool: GrowthTool }) {
  let item: { headline?: string; body?: string; url?: string } | null = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('gift_public_sponsor', { p_slot: tool });
    if (!error && data && typeof data === 'object') item = data;
  } catch { /* The editorial invitation remains available if advertising is unavailable. */ }
  const url = sponsorLink(item?.url);
  return <aside className={styles.ad} aria-label="Publicidad de CitaFuego Gifts">
    <p className={styles.label}>Publicidad</p>
    {url && item?.headline ? <>
      <h2>{item.headline}</h2>
      {item.body && <p>{item.body}</p>}
      <a href={url} rel="sponsored noreferrer" target="_blank">Conocer al anunciante</a>
    </> : <>
      <h2>Espacio disponible para anunciantes</h2>
      <p>Presenta tu marca a quienes organizan eventos, actividades o celebraciones.</p>
      <Link href="/gifts/publicidad">Consultar publicidad</Link>
    </>}
  </aside>;
}

export function GrowthPanel({ tool }: { tool: GrowthTool }) {
  const idea = GIFT_GROWTH[tool];
  return <div className={styles.panel}>
    <section className={styles.share}>
      <h2>Comparte la herramienta</h2>
      <p>{idea.use}</p>
      <GrowthActions tool={tool} />
      <Link href={idea.link}>{idea.action}</Link>
    </section>
    <GiftSponsor tool={tool} />
  </div>;
}
