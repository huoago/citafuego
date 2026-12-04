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
import { AstroYearReport, NumerologyReport, CoupleReport, ChineseZodiacReport } from '@/components/shop/astro-reports';
import { TarotReport, BusinessCard } from '@/components/shop/astro-reports2';
import { IChingHandbook, FengShuiReport } from '@/components/shop/iching-fengshui';
import { BirthdayPrintPack, TeamBuildingPack } from '@/components/shop/event-packs';

// Dispatches the real generator for "ready" products (30).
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
    case 'DESIGN_CUSTOM_CALENDAR': return <DigitalPlanner />;
    case 'ASTRO_YEAR_REPORT': return <AstroYearReport />;
    case 'ASTRO_NUMEROLOGY_REPORT': return <NumerologyReport />;
    case 'ASTRO_COUPLE_REPORT': return <CoupleReport />;
    case 'ASTRO_CHINESE_ZODIAC': return <ChineseZodiacReport />;
    case 'ASTRO_TAROT_REPORT': return <TarotReport />;
    case 'DESIGN_BUSINESS_CARD': return <BusinessCard />;
    case 'ASTRO_ICHING_BOOK': return <IChingHandbook />;
    case 'ASTRO_FENG_SHUI_REPORT': return <FengShuiReport />;
    case 'EVENT_BIRTHDAY_PRINT_PACK': return <BirthdayPrintPack />;
    case 'EVENT_TEAM_BUILDING_PACK': return <TeamBuildingPack />;
    default: return null;
  }
}
