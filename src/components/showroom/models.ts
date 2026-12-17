import {LAUNCH_SKUS} from '../../lib/shop/launch-catalog.ts';
type Kind='letter'|'invitation'|'book'|'planner'|'calendar'|'orbit'|'scroll';
export const designs:Record<typeof LAUNCH_SKUS[number], [Kind,string]>={
 LOVE_LETTER_PREMIUM:['letter','#de4967'],LOVE_STORY_BOOK:['book','#a73752'],FAMILY_YEAR_BOOK:['book','#22675e'],FRIENDSHIP_BOOK:['book','#5360b8'],
 EVENT_BIRTHDAY_INVITATION:['invitation','#ed8342'],EVENT_WEDDING_INVITATION:['invitation','#a18b65'],EVENT_FAREWELL_BOOK:['book','#944d8b'],
 DESIGN_DIGITAL_PLANNER:['planner','#317962'],DESIGN_CUSTOM_CALENDAR:['calendar','#bf6337'],
 ASTRO_YEAR_REPORT:['orbit','#4355b5'],ASTRO_COUPLE_REPORT:['orbit','#964b86'],ASTRO_BAZI_REPORT:['scroll','#933623']
};
export function design(sku:string){
 const id=LAUNCH_SKUS.find(v=>v===sku);
 if(!id)return null;
 const [kind,color]=designs[id];
 return {kind,color,url:'/samples/'+id+'.webp',id};
}
export type Design=NonNullable<ReturnType<typeof design>>;
