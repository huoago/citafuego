import type { Metadata } from 'next';
import Link from 'next/link';
import { LIMA_DISTRICTS } from '@/lib/seo-content';
import { publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';
import { getPublicProfilesPage } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';

export const dynamic='force-dynamic';

export const metadata:Metadata=publicMetadata({
  title:'Perfiles personales en Lima — descubre personas en CitaFuego',
  description:'Explora perfiles personales públicos por distrito de Lima: fotos, intereses y estilos de vida. Crea tu página personal gratis.',
  path:'/lima',
});

export default async function LimaPage(){
  const profiles=await getPublicProfilesPage({city:'Lima',sort:'recommended',limit:24});
  return <main className="legalPage">
    <p className="eyebrow">Lima, Perú</p>
    <h1>Perfiles personales en Lima</h1>
    <p>CitaFuego está enfocado inicialmente en Lima. Explora perfiles personales por distrito, conoce personas por intereses y crea tu propia página con fotos revisadas y privacidad controlada.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link><GoogleContinueLink/></div>
    <h2>Perfiles públicos en Lima</h2>
    <DirectoryGrid profiles={profiles} emptyTitle="Todavía no hay perfiles públicos en Lima" emptyText="Sé la primera persona en crear tu página personal. Los perfiles aparecen después de pasar la revisión de fotos y contenido." emptyCta="/registro" />
    <h2>Distritos</h2>
    <ul>{LIMA_DISTRICTS.map((district)=><li key={district.slug}><Link href={`/lima/${district.slug}`}>Perfiles en {district.name}</Link></li>)}</ul>
    <h2>Antes de conocer a alguien</h2>
    <p>Consulta nuestras <Link href="/community-guidelines">normas de la comunidad</Link>, el <Link href="/safety">centro de seguridad</Link> y las <Link href="/guias/seguridad-en-citas-online">guías de seguridad</Link>.</p>
  </main>;
}
