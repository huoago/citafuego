import type { Metadata } from 'next';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { getPublicProfilesPage,getDirectoryAvailability } from '@/lib/showcase/server';
import { DirectoryGrid } from '@/components/showcase/directory-grid';
import { DirectoryFilters } from '@/components/showcase/directory-filters';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';
import { InteriorIntro } from '@/components/public/interior-intro';
import { peruDirectoryArea } from '@/lib/peru-regions';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = publicMetadata({
  title:'Explorar perfiles personales en Perú',
  description:'Descubre perfiles personales públicos en Lima y Perú: fotos, intereses y estilos de vida. Crea tu página personal gratis en CitaFuego.',
  path:'/explorar',
});

export default async function ExplorarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = typeof params.q === 'string' && params.q.trim() ? params.q.trim() : undefined;
  const area = peruDirectoryArea(
    typeof params.departamento === 'string' ? params.departamento : undefined,
    typeof params.provincia === 'string' ? params.provincia : undefined,
    typeof params.ubigeo === 'string' ? params.ubigeo : undefined,
  );
  const city = typeof params.ciudad === 'string' && params.ciudad.trim() ? params.ciudad.trim() : undefined;
  const district = typeof params.distrito === 'string' && params.distrito.trim() ? params.distrito.trim() : undefined;
  const sort = typeof params.orden === 'string' ? params.orden : undefined;
  const verified = params.verificado === '1';
  const hasVideo = params.con_video === '1';
  const ageMin = typeof params.edad_min === 'string' && params.edad_min.trim() ? params.edad_min.trim() : undefined;
  const ageMax = typeof params.edad_max === 'string' && params.edad_max.trim() ? params.edad_max.trim() : undefined;
  const language = typeof params.idioma === 'string' && params.idioma.trim() ? params.idioma.trim() : undefined;
  const allowed = await hasAgeDeclaration();
  const availability = await getDirectoryAvailability();
  const profiles = await getPublicProfilesPage({ query, city: area.city ?? city, district: area.province ? area.districtName : district, verified, sort, hasVideo, ageMin: ageMin ? Number(ageMin) : undefined, ageMax: ageMax ? Number(ageMax) : undefined, language, offset: 0, limit: 24 });

  return <main className="directoryPage">
    <InteriorIntro theme="studio" title="Descubre personas, historias y estilos de vida"
      description="Explora perfiles públicos publicados por sus titulares y revisados por CitaFuego."/>

    <DirectoryFilters basePath="/explorar" current={{ query, city, district, departmentCode: area.department?.code,
      provinceCode: area.province?.code, districtCode: area.district?.[0], sort, verified, hasVideo, ageMin, ageMax, language }} />

    {allowed && <div className="directoryCount" aria-live="polite">{profiles.length ? `${profiles.length} perfiles públicos mostrados` : 'Sin resultados para este filtro'}</div>}

    {availability === 'unavailable' ? (
      <div className="directoryEmpty" data-directory-unavailable>
        <h2>El directorio todavía no está disponible en producción</h2>
        <p>La base de datos de producción aún no tiene aplicadas las migraciones del directorio. No se muestran perfiles ficticios mientras tanto.</p>
      </div>
    ) : (
      <DirectoryGrid profiles={profiles} emptyTitle="No hay perfiles con estos filtros" emptyText="Prueba a limpiar los filtros o sé la primera persona en crear una página personal en esta zona." emptyCta="/registro" />
    )}

    <nav className="directoryLinks" aria-label="Navegación del directorio">
      <Link href="/ciudades">Ver todas las ciudades</Link>
      <Link href="/perfiles-destacados">Perfiles destacados</Link>
      <Link href="/lima">Perfiles en Lima</Link>
      <Link href="/boost">Promocionar mi perfil · S/6.99</Link>
    </nav>

    <section className="marketingCard">
      <h2>Crea tu página personal gratis</h2>
      <p>Publica tus fotos, intereses y estilo de vida. Tú decides qué se muestra y quién puede verlo.</p>
      <div className="marketingActions"><Link className="ctaButton" href="/registro">Crear mi perfil gratis</Link><GoogleContinueLink/></div>
    </section>
  </main>;
}
