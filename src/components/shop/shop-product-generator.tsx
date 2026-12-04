'use client';
import { LoveLetter } from '@/components/apps/love-letter';
import { InvitationGenerator } from '@/components/tools/invitation-generator';
import { PosterGenerator } from '@/components/tools/poster-generator';

// Dispatches the real generator for "ready" personalized products.
export function ShopProductGenerator({ sku }: { sku: string }) {
  switch (sku) {
    case 'LOVE_LETTER_PREMIUM': return <LoveLetter />;
    case 'EVENT_BIRTHDAY_INVITATION': return <InvitationGenerator />;
    case 'EVENT_WEDDING_INVITATION': return <InvitationGenerator />;
    case 'DESIGN_WALLPAPER_PACK': return <PosterGenerator />;
    default: return null;
  }
}
