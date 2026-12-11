import { CLOSURE_METRES, distanceBetween, inspectTrack, type TrackPoint } from './running-territory.ts';

export type Movement = 'walk' | 'run' | 'ride';
export type Sample = Required<TrackPoint> & { accuracy: number };
export type Bounds = { south: number; west: number; north: number; east: number };
export type Territory = {
  id: string; name: string; color: string; mode: Movement; speed: number;
  area: number; protectedUntil: string; mine: boolean;
  shape: { type: 'Polygon'; coordinates: [number, number][][] };
};

export const TERRITORY_COLORS = ['#ff6b35', '#4584ee', '#11856b', '#9459da', '#da526b', '#bd8c19'];
export const MOVEMENT_LABELS = {walk:'Caminata', run:'Carrera', ride:'Ciclismo'} as const;
export const MAX_SAMPLES = 4800;

export function movementAt(kmh: number): Movement {
  if (kmh < 7) return 'walk';
  if (kmh < 16) return 'run';
  return 'ride';
}

export function evaluateActivity(samples: Sample[]) {
  const points: Sample[] = [];
  let metres = 0, moving = 0, gapDetected = false;
  const windows: {seconds: number; speed: number}[] = [];
  const metrics = () => {
    const speed = moving ? metres * 3.6 / moving : 0;
    let covered = 0;
    const ordered = [...windows].sort((a, b) => a.speed - b.speed);
    const median = ordered.find(window => (covered += window.seconds) >= moving / 2)?.speed ?? 0;
    return { speed, mode: movementAt(median), distance: metres, moving: Math.round(moving) };
  };
  for (const sample of samples) {
    if (sample.accuracy > 35) continue;
    const previous = points.at(-1);
    if (!previous) { points.push(sample); continue; }
    const seconds = (sample.time - previous.time) / 1000;
    if (seconds <= 0) continue;
    const length = distanceBetween(previous, sample);
    if (length < 7) continue;
    const speed = length * 3.6 / seconds;
    if (seconds > 90 || speed > 65) {
      gapDetected = true;
      points.push(sample);
      continue;
    }
    if (speed < 1.5) {
      // A substantial displacement over a long pause cannot certify the moving interval.
      if (length > 35) gapDetected = true;
      continue;
    }
    if (seconds < 3) continue;
    windows.push({seconds, speed});
    metres += length;
    moving += seconds;
    points.push(sample);
  }
  const stats = metrics();
  const circuit = inspectTrack(points, gapDetected);
  const ready = points.length >= 9 && stats.moving >= 40 && !circuit.issue && stats.speed >= 2;
  const coordinates: [number,number][] = [];
  if (ready) {
    const ring = points.map(point => [point.lon, point.lat] as [number,number]);
    const first = ring[0], last = ring.at(-1)!;
    if (first[0] === last[0] && first[1] === last[1]) ring.pop();
    // Pick a geometric origin so the polygon does not encode the GPS start.
    let anchor = 0;
    for (let index = 1; index < ring.length; index++) {
      const [lon, lat] = ring[index];
      const [west, south] = ring[anchor];
      if (lon < west || (lon === west && lat < south)) anchor = index;
    }
    coordinates.push(...ring.slice(anchor), ...ring.slice(0, anchor), ring[anchor]);
  }
  return { ...stats, ready, circuit, coordinates, points: points.length, closure: CLOSURE_METRES };
}
