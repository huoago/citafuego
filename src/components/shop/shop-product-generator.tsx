'use client';
import { LoveLetter } from '@/components/apps/love-letter';
import { InvitationGenerator } from '@/components/tools/invitation-generator';
import { PosterGenerator } from '@/components/tools/poster-generator';
import { GreenHandbook, DateCards } from '@/components/shop/instant-products';
import { FlagCapitalCards } from '@/components/shop/flag-cards';
import { PartyGamePack } from '@/components/shop/party-game-pack';
import { AnimalBook } from '@/components/shop/animal-book';
import { OceanBook, PlantBook } from '@/components/shop/encyclopedias';
import { TravelEnglish, TravelSpanish } from '@/components/shop/travel-books';
import { CoupleChallenge } from '@/components/shop/couple-challenge';
import { DigitalPlanner, HabitTracker } from '@/components/shop/planner-tools';
import { BudgetTemplate, WishBook } from '@/components/shop/budget-wishbook';
import { WeddingPlanner, TableCards } from '@/components/shop/wedding-tools';
import { GardenPlanner, FriendshipBook } from '@/components/shop/garden-friendship';
import { FamilyGamePack, BabyBook } from '@/components/shop/family-baby';
import { GraduationBook, FarewellBook, PetBook } from '@/components/shop/memory-books';
import { CertificatePack } from '@/components/shop/certificate-pack';
import { BusinessCard } from '@/components/shop/astro-reports2';
import { BirthdayPrintPack, TeamBuildingPack } from '@/components/shop/event-packs';
import { WorldTravelBook, LoveStoryBook } from '@/components/shop/travel-lovestory';
import { PhotoCollage } from '@/components/shop/collage-self';
import { FamilyYearBook, StickerPack } from '@/components/shop/family-stickers';

// Dispatches the real generator for "ready" products.
export function ShopProductGenerator({ sku }: { sku: string }) {
  switch (sku) {
    case 'LOVE_LETTER_PREMIUM': return <LoveLetter />;
    case 'EVENT_BIRTHDAY_INVITATION': return <InvitationGenerator />;
    case 'EVENT_WEDDING_INVITATION': return <InvitationGenerator wedding />;
    case 'DESIGN_WALLPAPER_PACK': return <PosterGenerator wallpaper />;
    case 'EDU_GREEN_30_DAYS': return <GreenHandbook />;
    case 'LOVE_DATE_CARDS': return <DateCards />;
    case 'EDU_FLAG_CAPITAL_CARDS': return <FlagCapitalCards />;
    case 'EVENT_PARTY_GAME_PACK': return <PartyGamePack />;
    case 'EDU_ANIMAL_BOOK': return <AnimalBook />;
    case 'EDU_OCEAN_BOOK': return <OceanBook />;
    case 'EDU_PLANT_BOOK': return <PlantBook />;
    case 'EDU_TRAVEL_ENGLISH': return <TravelEnglish />;
    case 'EDU_TRAVEL_SPANISH': return <TravelSpanish />;
    case 'LOVE_100_DAY_CHALLENGE': return <CoupleChallenge />;
    case 'DESIGN_DIGITAL_PLANNER': return <DigitalPlanner />;
    case 'DESIGN_HABIT_TRACKER': return <HabitTracker />;
    case 'DESIGN_BUDGET_TEMPLATE': return <BudgetTemplate />;
    case 'LOVE_WISH_BOOK': return <WishBook />;
    case 'EVENT_WEDDING_PLANNER': return <WeddingPlanner />;
    case 'EVENT_TABLE_CARDS': return <TableCards />;
    case 'EDU_GARDEN_PLANNER': return <GardenPlanner />;
    case 'FRIENDSHIP_BOOK': return <FriendshipBook />;
    case 'EDU_FAMILY_GAME_PACK': return <FamilyGamePack />;
    case 'BABY_GROWTH_BOOK': return <BabyBook />;
    case 'EVENT_GRADUATION_BOOK': return <GraduationBook />;
    case 'EVENT_FAREWELL_BOOK': return <FarewellBook />;
    case 'PET_MEMORY_BOOK': return <PetBook />;
    case 'DESIGN_CERTIFICATE_PACK': return <CertificatePack />;
    case 'DESIGN_SOCIAL_TEMPLATES': return <PosterGenerator />;
    case 'DESIGN_CUSTOM_CALENDAR': return <DigitalPlanner calendar />;
    case 'DESIGN_BUSINESS_CARD': return <BusinessCard />;
    case 'EVENT_BIRTHDAY_PRINT_PACK': return <BirthdayPrintPack />;
    case 'EVENT_TEAM_BUILDING_PACK': return <TeamBuildingPack />;
    case 'EDU_WORLD_TRAVEL_BOOK': return <WorldTravelBook />;
    case 'LOVE_STORY_BOOK': return <LoveStoryBook />;
    case 'DESIGN_PHOTO_COLLAGE': return <PhotoCollage />;
    case 'FAMILY_YEAR_BOOK': return <FamilyYearBook />;
    case 'EVENT_WEDDING_MEMORY_BOOK': return <FamilyYearBook wedding />;
    case 'DESIGN_STICKER_PACK': return <StickerPack />;
    default: return null;
  }
}
