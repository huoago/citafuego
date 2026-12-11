export type TrackPoint = { lat: number; lon: number; time?: number };
type XY = { x: number; y: number };

const earthRadius = 6_371_008.8;
const radians = Math.PI / 180;
const longitudeDelta = (delta: number) => ((delta + 540) % 360) - 180;
export const MAX_TRACK_POINTS = 20_000;
export const CLOSURE_METRES = 65;
export const MIN_RUN_METRES = 350;
const MIN_AREA = 1_500;

export function validPoint(point: TrackPoint) {
  return Number.isFinite(point.lat) && Math.abs(point.lat) <= 90 &&
    Number.isFinite(point.lon) && Math.abs(point.lon) <= 180;
}

export function distanceBetween(a: TrackPoint, b: TrackPoint) {
  const h = Math.sin((b.lat - a.lat) * radians / 2) ** 2 +
    Math.cos(a.lat * radians) * Math.cos(b.lat * radians) *
    Math.sin(longitudeDelta(b.lon - a.lon) * radians / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function projectTrack(points: TrackPoint[]): XY[] {
  if (!points.length) return [];
  const origin = points[0];
  let longitude = 0;
  return points.map((point, index) => {
    if (index) longitude += longitudeDelta(point.lon - points[index - 1].lon);
    return {
      x: longitude * radians * earthRadius * Math.cos(origin.lat * radians),
      y: (point.lat - origin.lat) * radians * earthRadius,
    };
  });
}

const cross = (a: XY, b: XY, c: XY) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

function crosses(a: XY, b: XY, c: XY, d: XY) {
  if (Math.max(a.x, b.x) < Math.min(c.x, d.x) || Math.max(c.x, d.x) < Math.min(a.x, b.x) ||
      Math.max(a.y, b.y) < Math.min(c.y, d.y) || Math.max(c.y, d.y) < Math.min(a.y, b.y)) return false;
  return cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0;
}

export function inspectTrack(points: TrackPoint[], interrupted = false) {
  let distance = 0;
  let largestGap = 0;
  for (let index = 1; index < points.length; index++) {
    const step = distanceBetween(points[index - 1], points[index]);
    distance += step;
    largestGap = Math.max(largestGap, step);
  }
  const gap = points.length > 1 ? distanceBetween(points[0], points.at(-1)!) : null;
  const base = { distance, gap, area: 0 };
  if (points.length < 4 || distance < MIN_RUN_METRES) return { ...base, issue: 'short' as const };
  if (interrupted || largestGap > 450) return { ...base, issue: 'signal' as const };
  if (gap === null || gap > CLOSURE_METRES) return { ...base, issue: 'open' as const };

  const projected = projectTrack(points);
  const ring: XY[] = [];
  for (const point of projected) {
    const last = ring.at(-1);
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= 3) ring.push(point);
  }
  const end = ring.at(-1)!;
  if (Math.hypot(end.x, end.y) <= 3) ring.pop();
  // Keep the intersection check bounded for long GPS recordings.
  const stride = Math.max(1, Math.ceil(ring.length / 1200));
  const simplified = ring.filter((_, index) => index % stride === 0 || index === ring.length - 1);
  let area = 0;
  for (let i = 0; i < simplified.length; i++) {
    const start = simplified[i];
    const finish = simplified[(i + 1) % simplified.length];
    area += start.x * finish.y - start.y * finish.x;
    for (let j = i + 2; j < simplified.length; j++) {
      if (i === 0 && j === simplified.length - 1) continue;
      if (crosses(start, finish, simplified[j], simplified[(j + 1) % simplified.length])) {
        return { ...base, issue: 'crossing' as const };
      }
    }
  }
  area = Math.abs(area) / 2;
  return area >= MIN_AREA ? { ...base, area, issue: null } : { ...base, issue: 'narrow' as const };
}

export function parseTrackFile(xml: string) {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror') || document.documentElement.localName !== 'gpx') {
    throw new Error('El archivo debe ser un GPX válido.');
  }
  const tracks = Array.from(document.getElementsByTagNameNS('*', 'trkseg'))
    .map(segment => Array.from(segment.getElementsByTagNameNS('*', 'trkpt')))
    .filter(segment => segment.length > 0);
  if (tracks.length !== 1) throw new Error('El GPX debe contener una sola pista continua.');
  if (tracks[0].length < 2 || tracks[0].length > MAX_TRACK_POINTS) {
    throw new Error('La pista debe tener entre 2 y 20 000 puntos.');
  }
  return tracks[0].map(element => {
    const lat = element.getAttribute('lat');
    const lon = element.getAttribute('lon');
    const time = Date.parse(element.getElementsByTagNameNS('*', 'time')[0]?.textContent ?? '');
    const point = { lat: Number(lat), lon: Number(lon), time: Number.isFinite(time) ? time : undefined };
    if (!lat?.trim() || !lon?.trim() || !validPoint(point)) throw new Error('La pista contiene coordenadas no válidas.');
    return point;
  });
}
