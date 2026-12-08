import ubigeo from './peru-ubigeo.json' with { type: 'json' };
import { CITIES, districtSlug } from './cities.ts';

// INEI geographic lookup published 2025-09-17. Codes identify public administrative areas.
// https://www.datosabiertos.gob.pe/sites/default/files/Lista_Ubigeos_INEI.csv
export const peruDepartments = ubigeo;

export function areaLabel(name: string) {
  return name.toLocaleLowerCase('es-PE').replace(/(^|[ -])\p{L}/gu, part => part.toLocaleUpperCase('es-PE'));
}

export function peruDirectoryArea(departmentCode?: string, provinceCode?: string, districtCode?: string) {
  const department = peruDepartments.find(entry => entry.code === departmentCode);
  const province = department?.provinces.find(entry => entry.code === provinceCode);
  const district = province?.districts.find(entry => entry[0] === districtCode);
  const city = province && areaLabel(province.name);
  const catalogCity = city ? CITIES.find(entry => entry.slug === districtSlug(city)) : undefined;
  const districtName = district && areaLabel(district[1]);
  const catalogDistrict = districtName && catalogCity?.districts.find(name => {
    const key = districtSlug(name);
    const official = districtSlug(districtName);
    return key === official || key === official + '-cercado' || key === official + '-' + catalogCity.slug;
  });
  return { department, province, district, city, districtName: catalogDistrict || districtName };
}

export function peruAreaFromForm(form: FormData) {
  const department = String(form.get('departamento') ?? '');
  const province = String(form.get('provincia') ?? '');
  const district = String(form.get('ubigeo') ?? '');
  return department || province || district ? { department, province, district } : undefined;
}
