import { NextGlobalSolarEclipse, NextLunarEclipse, NextMoonQuarter, SearchGlobalSolarEclipse,
  SearchLunarEclipse, SearchMoonQuarter, SearchSunLongitude, Seasons, SunPosition } from 'astronomy-engine';

const moonNames = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];
const eclipseTypes: Record<string, string> = { total: 'total', partial: 'parcial', annular: 'anular', penumbral: 'penumbral' };
export const timeUTC = (date: Date) => `${date.toISOString().replace('T', ' ').slice(0, 16)} UTC`;

export function skyCalendar(year: number) {
  if (!Number.isInteger(year) || year < 1901 || year > 2099) throw new Error('Elige un año entero entre 1901 y 2099.');
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));
  const events: { group: 'moon' | 'seasons' | 'eclipses'; title: string; date: Date }[] = [];
  for (let moon = SearchMoonQuarter(start); moon.time.date < end; moon = NextMoonQuarter(moon)) {
    events.push({ group: 'moon', title: moonNames[moon.quarter], date: moon.time.date });
  }
  const seasons = Seasons(year);
  events.push({ group: 'seasons', title: 'Equinoccio de marzo', date: seasons.mar_equinox.date },
    { group: 'seasons', title: 'Solsticio de junio', date: seasons.jun_solstice.date },
    { group: 'seasons', title: 'Equinoccio de septiembre', date: seasons.sep_equinox.date },
    { group: 'seasons', title: 'Solsticio de diciembre', date: seasons.dec_solstice.date });
  for (let eclipse = SearchLunarEclipse(start); eclipse.peak.date < end; eclipse = NextLunarEclipse(eclipse.peak)) {
    events.push({ group: 'eclipses', title: `Eclipse lunar ${eclipseTypes[eclipse.kind]}`, date: eclipse.peak.date });
  }
  for (let eclipse = SearchGlobalSolarEclipse(start); eclipse.peak.date < end; eclipse = NextGlobalSolarEclipse(eclipse.peak)) {
    events.push({ group: 'eclipses', title: `Eclipse solar ${eclipseTypes[eclipse.kind]}`, date: eclipse.peak.date });
  }
  return events.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function solarReturn(year: number, birthInstant: Date) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const natalLongitude = SunPosition(birthInstant).elon;
  const day = 86_400_000;
  // The search uses signed angular differences, so bracket in short arcs.
  for (let from = start; from < end; from += 28 * day) {
    const found = SearchSunLongitude(natalLongitude, new Date(from), 29);
    if (found && found.date.getTime() >= start && found.date.getTime() < end) return found.date;
  }
  return null;
}
