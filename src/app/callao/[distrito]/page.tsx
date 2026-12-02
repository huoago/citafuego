import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CALLAO_DISTRICTS, findCallaoDistrict } from '@/lib/seo-content';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';
import { getPublicProfilesPage } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';

export const dynamic='force-dynamic';

export function generateStaticParams(){return CALLAO_DISTRICTS.map(({slug})=>({distrito:slug}));}

export async function generateMetadata({params}:{params:Promise<{distrito:string}>}):Promise<Metadata>{
  const {distrito}=await params;
  const data=findCallaoDistrict(distrito);
  if(!data)return {};
  return publicMetadata({
    title:`Citas en ${data.name}, Callao`,
    description:`Conoce personas adultas en ${data.name}, Callao. Consejos de seguridad, zonas públicas y una forma clara de pasar del chat a una cita real.`,
    path:`/callao/${data.slug}`,
  });
}

export default async function DistrictPage({params}:{params:Promise<{distrito:string}>}){
  const {distrito}=await params;
  const data=findCallaoDistrict(distrito);
  if(!data)notFound();
  const profiles=await getPublicProfilesPage({city:'Callao',district:data.name,sort:'recommended',limit:24});
  const breadcrumb={
    '@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'CitaFuego',item:absoluteUrl('/')},
      {'@type':'ListItem',position:2,name:'Callao',item:absoluteUrl('/callao')},
      {'@type':'ListItem',position:3,name:data.name,item:absoluteUrl(`/callao/${data.slug}`)},
    ],
  };
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">Citas en Callao</p>
    <h1>Citas en {data.name}</h1>
    <p>{data.summary}</p>
    <div className="marketingActions"><Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link><GoogleContinueLink/><Link className="ghostButton" href="/boost">Impulso de perfil · US$1.99</Link></div>
    <h2>Zonas conocidas para un primer encuentro</h2>
    <ul>{data.areas.map((area)=><li key={area}>{area}</li>)}</ul>
    <h2>Consejos de seguridad</h2>
    <ul>{data.tips.map((tip)=><li key={tip}>{tip}</li>)}</ul>
    <h2>Perfiles públicos en {data.name}</h2>
    <DirectoryGrid profiles={profiles} emptyTitle={`Todavía no hay perfiles públicos en ${data.name}`} emptyText="Sé la primera persona en crear tu página personal en este distrito. Solo se muestran perfiles aprobados con fotos revisadas." emptyCta="/registro" />
    <p>Antes de reunirte, conversa lo suficiente para comprobar que la otra persona es coherente con su perfil. CitaFuego prohíbe menores, suplantación, fraude, acoso y pago por encuentros.</p>
    <p><Link href="/safety">Centro de seguridad</Link> · <Link href="/community-guidelines">Normas de la comunidad</Link> · <Link href="/registro">Crear una cuenta</Link></p>
  </main>;
}
