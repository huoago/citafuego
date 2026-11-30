import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicMetadata } from '@/lib/seo';
import { cityBySlug, districtSlug } from '@/lib/cities';
import { CityDistrictPage } from '@/components/showcase/city-district-page';

export const dynamic='force-dynamic';

export async function generateMetadata({params}:{params:Promise<{distrito:string}>}):Promise<Metadata>{
  const {distrito}=await params;
  const city=cityBySlug('trujillo');
  const district=city?.districts.find((item)=>districtSlug(item)===distrito);
  if(!district)return {};
  return publicMetadata({title:`Perfiles personales en ${district}, Trujillo`,description:`Perfiles personales públicos en ${district}, Trujillo, en CitaFuego.`,path:`/trujillo/${distrito}`});
}

export default async function Page({params}:{params:Promise<{distrito:string}>}){
  const {distrito}=await params;
  const page=await CityDistrictPage({citySlug:'trujillo',distrito});
  if(!page)notFound();
  return page;
}
