export const GIFT_PRODUCTS = [
  { sku: 'GIFT_THEME_PREMIUM', name: 'Tema premium de Navidad', amountMinor: 500 },
  { sku: 'GIFT_CALENDAR_GOLD', name: 'Calendario dorado', amountMinor: 500 },
  { sku: 'GIFT_SECRET_SANTA_PREMIUM', name: 'Tema premium de Amigo Secreto', amountMinor: 500 },
  { sku: 'GIFT_MEMORY_BOOK_HD', name: 'Álbum conmemorativo HD', amountMinor: 699 },
] as const;

export function formatGiftPrice(amountMinor: number) {
  return `S/ ${(amountMinor / 100).toFixed(2)}`;
}

// These offers are linked to an owner workspace with a complete delivery path.
export function giftCheckoutEnabled(sku: string): boolean {
  return sku === 'GIFT_THEME_PREMIUM' || sku === 'GIFT_CALENDAR_GOLD' || sku === 'GIFT_MEMORY_BOOK_HD';
}


export function freeGiftUrl(sku: string) {
  const urls: Record<string, string> = {
    GIFT_THEME_PREMIUM: '/gifts/temas',
    GIFT_CALENDAR_GOLD: '/gifts/temas',
    GIFT_MEMORY_BOOK_HD: '/gifts/album',
    GIFT_BIRTHDAY_PREMIUM: '/gifts/birthday-surprise',
    GIFT_NEW_YEAR_CAPSULE: '/gifts/time-capsule',
    GIFT_VALENTINE_PREMIUM: '/gifts/valentines-day',
    GIFT_MOTHERS_DAY: '/gifts/crear?tpl=event_wish_wall',
    GIFT_FATHERS_DAY: '/gifts/crear?tpl=event_wish_wall',
    GIFT_GROUP_WALL_PREMIUM: '/tools/muro-de-felicitaciones',
  };
  return urls[sku];
}
