import Link from 'next/link';
import { cityBySlug, districtSlug } from '@/lib/cities';
import { getPublicProfilesPage } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';

export async function CityDistrictPage({ citySlug, distrito }: { citySlug: string; distrito: string }) {
  const city = cityBySlug(citySlug);
  if (!city) return null;
  const district = city.districts.find((item) => districtSlug(item) === distrito);
  if (!district) return null;
  const profiles = await getPublicProfilesPage({ city: city.name, district, sort: 'recommended', limit: 24 });
  return <main className="legalPage">
    <p className="eyebrow">{city.name}, Perú</p>
    <h1>Perfiles personales en {district}</h1>
    <p>Perfiles públicos de {district}, {city.name}. Solo se muestran páginas aprobadas con fotos revisadas.</p>
    <DirectoryGrid profiles={profiles} emptyTitle={`Todavía no hay perfiles públicos en ${district}`} emptyText="Sé la primera persona en crear tu página personal en esta zona." emptyCta="/registro" />
    <p><Link href={`/${city.slug}`}>Volver a {city.name}</Link> · <Link href="/explorar">Explorar todo Perú</Link> · <Link href="/registro">Crear mi perfil</Link></p>
  </main>;
}
