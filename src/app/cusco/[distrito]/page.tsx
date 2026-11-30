import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicMetadata } from '@/lib/seo';
import { cityBySlug, districtSlug } from '@/lib/cities';
import { CityDistrictPage } from '@/components/showcase/city-district-page';

export const dynamic='force-dynamic';

export async function generateMetadata({params}:{params:Promise<{distrito:string}>}):Promise<Metadata>{
  const {distrito}=await params;
  const city=cityBySlug('cusco');
  const district=city?.districts.find((item)=>districtSlug(item)===distrito);
  if(!district)return {};
  return publicMetadata({title:`Perfiles personales en ${district}, Cusco`,description:`Perfiles personales públicos en ${district}, Cusco, en CitaFuego.`,path:`/cusco/${distrito}`});
}

export default async function Page({params}:{params:Promise<{distrito:string}>}){
  const {distrito}=await params;
  const page=await CityDistrictPage({citySlug:'cusco',distrito});
  if(!page)notFound();
  return page;
}
