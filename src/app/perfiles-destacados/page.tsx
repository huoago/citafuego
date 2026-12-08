import type { Metadata } from 'next';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { getPublicProfilesPage } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';
import { AgeDeclarationCard } from '@/components/showcase/age-declaration-card';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = publicMetadata({
  title: 'Perfiles destacados en Perú',
  description: 'Perfiles personales destacados y promocionados en CitaFuego: páginas verificadas con fotos aprobadas e intereses reales.',
  path: '/perfiles-destacados',
});

export default async function DestacadosPage() {
  const allowed = await hasAgeDeclaration();
  const profiles = await getPublicProfilesPage({ sort: 'recommended', limit: 24 });
  const boosted = profiles.filter((profile) => profile.isBoosted);
  const verified = profiles.filter((profile) => !profile.isBoosted && profile.verified);
  const rest = profiles.filter((profile) => !profile.isBoosted && !profile.verified);

  return <main className="directoryPage">
    <header className="directoryHeader">
      <p className="eyebrow">Destacados · CitaFuego</p>
      <h1>Perfiles destacados</h1>
      <p className="lead">Promocionados y verificados según datos reales de cada página personal. La insignia Destacado solo aparece mientras la promoción está activa.</p>
    </header>

    {!allowed ? <AgeDeclarationCard returnPath="/perfiles-destacados"/> : boosted.length ? <section className="directorySection"><h2>Promocionados ahora</h2><DirectoryGrid profiles={boosted}/></section> : <div className="directoryEmpty" data-directory-empty><h2>Todavía no hay perfiles promocionados</h2><p>Cuando un titular active su promoción de 7 días, su perfil aparecerá en esta sección.</p><Link className="ctaButton" href="/boost">Activar impulso por S/6.99</Link></div>}

    {verified.length ? <section className="directorySection"><h2>Perfiles verificados</h2><DirectoryGrid profiles={verified}/></section> : null}

    {rest.length ? <section className="directorySection"><h2>Recién actualizados</h2><DirectoryGrid profiles={rest}/></section> : null}

    <nav className="directoryLinks" aria-label="Navegación del directorio">
      <Link href="/explorar">Explorar todos los perfiles</Link>
      <Link href="/ciudades">Ver todas las ciudades</Link>
      <Link href="/boost">Promocionar mi perfil · S/6.99</Link>
    </nav>
  </main>;
}
