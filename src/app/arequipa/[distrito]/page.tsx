import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicMetadata } from '@/lib/seo';
import { cityBySlug, districtSlug } from '@/lib/cities';
import { CityDistrictPage } from '@/components/showcase/city-district-page';

export const dynamic='force-dynamic';

export async function generateMetadata({params}:{params:Promise<{distrito:string}>}):Promise<Metadata>{
  const {distrito}=await params;
  const city=cityBySlug('arequipa');
  const district=city?.districts.find((item)=>districtSlug(item)===distrito);
  if(!district)return {};
  return publicMetadata({title:`Perfiles personales en ${district}, Arequipa`,description:`Perfiles personales públicos en ${district}, Arequipa, en CitaFuego.`,path:`/arequipa/${distrito}`});
}

export default async function Page({params}:{params:Promise<{distrito:string}>}){
  const {distrito}=await params;
  const page=await CityDistrictPage({citySlug:'arequipa',distrito});
  if(!page)notFound();
  return page;
}
