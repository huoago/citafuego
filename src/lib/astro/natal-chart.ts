import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MakeTime, SiderealTime, SunPosition, e_tilt } from 'astronomy-engine';
import { birthTimes, type BirthInput } from './birth-input.ts';

const radians = Math.PI / 180;
const normalize = (angle: number) => (angle % 360 + 360) % 360;
const zodiac = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'];
const glyphs = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const planets = [
  [Body.Mercury, 'Mercurio'], [Body.Venus, 'Venus'], [Body.Mars, 'Marte'], [Body.Jupiter, 'Júpiter'],
  [Body.Saturn, 'Saturno'], [Body.Uranus, 'Urano'], [Body.Neptune, 'Neptuno'], [Body.Pluto, 'Plutón'],
] as const;
const aspectTypes = [
  [0, 8, 'Conjunción'], [60, 5, 'Sextil'], [90, 6, 'Cuadratura'], [120, 6, 'Trígono'], [180, 8, 'Oposición'],
] as const;
const signThemes = [
  'iniciativa', 'constancia', 'curiosidad', 'cuidado', 'expresión creativa', 'atención al detalle',
  'equilibrio y reciprocidad', 'profundidad', 'exploración', 'estructura', 'independencia e ideas colectivas', 'imaginación',
];

export const chartZodiac = zodiac.map((name, index) => ({ name, glyph: glyphs[index] }));

function zodiacPosition(raw: number) {
  const longitude = normalize(raw);
  const signIndex = Math.floor(longitude / 30);
  const minutes = Math.floor((longitude % 30) * 60);
  return { longitude, sign: zodiac[signIndex], signIndex, degrees: `${Math.floor(minutes / 60)}° ${String(minutes % 60).padStart(2, '0')}′` };
}

export function calculateNatalChart(input: BirthInput & { latitude: number; longitude: number }) {
  if (!input.time) throw new Error('Ingresa tu hora de nacimiento.');
  if (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 89.9 || !Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180) {
    throw new Error('Usa una latitud entre -89,9° y 89,9°, y una longitud entre -180° y 180°.');
  }
  const { instant } = birthTimes(input);
  const sidereal = normalize(SiderealTime(instant) * 15 + input.longitude) * radians;
  const latitude = input.latitude * radians;
  const tilt = e_tilt(MakeTime(instant)).tobl * radians;
  // Intersect the ecliptic with the horizon, then select its eastern endpoint.
  const normalX = Math.cos(latitude) * Math.cos(sidereal);
  const normalY = Math.cos(latitude) * Math.sin(sidereal) * Math.cos(tilt) + Math.sin(latitude) * Math.sin(tilt);
  if (Math.hypot(normalX, normalY) < 1e-8) throw new Error('El ascendente no se puede determinar para este lugar y hora.');
  const intersection = Math.atan2(-normalX, normalY);
  const east = -Math.sin(sidereal) * Math.cos(intersection) + Math.cos(sidereal) * Math.cos(tilt) * Math.sin(intersection);
  const ascendant = zodiacPosition(intersection / radians + (east < 0 ? 180 : 0));
  const positions = [
    { name: 'Sol', ...zodiacPosition(SunPosition(instant).elon) },
    { name: 'Luna', ...zodiacPosition(EclipticGeoMoon(instant).lon) },
    ...planets.map(([body, name]) => ({ name, ...zodiacPosition(Ecliptic(GeoVector(body, instant, true)).elon) })),
  ].map(position => ({ ...position, house: (position.signIndex - ascendant.signIndex + 12) % 12 + 1 }));
  const aspects = positions.flatMap((first, index) => positions.slice(index + 1).flatMap(second => {
    const difference = Math.abs(first.longitude - second.longitude);
    const separation = Math.min(difference, 360 - difference);
    return aspectTypes.filter(([angle, orb]) => Math.abs(separation - angle) <= orb)
      .map(([angle, , name]) => ({ first: first.name, second: second.name, name, orb: Math.abs(separation - angle) }));
  })).sort((a, b) => a.orb - b.orb);
  const themes = [
    { title: 'Sol y expresión', description: `El Sol en ${positions[0].sign} se vincula simbólicamente con ${signThemes[positions[0].signIndex]}. ¿En qué actividad eliges mostrar esa parte de ti?` },
    { title: 'Luna y hábitos', description: `La Luna en ${positions[1].sign} propone reflexionar sobre ${signThemes[positions[1].signIndex]}. ¿Qué hábito te ayuda a recuperar el equilibrio?` },
    { title: 'Ascendente y primeras impresiones', description: `El ascendente en ${ascendant.sign} pone el foco en ${signThemes[ascendant.signIndex]}. ¿Cómo te presentas cuando llegas a un entorno nuevo?` },
  ];
  return { positions, ascendant, aspects, themes };
}
