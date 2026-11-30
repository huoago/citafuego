import type { Metadata } from 'next';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { getPublicProfileCountsByCity } from '@/lib/showcase/server';
import { CITIES } from '@/lib/cities';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = publicMetadata({
  title: 'Perfiles personales por ciudad en Perú',
  description: 'Directorio de ciudades de CitaFuego: Lima, Callao, Arequipa, Cusco, Trujillo y más. Encuentra páginas personales por ciudad y distrito.',
  path: '/ciudades',
});

export default async function CiudadesPage() {
  const counts = await getPublicProfileCountsByCity();
  const countFor = (name: string) => counts.filter((entry) => entry.city.toLowerCase() === name.toLowerCase()).reduce((sum, entry) => sum + entry.count, 0);

  return <main className="directoryPage">
    <header className="directoryHeader">
      <p className="eyebrow">Ciudades · Perú</p>
      <h1>Perfiles personales por ciudad</h1>
      <p className="lead">Navega el directorio por ciudad y distrito. Los contadores se basan solo en perfiles públicos aprobados; las zonas sin perfiles muestran un estado vacío real.</p>
    </header>
    <ul className="cityGrid">
      {CITIES.map((city) => {
        const total = countFor(city.name);
        return (
          <li key={city.slug}>
            <Link className="cityCard" href={`/${city.slug}`}>
              <strong>{city.name}</strong>
              <span>{total > 0 ? `${total} perfil${total === 1 ? '' : 'es'} público${total === 1 ? '' : 's'}` : 'Aún sin perfiles públicos'}</span>
            </Link>
            {city.phase === 1 ? <em className="cityPhase">Fase 1</em> : null}
          </li>
        );
      })}
    </ul>
    <nav className="directoryLinks" aria-label="Navegación del directorio">
      <Link href="/explorar">Explorar todos los perfiles</Link>
      <Link href="/perfiles-destacados">Perfiles destacados</Link>
    </nav>
  </main>;
}
