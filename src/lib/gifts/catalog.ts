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
