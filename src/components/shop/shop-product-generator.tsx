'use client';
import { LoveLetter } from '@/components/apps/love-letter';
import { InvitationGenerator } from '@/components/tools/invitation-generator';
import { PosterGenerator } from '@/components/tools/poster-generator';
import { GreenHandbook, DateCards } from '@/components/shop/instant-products';
import { FlagCapitalCards } from '@/components/shop/flag-cards';
import { PartyGamePack } from '@/components/shop/party-game-pack';

// Dispatches the real generator for "ready" products.
export function ShopProductGenerator({ sku }: { sku: string }) {
  switch (sku) {
    case 'LOVE_LETTER_PREMIUM': return <LoveLetter />;
    case 'EVENT_BIRTHDAY_INVITATION': return <InvitationGenerator />;
    case 'EVENT_WEDDING_INVITATION': return <InvitationGenerator />;
    case 'DESIGN_WALLPAPER_PACK': return <PosterGenerator />;
    case 'EDU_GREEN_30_DAYS': return <GreenHandbook />;
    case 'LOVE_DATE_CARDS': return <DateCards />;
    case 'EDU_FLAG_CAPITAL_CARDS': return <FlagCapitalCards />;
    case 'EVENT_PARTY_GAME_PACK': return <PartyGamePack />;
    default: return null;
  }
}
