import Link from 'next/link';

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recomendado' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'updated', label: 'Actualizados' },
  { value: 'verified', label: 'Verificados' },
] as const;

export function DirectoryFilters({ basePath, current }: { basePath: string; current: { query?: string; city?: string; sort?: string; verified?: boolean } }) {
  return (
    <form className="directoryFilters" action={basePath} method="get" data-directory-filters>
      <input type="search" name="q" defaultValue={current.query ?? ''} placeholder="Buscar por nombre, distrito o descripción" aria-label="Buscar perfiles" />
      {current.city ? <input type="hidden" name="ciudad" value={current.city} /> : null}
      <select name="orden" defaultValue={current.sort ?? 'recommended'} aria-label="Ordenar">
        {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <label className="directoryFilterCheck"><input type="checkbox" name="verificado" value="1" defaultChecked={Boolean(current.verified)} /> Solo verificados</label>
      <button type="submit" className="ctaButton">Filtrar</button>
      <Link className="directoryFilterClear" href={basePath}>Limpiar</Link>
    </form>
  );
}
