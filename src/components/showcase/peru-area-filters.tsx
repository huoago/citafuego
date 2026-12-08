'use client';

import { useState, useSyncExternalStore } from 'react';
import { areaLabel, peruDepartments, peruDirectoryArea } from '@/lib/peru-regions';

const subscribeToHydration = () => () => {};
const interactive = () => true;
const serverSnapshot = () => false;

export function PeruAreaFilters({ department, province, district, profile = false, required = false }: {
  department?: string; province?: string; district?: string; profile?: boolean; required?: boolean;
}) {
  const hydrated = useSyncExternalStore(subscribeToHydration, interactive, serverSnapshot);
  const [codes, setCodes] = useState(() => {
    const area = peruDirectoryArea(department, province, district);
    return { department: area.department?.code ?? '', province: area.province?.code ?? '', district: area.district?.[0] ?? '' };
  });
  const area = peruDirectoryArea(codes.department, codes.province, codes.district);

  return <>
    <select name="departamento" aria-label="Departamento" value={codes.department} disabled={!hydrated} required={required}
      onChange={event => setCodes({ department: event.target.value, province: '', district: '' })}>
      <option value="">{profile ? 'Selecciona un departamento' : 'Todos los departamentos'}</option>
      {peruDepartments.map(entry => <option key={entry.code} value={entry.code}>{areaLabel(entry.name)}</option>)}
    </select>
    <select name="provincia" aria-label="Provincia" value={codes.province} disabled={!hydrated || !area.department} required={required || Boolean(area.department)}
      onChange={event => setCodes({ ...codes, province: event.target.value, district: '' })}>
      <option value="">Selecciona una provincia</option>
      {area.department?.provinces.map(entry => <option key={entry.code} value={entry.code}>{areaLabel(entry.name)}</option>)}
    </select>
    <select name="ubigeo" aria-label="Distrito INEI" value={codes.district} disabled={!hydrated || !area.province}
      onChange={event => setCodes({ ...codes, district: event.target.value })}>
      <option value="">{profile ? 'Sin indicar distrito' : 'Todos los distritos de la provincia'}</option>
      {area.province?.districts.map(([code, name]) => <option key={code} value={code}>{areaLabel(name)}</option>)}
    </select>
  </>;
}
