import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { PeruAreaFilters } from '@/components/showcase/peru-area-filters';

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recomendado' },
  { value: 'popular', label: 'Populares' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'updated', label: 'Actualizados' },
  { value: 'verified', label: 'Verificados' },
] as const;

export function DirectoryFilters({ basePath, current }: { basePath: string; current: { query?: string; city?: string; district?: string; departmentCode?: string; provinceCode?: string; districtCode?: string; sort?: string; verified?: boolean; ageMin?: string; ageMax?: string; language?: string; hasVideo?: boolean } }) {
  return (
    <form className="directoryFilters" action={basePath} method="get" data-directory-filters>
      <input type="search" name="q" defaultValue={current.query ?? ''} placeholder="Buscar por nombre, distrito o descripción" aria-label="Buscar perfiles" />
      {basePath === '/explorar' ? <>
        <PeruAreaFilters key={[current.departmentCode,current.provinceCode,current.districtCode].join('-')}
          department={current.departmentCode} province={current.provinceCode} district={current.districtCode}/>
        {(current.city || current.district) && !current.provinceCode ? <>
          <input name="ciudad" defaultValue={current.city ?? ''} maxLength={80} placeholder="Ciudad" aria-label="Ciudad" />
          <input name="distrito" defaultValue={current.district ?? ''} maxLength={80} placeholder="Distrito" aria-label="Distrito" />
        </> : null}
      </> : current.city ? <input type="hidden" name="ciudad" value={current.city} /> : null}
      <input type="number" name="edad_min" min="18" max="99" defaultValue={current.ageMin ?? ''} placeholder="Edad mín." aria-label="Edad mínima" />
      <input type="number" name="edad_max" min="18" max="99" defaultValue={current.ageMax ?? ''} placeholder="Edad máx." aria-label="Edad máxima" />
      <input type="text" name="idioma" defaultValue={current.language ?? ''} placeholder="Idioma (es, en…)" aria-label="Idioma" />
      <select name="orden" defaultValue={current.sort ?? 'recommended'} aria-label="Ordenar">
        {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <label className="directoryFilterCheck"><input type="checkbox" name="verificado" value="1" defaultChecked={Boolean(current.verified)} /> Solo verificados</label>
      <label className="directoryFilterCheck"><input type="checkbox" name="con_video" value="1" defaultChecked={Boolean(current.hasVideo)} /> Con video</label>
      <button type="submit" className="ctaButton"><InterfaceIcon name="search"/> Filtrar</button>
      <Link className="directoryFilterClear" href={basePath}>Limpiar</Link>
    </form>
  );
}
