import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { shopProductBySlug, formatPEN, SHOP_CATEGORIES } from '@/lib/shop/catalog';
import { ShopProductGenerator } from '@/components/shop/shop-product-generator';
import { ShopCheckoutButton } from '@/components/shop/shop-checkout-button';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';

export const dynamic = 'force-dynamic';

const READY = new Set(['LOVE_LETTER_PREMIUM', 'EVENT_BIRTHDAY_INVITATION', 'EVENT_WEDDING_INVITATION', 'DESIGN_WALLPAPER_PACK', 'EDU_GREEN_30_DAYS', 'LOVE_DATE_CARDS', 'EDU_FLAG_CAPITAL_CARDS', 'EVENT_PARTY_GAME_PACK', 'EDU_ANIMAL_BOOK', 'EDU_OCEAN_BOOK', 'EDU_PLANT_BOOK', 'EDU_TRAVEL_ENGLISH', 'EDU_TRAVEL_SPANISH', 'LOVE_100_DAY_CHALLENGE', 'DESIGN_DIGITAL_PLANNER', 'DESIGN_HABIT_TRACKER', 'DESIGN_BUDGET_TEMPLATE', 'LOVE_WISH_BOOK', 'EVENT_WEDDING_PLANNER', 'EVENT_TABLE_CARDS', 'EDU_GARDEN_PLANNER', 'FRIENDSHIP_BOOK', 'EDU_FAMILY_GAME_PACK', 'BABY_GROWTH_BOOK', 'EVENT_GRADUATION_BOOK', 'EVENT_FAREWELL_BOOK', 'PET_MEMORY_BOOK', 'DESIGN_CERTIFICATE_PACK', 'DESIGN_SOCIAL_TEMPLATES', 'DESIGN_CUSTOM_CALENDAR', 'ASTRO_YEAR_REPORT', 'ASTRO_NUMEROLOGY_REPORT', 'ASTRO_COUPLE_REPORT', 'ASTRO_CHINESE_ZODIAC', 'ASTRO_TAROT_REPORT', 'DESIGN_BUSINESS_CARD', 'ASTRO_ICHING_BOOK', 'ASTRO_FENG_SHUI_REPORT', 'EVENT_BIRTHDAY_PRINT_PACK', 'EVENT_TEAM_BUILDING_PACK', 'EDU_WORLD_TRAVEL_BOOK', 'LOVE_STORY_BOOK', 'DESIGN_PHOTO_COLLAGE', 'ASTRO_SELF_DISCOVERY', 'FAMILY_YEAR_BOOK', 'DESIGN_STICKER_PACK']);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = shopProductBySlug(slug);
  if (!p) return {};
  return publicMetadata({ title: `${p.name} · ${formatPEN(p.priceMinor)} | CitaFuego Shop`, description: p.desc, path: `/shop/${p.slug}` });
}

export default async function ShopProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = shopProductBySlug(slug);
  if (!p) notFound();
  const cat = SHOP_CATEGORIES.find((c) => c.id === p.category);
  const ready = READY.has(p.sku);

  return <main className="legalPage">
    <p className="eyebrow">🛍️ CitaFuego Shop · {cat?.label}</p>
    <h1>{p.name}</h1>
    <p className="giftLead">{p.desc}</p>
    <div className="adminMetricGrid">
      <div className="adminMetric"><small>Precio</small><strong>{formatPEN(p.priceMinor)}</strong></div>
      <div className="adminMetric"><small>Formato</small><strong>{p.formats}</strong></div>
      <div className="adminMetric"><small>Tipo de entrega</small><strong>{p.delivery === 'instant' ? 'Descarga inmediata' : p.delivery === 'personalized' ? 'Generación personalizada' : p.delivery === 'interactive' ? 'Enlace interactivo' : 'IA'}</strong></div>
    </div>
    <p>SKU: <code>{p.sku}</code> · {p.en}</p>
    {ready ? <AddToCartButton sku={p.sku} /> : null}
    {ready ? (
      <div className="giftPanel">
        <h2>Genera tu producto (muestra real)</h2>
        <p>Personaliza y descarga el archivo. Tras la compra, recibirás el mismo generador desbloqueado con tu entrega.</p>
        <ShopProductGenerator sku={p.sku} />
        <h3>Compra y entrega</h3>
        <ShopCheckoutButton sku={p.sku} priceLabel={formatPEN(p.priceMinor)} />
      </div>
    ) : (
      <div className="adminNotice warn"><strong>Disponible próximamente.</strong> Este producto está en catálogo pero su generación/entrega real aún no está habilitada. No se puede comprar todavía.</div>
    )}
    <h2>Uso y licencia</h2>
    <p>Uso personal no comercial. No revender, redistribuir ni reutilizar los archivos para fines comerciales sin autorización.</p>
    <p><Link href="/shop">Volver a la tienda</Link> · <Link href="/reembolsos">Política de pagos y reembolsos</Link></p>
  </main>;
}
