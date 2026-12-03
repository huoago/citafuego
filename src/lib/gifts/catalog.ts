export const GIFT_PRODUCTS = [
  { sku: 'GIFT_THEME_PREMIUM', name: 'Tema premium de Navidad', amountMinor: 199 },
  { sku: 'GIFT_CALENDAR_GOLD', name: 'Calendario dorado', amountMinor: 299 },
  { sku: 'GIFT_SECRET_SANTA_PREMIUM', name: 'Tema premium de Amigo Secreto', amountMinor: 299 },
  { sku: 'GIFT_MEMORY_BOOK_HD', name: 'Álbum conmemorativo HD', amountMinor: 699 },
] as const;

export function formatGiftPrice(amountMinor: number) {
  return `S/ ${(amountMinor / 100).toFixed(2)}`;
}

// Per-SKU acceptance: operator approved the four PEN SKUs for real checkout
// (small-payment verification). Delivery still gates on real payment capture.
export function giftCheckoutEnabled(sku: string): boolean {
  const approvedSkus: readonly string[] = [
    'GIFT_THEME_PREMIUM',
    'GIFT_CALENDAR_GOLD',
    'GIFT_SECRET_SANTA_PREMIUM',
    'GIFT_MEMORY_BOOK_HD',
  ];
  return approvedSkus.includes(sku);
}
