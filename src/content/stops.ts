/**
 * DESIGN DATA for every place in the city: where the camera goes, what can be operated, where the car is put, the map.
 * No academic text lives here. The four exhibits' writing comes from exhibits.ts; landmarks (landmarks.ts) have none.
 *
 * Place ids are internal names from earlier versions of the project:
 *   spectacle = Chilo's · global-game = soccer stadium · build-body = Kroc Gym · who-protects = Title IX Court ·
 *   surface = football stadium · clubhouse = The Clubhouse · attention = Social Media Block · ratings = Tech Block ·
 *   person = Humanity Park
 */
import { PLACE_IDS, type PlaceId, type VisitState } from '../state/model';
import { EXHIBITS, type Exhibit } from './exhibits';
import { LANDMARKS } from './landmarks';
import { DRAFTS, written } from './placeholders';
import type { LineId } from './syllabus';
import type { Shot } from '../world/tourCam';

export type StopId = PlaceId;

export interface TourStop {
  id: StopId;
  /** the exhibit's number (1–4), or 0 for a landmark */
  n: number;
  /** the exhibit this place hosts, if any */
  exhibit?: Exhibit;
  place: string;
  lines: LineId[];
  /** the arrival shot */
  shot: Shot;
  drive: { x: number; z: number; heading: number };
  map: { x: number; y: number; side: 'l' | 'r' | 't' | 'b' };
}

const LIVE = EXHIBITS.filter((e) => e.enabled);
export const exhibitAt = (id: StopId): Exhibit | undefined => LIVE.find((e) => e.place === id);
export const isExhibit = (id: StopId) => !!exhibitAt(id);
const landmarkAt = (id: StopId) => LANDMARKS.find((l) => l.place === id);
export const titleOf = (id: StopId) => exhibitAt(id)?.exhibitTitle ?? landmarkAt(id)?.name ?? id;
export const subtitleOf = (id: StopId) => exhibitAt(id)?.venue ?? landmarkAt(id)?.kind ?? '';
export const labelOf = (id: StopId) => exhibitAt(id)?.shortLabel || titleOf(id);
/** the venue's name for an exhibit, the place's own name for a landmark */
export const nameOf = (id: StopId) => exhibitAt(id)?.venue ?? landmarkAt(id)?.name ?? id;

/** The whole city, for the presentation's introduction. */
export const OVERVIEW: Shot = { p: [-98, 64, 122], t: [8, 0, -6], fov: 46, tall: { p: [-72, 86, 108], t: [4, 0, -4], fov: 48 } };

const S: Omit<TourStop, 'n'>[] = [
  {
    id: 'spectacle',
    place: 'Chilo’s Square',
    lines: ['play', 'media'],
    shot: { p: [-16, 4.6, 27], t: [0, 8.6, -6], fov: 52, tall: { p: [-11, 5, 29], t: [-1, 10, -6], fov: 50 } },
    drive: { x: -6.5, z: 11, heading: Math.PI },
    map: { x: 470, y: 312, side: 'b' },
  },
  {
    id: 'global-game',
    place: 'Suni Square',
    lines: ['power', 'labor', 'play', 'media'],
    shot: { p: [41, 15, 24], t: [71, 7, 62], fov: 50, tall: { p: [47, 22, 26], t: [70, 6, 60], fov: 50 } },
    drive: { x: 62, z: 36.5, heading: 1.6 },
    map: { x: 808, y: 540, side: 'r' },
  },
  {
    id: 'build-body',
    place: 'Biles Way',
    lines: ['power', 'labor'],
    shot: { p: [47, 3.4, -26], t: [64, 7.8, -50], fov: 48, tall: { p: [60, 3.4, -24], t: [62, 8, -46], fov: 46 } },
    drive: { x: 62, z: -36.5, heading: Math.PI },
    map: { x: 735, y: 150, side: 'r' },
  },
  {
    id: 'who-protects',
    place: 'Title IX Court',
    lines: ['body', 'play'],
    shot: { p: [-64, 7.8, 8.6], t: [-74.4, 2.6, -10], fov: 54, tall: { p: [-64.4, 11, 9.4], t: [-72.6, 2, -6], fov: 54 } },
    drive: { x: -72, z: -29, heading: Math.PI },
    map: { x: 215, y: 300, side: 'b' },
  },
  {
    id: 'surface',
    place: 'Labor Lane',
    lines: ['labor', 'power', 'body'],
    shot: { p: [30.5, 12, -27], t: [62, 6.5, -8], fov: 50, tall: { p: [34, 17, -28], t: [64, 6, -8], fov: 50 } },
    drive: { x: 37.6, z: -7.6, heading: 0 },
    map: { x: 808, y: 300, side: 'r' },
  },
  {
    id: 'clubhouse',
    place: 'Play Boulevard',
    lines: ['power', 'media'],
    shot: { p: [92, 3.4, 38], t: [73, 6.2, 21], fov: 50, tall: { p: [86, 3.6, 40], t: [74, 6, 21], fov: 52 } },
    drive: { x: 80, z: 29.4, heading: -Math.PI / 2 },
    map: { x: 808, y: 420, side: 'l' },
  },
  {
    id: 'ratings',
    place: 'Tech Block',
    lines: ['media', 'body'],
    shot: { p: [28, 5.4, -39.6], t: [13, 7.6, -50], fov: 52, tall: { p: [29, 6, -38.6], t: [13, 8.6, -49.5], fov: 52 } },
    drive: { x: 18, z: -36.5, heading: 1.6 },
    map: { x: 520, y: 150, side: 'l' },
  },
  {
    id: 'attention',
    place: 'Sports Media District',
    lines: ['media'],
    shot: { p: [4.8, 5.8, 38.8], t: [-4.8, 10.2, 50], fov: 54, tall: { p: [6, 6, 37], t: [-5, 10.5, 49], fov: 50 } },
    drive: { x: 0, z: 37, heading: 0 },
    map: { x: 520, y: 520, side: 'b' },
  },
  {
    id: 'person',
    place: 'Humanity Park',
    lines: ['power', 'play'],
    shot: { p: [-60.5, 5.4, 80.5], t: [-70.6, 3.4, 75], fov: 46, tall: { p: [-61, 6, 79.5], t: [-70.4, 4.2, 75.3], fov: 46 } },
    drive: { x: -64, z: 66.3, heading: -0.6 },
    map: { x: 215, y: 545, side: 'r' },
  },
];

const num = (id: StopId) => LIVE.findIndex((e) => e.place === id) + 1;
/** Every place in the city, exhibit or landmark, in the order of the old exhibit list. */
export const PLACES: TourStop[] = PLACE_IDS.map((id) => ({ ...S.find((s) => s.id === id)!, n: num(id), exhibit: exhibitAt(id) }));
export const stopById = (id: StopId) => PLACES.find((s) => s.id === id)!;
/** The exhibits in Presentation Mode, in the author's order. */
export const STOPS: TourStop[] = LIVE.filter((e) => e.inPresentation).map((e) => stopById(e.place));
export const EXHIBIT_TOTAL = LIVE.length;
/** the place ids that host an exhibit */
export const EXHIBIT_PLACES: StopId[] = LIVE.map((e) => e.place);
export const LANDMARK_PLACES: StopId[] = PLACE_IDS.filter((id) => !isExhibit(id));

export const visitedCount = (s: VisitState) => EXHIBIT_PLACES.filter((id) => s.entered[id]).length;

export function nearestStop(x: number, z: number, among: TourStop[] = PLACES): StopId {
  return among.reduce((a, b) => (Math.hypot(b.drive.x - x, b.drive.z - z) < Math.hypot(a.drive.x - x, a.drive.z - z) - 0.01 ? b : a)).id;
}
/** the nearest exhibit */
export const nearestExhibit = (x: number, z: number) => nearestStop(x, z, STOPS);

export const showSources = (e: Exhibit) => e.sources.length > 0 || (DRAFTS && written(e.sourcesDraft));
