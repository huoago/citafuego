// The initial paid catalog: existing self-service generators only.
export const LAUNCH_SKUS = [
  'LOVE_LETTER_PREMIUM','LOVE_STORY_BOOK','FAMILY_YEAR_BOOK','FRIENDSHIP_BOOK',
  'EVENT_BIRTHDAY_INVITATION','EVENT_WEDDING_INVITATION','EVENT_FAREWELL_BOOK',
  'DESIGN_DIGITAL_PLANNER','DESIGN_CUSTOM_CALENDAR',
  'ASTRO_YEAR_REPORT','ASTRO_COUPLE_REPORT','ASTRO_BAZI_REPORT',
] as const;

const allowed = new Set<string>(LAUNCH_SKUS);
export function isLaunchSku(sku:string):boolean { return allowed.has(sku); }
