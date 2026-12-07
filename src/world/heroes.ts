/**
 * Which wall carries which hero mural. Pure data plus a function that finds each wall in the plan and
 * asks its building to leave that face windowless.
 */
import { buildingHeight, footprint, type Building, type Facing } from './layout';

/** A wall-sized painting: (x, z) is the centre of the wall face, y its lower edge above the kerb. */
export interface HeroWall {
  key: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  facing: Facing;
}
export type Face = 'front' | 'back' | 'left' | 'right';

/** `ids` are neighbouring buildings whose faces line up; `dir` is the way the wall looks. */
export const HERO_SPEC: { key: string; ids: string[]; dir: Facing; y0: number; y1: number; inset?: number }[] = [
  // Chilo's Square, the opening view
  { key: 'claiborne', ids: ['c-n-4', 'c-n-5'], dir: 's', y0: 1.2, y1: 24.4 },
  { key: 'ascend', ids: ['c-n-2'], dir: 's', y0: 11.2, y1: 25.6, inset: 0.2 },
  { key: 'never-just-sport', ids: ['c-n-1'], dir: 's', y0: 23.2, y1: 31.8, inset: 0.2 },
  { key: 'thesis', ids: ['c-w-2', 'c-w-3'], dir: 'e', y0: 5.2, y1: 19.2, inset: 0.15 },
  { key: 'asset', ids: ['e-s-0'], dir: 'w', y0: 5.0, y1: 25.2 },
  // Iverson Lane and the Title IX court
  { key: 'iverson', ids: ['n-s-0'], dir: 'w', y0: 5.0, y1: 19.2 },
  { key: 'clark', ids: ['w-e-0'], dir: 'n', y0: 1.1, y1: 19.0 },
  { key: 'pacquiao', ids: ['w-n-0'], dir: 'e', y0: 1.0, y1: 22.2 },
  { key: 'pacquiao-west', ids: ['w-n-0'], dir: 'w', y0: 5.0, y1: 22.2 },
  { key: 'ninth', ids: ['w-s-2'], dir: 'n', y0: 1.1, y1: 19.2, inset: 0.2 },
  { key: 'famous', ids: ['c-w-3'], dir: 's', y0: 5.0, y1: 22.2, inset: 0.2 },
  // Tech
  { key: 'data', ids: ['n-s-2'], dir: 'e', y0: 1.0, y1: 19.2 },
  { key: 'scan', ids: ['n-e-0'], dir: 's', y0: 1.0, y1: 25.0 },
  // Kroc Gym and recovery
  { key: 'biles', ids: ['ne-s-1'], dir: 'w', y0: 10.9, y1: 25.6, inset: 0.2 },
  { key: 'rest', ids: ['ne-s-1'], dir: 's', y0: 7.6, y1: 24.6, inset: 0.5 },
  { key: 'uniforms', ids: ['ne-w-0'], dir: 's', y0: 10.9, y1: 25.6, inset: 0.2 },
  // Social, activism and the stadium
  { key: 'obscured', ids: ['s-n-0'], dir: 'e', y0: 5.0, y1: 19.2 },
  { key: 'voice', ids: ['s-n-0'], dir: 'w', y0: 5.0, y1: 19.2 },
  { key: 'wall-31', ids: ['s-n-1'], dir: 'w', y0: 4.6, y1: 19 },
  { key: 'ticket', ids: ['s-n-2'], dir: 'e', y0: 4.8, y1: 16.1, inset: 0.2 },
  { key: 'community', ids: ['s-s-3'], dir: 'e', y0: 4.8, y1: 16.1, inset: 0.2 },
  { key: 'suni', ids: ['e-s-3'], dir: 's', y0: 7.6, y1: 19.2, inset: 0.4 },
  // the two party walls that rise above the Clubhouse roof
  { key: 'power-shirt', ids: ['e-s-1'], dir: 'e', y0: 11.2, y1: 25.4, inset: 0.6 },
  { key: 'power-green', ids: ['e-s-3'], dir: 'w', y0: 11.2, y1: 28.4, inset: 0.6 },
  // THE HAND ABOVE THE GAME: over Chilo's Square, twice round the court, over the tech block
  { key: 'power-hand-trophy', ids: ['c-w-1'], dir: 'e', y0: 11.8, y1: 25.4, inset: 0.3 },
  { key: 'power-hand-strings', ids: ['w-s-3'], dir: 'n', y0: 6.0, y1: 28.4, inset: 0.3 },
  { key: 'power-hand-mic', ids: ['w-e-0'], dir: 'w', y0: 4.6, y1: 22.0, inset: 0.3 },
  { key: 'power-hand-stadium', ids: ['n-n-2'], dir: 's', y0: 20.0, y1: 46.8, inset: 0.3 },
  // The Playground
  { key: 'play', ids: ['nw-n-4'], dir: 's', y0: 1.0, y1: 19.0 },
  { key: 'flight', ids: ['nw-w-2'], dir: 'e', y0: 1.0, y1: 27.5 },
];

const N: Record<Facing, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
/** the local face of a building that looks in a compass direction */
const FACE: Record<Facing, Record<Facing, Face>> = {
  s: { s: 'front', n: 'back', w: 'left', e: 'right' },
  n: { n: 'front', s: 'back', e: 'left', w: 'right' },
  e: { e: 'front', w: 'back', s: 'left', n: 'right' },
  w: { w: 'front', e: 'back', n: 'left', s: 'right' },
};

export function placeHeroes(buildings: Building[]): HeroWall[] {
  const out: HeroWall[] = [];
  for (const h of HERO_SPEC) {
    const bs = h.ids.map((id) => buildings.find((b) => b.id === id)).filter((b): b is Building => !!b);
    if (bs.length !== h.ids.length) continue;
    const [nx, nz] = N[h.dir];
    const s = nx || nz;
    let lo = Infinity;
    let hi = -Infinity;
    let plane = -Infinity;
    let top = Infinity;
    for (const b of bs) {
      const f = footprint(b);
      lo = Math.min(lo, nx ? f.z0 : f.x0);
      hi = Math.max(hi, nx ? f.z1 : f.x1);
      plane = Math.max(plane, s * (nx ? (s > 0 ? f.x1 : f.x0) : s > 0 ? f.z1 : f.z0));
      top = Math.min(top, buildingHeight(b) - 0.5);
      const face = FACE[b.facing][h.dir];
      b.blank = [...(b.blank ?? []), face];
      if (b.mural?.side === face) b.mural = undefined;
      if (b.ghost && b.ghost.side === face) b.ghost = undefined;
      if (face === 'front') {
        b.fireEscape = false;
        b.balconies = false;
      }
    }
    const inset = h.inset ?? 0.3;
    const mid = (lo + hi) / 2;
    const p = s * plane + s * 0.09;
    const y1 = Math.min(h.y1, top);
    out.push({ key: h.key, x: nx ? p : mid, z: nx ? mid : p, y: h.y0, w: hi - lo - inset * 2, h: y1 - h.y0, facing: h.dir });
  }
  // the two walls at the mouth of the Social Media lane face each other
  // every other exposed side wall becomes a canvas too
  const side: Record<Facing, { left: Facing; right: Facing }> = { s: { left: 'w', right: 'e' }, n: { left: 'e', right: 'w' }, e: { left: 's', right: 'n' }, w: { left: 'n', right: 's' } };
  let n = 0;
  for (const b of buildings) {
    if (b.backdrop || b.landmark || b.style === 'glass') continue;
    for (const k of ['left', 'right'] as const) {
      if (!b.sides?.[k] || b.blank?.includes(k)) continue;
      const dir = side[b.facing][k];
      const f = footprint(b);
      const [nx, nz] = N[dir];
      const w = (nx ? f.z1 - f.z0 : f.x1 - f.x0) - 0.8;
      const top = buildingHeight(b) - 0.8;
      const y0 = 4.4;
      if (w < 5 || top - y0 < 6) continue;
      const h = Math.min(top - y0, w * 1.35);
      b.blank = [...(b.blank ?? []), k];
      if (b.mural?.side === k) b.mural = undefined;
      if (b.ghost?.side === k) b.ghost = undefined;
      const plane = nx ? (nx > 0 ? f.x1 : f.x0) + nx * 0.09 : nz > 0 ? f.z1 + 0.09 : f.z0 - 0.09;
      out.push({ key: `wall-${n++}`, x: nx ? plane : (f.x0 + f.x1) / 2, z: nx ? (f.z0 + f.z1) / 2 : plane, y: y0, w, h, facing: dir });
    }
  }
  // a few of those walls belong to the district beside them
  for (const [key, x, z] of [['power-turf', 96, 15]] as const) {
    const free = out.filter((h) => h.key.startsWith('wall-'));
    const near = free.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (near && Math.hypot(near.x - x, near.z - z) < 12) near.key = key;
  }
  return out;
}
