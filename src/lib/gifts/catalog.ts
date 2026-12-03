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
// V3.1: small-payment acceptance (S/0.50, S/1, S/1, S/6.99) approved by the operator; all four SKUs open.
export function giftCheckoutEnabled(sku: string): boolean {
  const approvedSkus: readonly string[] = [
    'GIFT_THEME_PREMIUM',
    'GIFT_CALENDAR_GOLD',
    'GIFT_SECRET_SANTA_PREMIUM',
    'GIFT_MEMORY_BOOK_HD',
  ];
  return approvedSkus.includes(sku);
}
