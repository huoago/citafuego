export const GIFT_PRODUCTS = [
  { sku: 'GIFT_THEME_PREMIUM', name: 'Tema premium de Navidad', amountMinor: 50 },
  { sku: 'GIFT_CALENDAR_GOLD', name: 'Calendario dorado', amountMinor: 100 },
  { sku: 'GIFT_SECRET_SANTA_PREMIUM', name: 'Tema premium de Amigo Secreto', amountMinor: 100 },
  { sku: 'GIFT_MEMORY_BOOK_HD', name: 'Álbum conmemorativo HD', amountMinor: 699 },
] as const;

export function formatGiftPrice(amountMinor: number) {
  return `S/ ${(amountMinor / 100).toFixed(2)}`;
}

// Per-SKU acceptance must attest both merchant eligibility and delivery before signup-free checkout opens.
export function giftCheckoutEnabled(sku: string): boolean {
  const approvedSkus: readonly string[] = [];
  return approvedSkus.includes(sku);
}
