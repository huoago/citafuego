import Link from 'next/link';
import { cityBySlug, districtSlug } from '@/lib/cities';
import { getPublicProfilesPage } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export async function CityDirectoryPage({ slug }: { slug: string }) {
  const city = cityBySlug(slug);
  if (!city) return null;
  const profiles = await getPublicProfilesPage({ city: city.name, sort: 'recommended', limit: 24 });
  return <main className="legalPage">
    <p className="eyebrow">{city.name}, Perú</p>
    <h1>Perfiles personales en {city.name}</h1>
    <p>Explora páginas personales públicas en {city.name}. Solo se muestran perfiles aprobados con fotos revisadas; las zonas sin perfiles muestran un estado vacío real.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link><GoogleContinueLink/><Link className="ghostButton" href="/explorar">Explorar todo Perú</Link></div>
    <h2>Perfiles públicos en {city.name}</h2>
    <DirectoryGrid profiles={profiles} emptyTitle={`Todavía no hay perfiles públicos en ${city.name}`} emptyText="Sé la primera persona en crear tu página personal en esta ciudad." emptyCta="/registro" />
    <h2>Zonas</h2>
    <ul>{city.districts.map((district)=><li key={district}><Link href={`/${city.slug}/${districtSlug(district)}`}>Perfiles en {district}</Link></li>)}</ul>
    <h2>Seguridad</h2>
    <p>Consulta el <Link href="/safety">centro de seguridad</Link> y las <Link href="/community-guidelines">normas de la comunidad</Link> antes de contactar a otra persona.</p>
  </main>;
}
