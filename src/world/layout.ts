/**
 * THE CITY PLAN. Pure data: every building, court, tree, ramp, prop, exhibit hotspot, installation,
 * transit stop and street name. The 3D builder, the collision system, the minimap and the
 * no-WebGL fallback all read from this, so the map always matches the world.
 *
 * Units are metres; -z is north. Sports City is a 3 × 3 grid of dense New York blocks inside an
 * outer ring road, with taller buildings and a skyline continuing beyond the playable edge.
 * Street centre lines: x = ±35, ±105 and z = ±32, ±96.
 */
import { rng, type Rng } from './rng';
import { P } from './palette';
import { HERO_SPEC, placeHeroes, type Face, type HeroWall } from './heroes';
import type { PlaceId } from '../state/model';
import { EXHIBITS } from '../content/exhibits';
import type { LineId } from '../content/syllabus';

export const STREET_X = [-105, -35, 35, 105];
export const STREET_Z = [-96, -32, 32, 96];
export const ROAD_HALF = 6;
export const SIDEWALK = 3.5;
export const CURB_H = 0.15;
/** the driveable world: the outer road edges */
export const BOUNDS = { x0: -111, x1: 111, z0: -102, z1: 102 };
/** where the outer sidewalk ends and the backdrop city begins */
export const EDGE = { x: BOUNDS.x1 + SIDEWALK, z: BOUNDS.z1 + SIDEWALK };
/** the elevated line runs above Record Street */
export const EL_X = 105;
export const EL_DECK = 8.2;
export const FLOOR_H = 3.15;
export const GROUND_H = 4.0;

export type Facing = 'n' | 's' | 'e' | 'w';
export type Wall = 'brick' | 'stucco' | 'stone' | 'brownstone' | 'concrete' | 'wood';
/**
 * Architectural type, after the New York building stock: walk-up tenements, brownstones, pre-war
 * apartment houses with limestone bases, Art Deco towers with piers and setbacks, glass curtain-wall
 * towers, SoHo-style cast-iron fronts, post-war white-brick apartment blocks and brick warehouse lofts.
 */
export type Style = 'tenement' | 'brownstone' | 'prewar' | 'deco' | 'glass' | 'castiron' | 'postwar' | 'loft';
export type ShopKind =
  | 'sneakers'
  | 'jerseys'
  | 'cafe'
  | 'bar'
  | 'athletic'
  | 'barber'
  | 'memorabilia'
  | 'gym'
  | 'recovery'
  | 'cards'
  | 'agency'
  | 'auction'
  | 'nutrition'
  | 'running'
  | 'records'
  | 'deli'
  | 'boxing'
  | 'betting'
  | 'tech'
  | 'cinema'
  | 'news'
  | 'pizza'
  | 'exhibit';

export interface Shop {
  name: string;
  kind: ShopKind;
  awning: number | null;
  signColor: string;
  window?: 'files' | 'ratings' | 'performance' | 'prices' | 'cards' | 'jerseys' | 'sneakers' | 'trophies' | 'social' | 'magazines' | 'plain' | 'odds' | 'tech' | 'boxing' | 'posters';
  /** steel shutter pulled down (closed for the day) */
  shutter?: boolean;
  /** the landmark draws its own sign */
  noSign?: boolean;
}

export interface Building {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  facing: Facing;
  floors: number;
  wall: Wall;
  color: number;
  trim: number;
  shop?: Shop;
  backShop?: Shop;
  sides?: { left?: boolean; right?: boolean };
  fireEscape?: boolean;
  balconies?: boolean;
  roof: 'parapet' | 'cornice' | 'flat' | 'sawtooth';
  rooftop?: 'tank' | 'court' | 'cage' | 'garden' | 'vents' | 'antenna' | 'none';
  rooftopSign?: string;
  mural?: { side: 'left' | 'right' | 'front' | 'back'; key: string; high?: boolean };
  /** a faded painted advertisement on a side wall */
  ghost?: { side: 'left' | 'right'; key: string };
  /** upper floors set back from the street (towers) */
  setback?: { floor: number; inset: number };
  stoop?: boolean;
  scaffold?: boolean;
  exhibit?: PlaceId;
  /** built by a landmark builder instead of the generic one; the plan still reserves it */
  landmark?: 'chilos' | 'kroc' | 'cinema' | 'clubhouse';
  backdrop?: boolean;
  style?: Style;
  /** faces left windowless because a hero mural covers them */
  blank?: Face[];
}

export interface Court {
  kind: 'basketball' | 'half' | 'soccer' | 'pitch' | 'handball';
  x: number;
  z: number;
  w: number;
  d: number;
  rot: number;
  variant?: 'terracotta' | 'blue' | 'green' | 'purple';
  fence?: boolean;
  hoops?: boolean;
  /** caged courts have a fence roof frame */
  cage?: boolean;
  label?: string;
  /** painted surface (courtArt.ts) */
  art?: string;
}
/** Paint on the ground: a plaza, a crossing, a patch of sidewalk. `road` lies on the asphalt. */
export interface GroundPaint {
  art: string;
  x: number;
  z: number;
  w: number;
  d: number;
  rot?: number;
  road?: boolean;
}

export interface Ramp {
  x: number;
  z: number;
  len: number;
  wid: number;
  h: number;
  rot: number;
}

export type PropKind = 'basketball' | 'soccer' | 'cone' | 'crate' | 'sign';
export interface DynProp {
  kind: PropKind;
  x: number;
  z: number;
}

export type StaticKind =
  | 'tree'
  | 'lamp'
  | 'bench'
  | 'hoop'
  | 'goal'
  | 'bleacher'
  | 'kiosk'
  | 'bike'
  | 'hydrant'
  | 'trash'
  | 'planter'
  | 'busShelter'
  | 'mailbox'
  | 'cafeTable'
  | 'streetSign'
  | 'plaque'
  | 'totem'
  | 'billboard'
  | 'cart'
  | 'flagpole'
  | 'parkedCar'
  | 'electrical'
  | 'meter'
  | 'newsbox'
  | 'dumpster'
  | 'steam'
  | 'subway'
  | 'signal'
  | 'camera'
  | 'stringLights'
  | 'speaker'
  | 'poster'
  | 'bikeRack';
export interface StaticItem {
  kind: StaticKind;
  x: number;
  z: number;
  rot?: number;
  scale?: number;
  label?: string;
  color?: number;
  /** height above the kerb (rooftop billboards) */
  y?: number;
}

export interface Exhibit3D {
  id: PlaceId;
  n: number;
  district: string;
  stop: { x: number; z: number; heading: number };
  box: { x: number; z: number; w: number; d: number; h: number };
  view: { tx: number; ty: number; tz: number; px: number; py: number; pz: number };
  totem: { x: number; z: number; rot: number };
  radius: number;
}

/** A smaller discovery: a plaque, installation, artwork or subway entrance (content in spots.ts). */
export interface SpotPlace {
  key: string;
  spot: string;
  x: number;
  z: number;
  /** what the 3D builder puts here */
  model: string;
  rot: number;
  r: number;
}

/** Named landmarks for the map and the travel menu. */
export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
  /** where the car is placed when travelling here */
  stop: { x: number; z: number; heading: number };
  spot?: string;
}

export interface Station {
  id: string;
  name: string;
  x: number;
  z: number;
  rot: number;
  lines: LineId[];
}

export interface ScreenSpot {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rot: number;
  stage: number;
  content: 'game' | 'screenshot' | 'feed' | 'compare' | 'spread' | 'verdict';
}

export interface Npc {
  kind: 'walker' | 'shooter' | 'sitter' | 'jogger' | 'watcher' | 'supporter' | 'lifter' | 'cyclist' | 'skater';
  x: number;
  z: number;
  rot: number;
  path?: [number, number][];
  color: number;
}

/** Someone who is part of a gathering (crowd.ts). */
export interface CrowdSpot {
  x: number;
  z: number;
  rot: number;
  pose: 'stand' | 'crossed' | 'talk' | 'phone' | 'cheer' | 'sit' | 'lean' | 'point';
  color?: number;
  kid?: boolean;
  old?: boolean;
  /** seat height above the sidewalk */
  y?: number;
}
export interface Block {
  id: string;
  name: string;
  district: string;
  cx: number;
  cz: number;
  lot: { x0: number; x1: number; z0: number; z1: number };
  plinth: { x0: number; x1: number; z0: number; z1: number };
  ground: 'paved' | 'courtyard' | 'park' | 'stadium' | 'playground';
}

export interface StreetName {
  name: string;
  axis: 'x' | 'z';
  at: number;
}

export interface Tower {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: number;
  crown: 'flat' | 'stepped' | 'spire' | 'tank';
  /** painted masonry window grid, or a glass curtain wall */
  skin?: 'facade' | 'glass';
}

export interface Bowl {
  x: number;
  z: number;
  w: number;
  d: number;
  pw: number;
  pd: number;
  tunnel: { z: number; w: number };
}

export interface CityPlan {
  blocks: Block[];
  buildings: Building[];
  courts: Court[];
  ramps: Ramp[];
  props: DynProp[];
  items: StaticItem[];
  exhibits: Exhibit3D[];
  spots: SpotPlace[];
  landmarks: Landmark[];
  stations: Station[];
  screens: ScreenSpot[];
  npcs: Npc[];
  crowd: CrowdSpot[];
  streets: StreetName[];
  paths: { x0: number; z0: number; x1: number; z1: number; kind: 'gravel' | 'paved' | 'rubber' | 'track' }[];
  walls: { x: number; z: number; w: number; d: number; h: number; mural: string; facing: Facing }[];
  heroes: HeroWall[];
  grounds: GroundPaint[];
  skyline: Tower[];
  spawn: { x: number; z: number; heading: number };
  stadium: Bowl;
  football: Bowl;
  chilos: { x: number; z: number; w: number; d: number };
  kroc: { x: number; z: number; w: number; d: number; door: { x: number; w: number } };
  /** The Clubhouse: a private golf club in the football block's shop row, open to the boulevard */
  clubhouse: { x: number; z: number; w: number; d: number; door: { x: number; w: number } };
  park: { x0: number; x1: number; z0: number; z1: number };
  plaza: { x0: number; x1: number; z0: number; z1: number };
  playground: { x0: number; x1: number; z0: number; z1: number };
  sculpture: { x: number; z: number };
  socialTriggers: { x: number; z: number; r: number; stage: number }[];
  /** ambient sound zones (and their captions) */
  zones: { id: 'court' | 'stadium' | 'gym' | 'chilos' | 'tech' | 'park' | 'playground' | 'social'; x: number; z: number; r: number }[];
}

/* ------------------------------------------------------------------ */

const WALL_COLORS: Record<Wall, number[]> = {
  brick: [P.brick, P.brickDark, 0x9a4a3a, 0x8a4636, 0x7a3f33, 0x6e4a3c, 0x8b5e4a, 0xb98a68, 0x5e4038, 0xa86450, 0x9c5a48, 0xc4a07c],
  stucco: [P.cream, 0xe8d3b0, 0xd9c4a3, 0xe6cfa9, 0xd6c9b4, 0xdcc39d, 0xc9b79a],
  stone: [0xd8cfbf, 0xcfc4b0, 0xe2d8c6, 0xc4b8a2],
  brownstone: [0x7a5443, 0x6e4a3b, 0x845c48, 0x8c6450],
  concrete: [0xb9b4ac, 0xc6c1b8, 0xa9a49c],
  wood: [0x7d97a8, 0x9db08c, 0xc9a273, 0x8a9a8f],
};
/** painted brick: the colours New York paints its walls */
const PAINTED = [0xe9e1cf, 0x5f7f6a, 0x37526a, 0xd8c08c, 0xb5463a, 0xefe8da];
const TRIMS = [P.offWhite, P.cream, P.charcoal, P.forest, 0x6c5446, P.dustyBlue, 0xd8cfbf];
const AWNINGS = [P.forest, P.terracotta, P.mustard, P.dustyBlue, 0x7a3b33, P.charcoal, 0x5f7f5a, 0xc8423a, 0x1f2a44];

const SHOPS: Record<string, { name: string; kind: ShopKind; window?: Shop['window'] }[]> = {
  center: [
    { name: 'BODEGA 24', kind: 'deli', window: 'plain' },
    { name: 'FAST BREAK ATHLETICS', kind: 'athletic', window: 'jerseys' },
    { name: 'SOLE CITY SNEAKERS', kind: 'sneakers', window: 'sneakers' },
    { name: 'BOX SCORE RECORDS', kind: 'records', window: 'magazines' },
    { name: 'CORNER SLICE', kind: 'pizza', window: 'plain' },
    { name: 'PRESS BOX NEWS', kind: 'news', window: 'magazines' },
  ],
  tech: [
    { name: 'SPLIT TIMES RUNNING', kind: 'running', window: 'tech' },
    { name: 'WEARABLES', kind: 'tech', window: 'tech' },
    { name: 'DATA CAFÉ', kind: 'cafe', window: 'tech' },
    { name: 'STAT LINE ANALYTICS', kind: 'tech', window: 'ratings' },
    { name: 'SCOUT BARBER', kind: 'barber', window: 'magazines' },
  ],
  health: [
    { name: 'RECOVERY ROOM', kind: 'recovery', window: 'performance' },
    { name: 'FUEL NUTRITION', kind: 'nutrition', window: 'performance' },
    { name: 'PHYSICAL THERAPY', kind: 'recovery', window: 'plain' },
    { name: 'CORNER DELI', kind: 'deli', window: 'plain' },
  ],
  market: [
    { name: 'CARD CORNER', kind: 'cards', window: 'cards' },
    { name: 'SNEAKER EXCHANGE', kind: 'sneakers', window: 'prices' },
    { name: 'JERSEY RESALE', kind: 'jerseys', window: 'prices' },
    { name: 'FULL-TIME AGENCY', kind: 'agency', window: 'prices' },
    { name: 'GAVEL AUCTIONS', kind: 'auction', window: 'prices' },
    { name: 'TEAM SHOP', kind: 'jerseys', window: 'jerseys' },
    { name: 'NIL OFFICE', kind: 'agency', window: 'prices' },
  ],
  celebrity: [
    { name: 'HIGH TOPS', kind: 'sneakers', window: 'posters' },
    { name: 'NUMBER 3 JERSEYS', kind: 'jerseys', window: 'posters' },
    { name: 'AND-ONE BARBER', kind: 'barber', window: 'magazines' },
    { name: 'CROSSOVER CAFÉ', kind: 'cafe', window: 'posters' },
    { name: 'NEWSSTAND', kind: 'news', window: 'magazines' },
    { name: 'SIGNATURE SHOES', kind: 'sneakers', window: 'sneakers' },
  ],
  pacquiao: [
    { name: 'RINGSIDE BOXING', kind: 'boxing', window: 'boxing' },
    { name: 'MANILA BAKERY', kind: 'deli', window: 'plain' },
    { name: 'CHAMPS BARBER', kind: 'barber', window: 'boxing' },
  ],
  stadium: [
    { name: 'SUPPORTERS BAR', kind: 'bar', window: 'jerseys' },
    { name: 'KICKOFF KITCHEN', kind: 'pizza', window: 'plain' },
    { name: 'TERRACE BAR', kind: 'bar', window: 'trophies' },
    { name: 'KIT & BOOTS', kind: 'athletic', window: 'jerseys' },
    { name: 'SCARF SHOP', kind: 'jerseys', window: 'jerseys' },
    { name: 'HALFTIME DELI', kind: 'deli', window: 'plain' },
  ],
  social: [
    { name: 'HIGHLIGHT REEL CAFÉ', kind: 'cafe', window: 'social' },
    { name: 'REPLY ALL PHONES', kind: 'tech', window: 'social' },
    { name: 'TRENDING SNEAKERS', kind: 'sneakers', window: 'social' },
    { name: 'HOT TAKES PIZZA', kind: 'pizza', window: 'social' },
  ],
  park: [
    { name: 'PARKSIDE BAKERY', kind: 'deli', window: 'plain' },
    { name: 'LONG WALK BOOKS', kind: 'records', window: 'plain' },
  ],
  playground: [
    { name: 'PICKUP SPORTS', kind: 'athletic', window: 'jerseys' },
    { name: 'BLOCK PARTY DELI', kind: 'deli', window: 'plain' },
    { name: 'SKATE SHOP', kind: 'sneakers', window: 'sneakers' },
    { name: 'ICE POPS', kind: 'cafe', window: 'plain' },
  ],
};
const SIGN_COLORS = ['#2f5d4a', '#a4523f', '#2f2d2b', '#37526a', '#d9a441', '#6c5446', '#b5463a', '#1f2a44'];
const GHOSTS = ['ghost-sporting', 'ghost-boxing', 'ghost-bats', 'ghost-sneaker', 'ghost-soda', 'ghost-hotel'];

function makeShop(r: Rng, district: string, i: number): Shop {
  const list = SHOPS[district] ?? SHOPS.center;
  const s = list[i % list.length];
  return { ...s, awning: r.chance(0.75) ? r.pick(AWNINGS) : null, signColor: r.pick(SIGN_COLORS), window: s.window, shutter: r.chance(0.12) };
}

function lotOf(ix: number, iz: number) {
  const m = ROAD_HALF + SIDEWALK;
  const x0 = STREET_X[ix] + m;
  const x1 = STREET_X[ix + 1] - m;
  const z0 = STREET_Z[iz] + m;
  const z1 = STREET_Z[iz + 1] - m;
  return { x0, x1, z0, z1, plinth: { x0: x0 - SIDEWALK, x1: x1 + SIDEWALK, z0: z0 - SIDEWALK, z1: z1 + SIDEWALK } };
}

interface Fixed {
  at: number;
  w: number;
  d: number;
  floors: number;
  build: Partial<Building>;
}

interface RowOpts {
  district: string;
  r: Rng;
  floors: [number, number];
  depth: [number, number];
  /** frontage widths: New York lots are narrow */
  widths?: [number, number];
  gaps?: [number, number][];
  shopRate?: number;
  walls?: Partial<Record<Wall | 'painted', number>>;
  fixed?: Fixed[];
  cornerStart?: boolean;
  cornerEnd?: boolean;
  backdrop?: boolean;
  /** chance that a tall building is stepped back above floor 6 */
  setbackRate?: number;
}

function pickWall(r: Rng, weights: Partial<Record<Wall | 'painted', number>>) {
  const entries = Object.entries(weights) as [Wall | 'painted', number][];
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let t = r.next() * total;
  for (const [k, w] of entries) {
    t -= w;
    if (t <= 0) return k;
  }
  return entries[0][0];
}

const DEFAULT_WALLS = { brick: 5, painted: 1.4, brownstone: 1.2, stone: 1.1, stucco: 1, concrete: 0.4 };

/**
 * A row of buildings along one side of a lot. `a0..a1` runs along the street; `edge` is the street-side
 * line of the lot; facing is outward. Buildings vary in width, height, material and shop.
 */
function row(out: Building[], id: string, facing: Facing, edge: number, a0: number, a1: number, o: RowOpts) {
  const { r } = o;
  let a = a0;
  let k = 0;
  let shopIdx = r.int(0, 5);
  const [wMin, wMax] = o.widths ?? [6.5, 11];
  const fixed = [...(o.fixed ?? [])].sort((p, q) => p.at - q.at);
  while (a < a1 - 3.5) {
    const f = fixed.find((x) => x.at - x.w / 2 >= a - 0.01 && x.at - x.w / 2 < a + wMax + 0.01);
    if (f) {
      const start = f.at - f.w / 2;
      if (start - a >= 4.5) place(a, start - a, f);
      else if (start - a > 0.01 && k > 0) {
        // stretch the previous building to meet the fixed one
        const prev = out[out.length - 1];
        stretch(prev, start - a);
      }
      a = start;
      place(a, f.w, f, true);
      fixed.splice(fixed.indexOf(f), 1);
      a += f.w;
      continue;
    }
    let w = r.range(wMin, wMax);
    if (a1 - (a + w) < 4.5) w = a1 - a;
    const gapHit = (o.gaps ?? []).find(([g0, g1]) => a < g1 && a + w > g0);
    if (gapHit) {
      if (gapHit[0] - a >= 4.5) place(a, gapHit[0] - a);
      a = gapHit[1];
      continue;
    }
    // don't run into the next fixed building
    const next = fixed[0];
    if (next && a + w > next.at - next.w / 2 - 4.5) w = Math.max(4.5, next.at - next.w / 2 - a);
    place(a, w);
    a += w;
  }

  function stretch(b: Building, by: number) {
    if (b.facing === 'n' || b.facing === 's') b.x += by / 2;
    else b.z += by / 2;
    b.w += by;
  }

  function place(s: number, w: number, fx?: Fixed, isFixed = false) {
    const mid = s + w / 2;
    const d = isFixed ? fx!.d : r.range(o.depth[0], o.depth[1]);
    let x = 0;
    let z = 0;
    if (facing === 'n') {
      x = mid;
      z = edge + d / 2;
    } else if (facing === 's') {
      x = mid;
      z = edge - d / 2;
    } else if (facing === 'w') {
      z = mid;
      x = edge + d / 2;
    } else {
      z = mid;
      x = edge - d / 2;
    }
    const wk = pickWall(r, o.walls ?? DEFAULT_WALLS);
    const wall: Wall = wk === 'painted' ? 'brick' : wk;
    let floors = isFixed ? fx!.floors : r.int(o.floors[0], o.floors[1]);
    if (wall === 'brownstone') floors = Math.min(floors, 5);
    if (wall === 'wood') floors = Math.min(floors, 3);
    const first = k === 0 && !o.cornerStart;
    const last = s + w >= a1 - 0.5 && !o.cornerEnd;
    const tall = floors >= 9;
    const b: Building = {
      id: `${id}-${k++}`,
      x,
      z,
      w,
      d,
      facing,
      floors,
      wall,
      color: wk === 'painted' ? r.pick(PAINTED) : r.pick(WALL_COLORS[wall]),
      trim: wall === 'brownstone' ? r.pick([0x2f2d2b, 0x3e4a3f, 0x5a3b2e]) : r.pick(TRIMS),
      shop: o.backdrop ? undefined : r.chance(o.shopRate ?? 0.75) ? makeShop(r, o.district, shopIdx++) : undefined,
      sides: { left: first, right: last },
      fireEscape: !o.backdrop && (wall === 'brick' || wall === 'stucco') && floors >= 4 && r.chance(0.55),
      balconies: !o.backdrop && wall === 'concrete' && floors >= 4 && r.chance(0.6),
      roof: wall === 'brownstone' || wall === 'stone' ? 'cornice' : r.pick(['parapet', 'parapet', 'cornice', 'cornice', 'flat'] as const),
      rooftop: o.backdrop ? r.pick(['tank', 'none', 'none', 'vents'] as const) : r.pick(['tank', 'tank', 'vents', 'antenna', 'none', 'garden', 'tank'] as const),
      stoop: !o.backdrop && wall === 'brownstone' && r.chance(0.85),
      setback: tall && r.chance(o.setbackRate ?? 0.55) ? { floor: r.int(6, Math.min(9, floors - 2)), inset: r.range(1.6, 3) } : undefined,
      scaffold: !o.backdrop && floors >= 5 && r.chance(0.06),
      backdrop: o.backdrop,
    };
    if (b.stoop) b.shop = undefined;
    if (!o.backdrop && (first || last) && r.chance(0.45)) b.ghost = { side: first ? 'left' : 'right', key: r.pick(GHOSTS) };
    if (isFixed) Object.assign(b, { shop: undefined, stoop: false, scaffold: false, setback: undefined, ghost: undefined }, fx!.build);
    out.push(b);
  }
}

/* ------------------------------------------------------------------ */

const STYLE_COLORS: Partial<Record<Style, number[]>> = {
  prewar: [0xb98a68, 0x9a6a50, 0x8b5e4a, 0xa47458, 0xc4a07c, 0x7a4b3a, 0xb07a5a],
  deco: [0xc9a67e, 0xbf9a72, 0xd2b48c, 0xb08868, 0xa87b5c, 0xcbb091],
  glass: [0xb9cad3, 0xa6bac4, 0xc9d4d2, 0x9db0bb, 0xb4c3c0, 0xc2c8cc],
  castiron: [0xe8e2d4, 0xd6d2c6, 0xc9ccc4, 0xd9ccb0, 0xb8bfb6, 0xe0d4bc, 0x9fa9a3],
  postwar: [0xe6e0d4, 0xd9d2c4, 0xcfc7b6, 0xe0d6c2, 0xc8beae, 0xd4cdbf],
  loft: [0x7a3f33, 0x8a4636, 0x6e4a3c, 0x9a4a3a, 0x5e4038, 0x84503e],
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Give every ordinary building an architectural type after the plan is laid out. It uses its own
 * random stream (seeded by the building id), so the layout itself, the lots and the heights, never moves.
 */
function assignStyles(buildings: Building[]) {
  for (const b of buildings) {
    if (b.exhibit || b.landmark || b.style) continue;
    if (b.rooftopSign && !b.style) continue;
    if (b.wall === 'brownstone') {
      b.style = 'brownstone';
      continue;
    }
    if (b.wall === 'wood') continue;
    const r = rng(hashId(b.id) ^ 0x5a17);
    const block = b.id.split('-')[0];
    const commercial = ['n', 'e', 'out'].includes(block);
    const f = b.floors;
    const w: Partial<Record<Style, number>> =
      f >= 11
        ? { glass: commercial ? 0.45 : 0.25, deco: 0.3, postwar: 0.25, prewar: 0.2 }
        : f >= 7
          ? { prewar: 0.32, postwar: 0.18, deco: f >= 9 ? 0.15 : 0, loft: 0.15, tenement: 0.18, castiron: f <= 8 ? 0.22 : 0 }
          : f >= 4
            ? { tenement: 0.42, castiron: 0.3, loft: 0.22 }
            : { tenement: 1 };
    if (b.wall === 'concrete') Object.assign(w, { tenement: 0, loft: 0, castiron: 0, prewar: 0 });
    const entries = (Object.entries(w) as [Style, number][]).filter(([, v]) => v > 0);
    const total = entries.reduce((a, [, v]) => a + v, 0);
    if (!total) continue;
    let t = r.next() * total;
    let style: Style = entries[0][0];
    for (const [k, v] of entries) {
      t -= v;
      if (t <= 0) {
        style = k;
        break;
      }
    }
    b.style = style;
    if (style === 'tenement') continue;
    b.color = r.pick(STYLE_COLORS[style]!);
    switch (style) {
      case 'glass':
        Object.assign(b, { wall: 'concrete', roof: 'flat', rooftop: r.pick(['vents', 'antenna', 'none'] as const), fireEscape: false, balconies: false, trim: r.pick([0x3a3f42, 0x8a9094, 0x2f2d2b]), ghost: undefined, mural: b.mural });
        break;
      case 'deco':
        Object.assign(b, { wall: 'brick', roof: 'parapet', fireEscape: false, balconies: false, trim: r.pick([0x5a4a3a, 0x3e4a3f, 0x2f2d2b]) });
        if (!b.setback && f >= 10) b.setback = { floor: Math.round(f * 0.62), inset: r.range(2, 3) };
        break;
      case 'prewar':
        Object.assign(b, { wall: 'brick', roof: 'cornice', fireEscape: false, balconies: false, trim: r.pick([0xd8cfbf, 0xcfc4b0, P.charcoal, 0x3e4a3f]) });
        break;
      case 'castiron':
        Object.assign(b, { wall: 'stucco', roof: 'cornice', balconies: false, setback: undefined, trim: shadeHex(b.color, 0.86) });
        break;
      case 'postwar':
        Object.assign(b, { wall: 'brick', roof: 'parapet', fireEscape: false, balconies: f >= 6 && r.chance(0.45), trim: r.pick([0x8a9094, 0x6b6f72, 0xb9b4ac]), rooftop: r.pick(['vents', 'tank', 'antenna'] as const) });
        break;
      case 'loft':
        Object.assign(b, { wall: 'brick', roof: 'parapet', balconies: false, setback: undefined, rooftop: r.chance(0.7) ? 'tank' : b.rooftop, trim: r.pick([0x2f3d33, 0x2a2826, 0x4a4f52, 0x7a3b33]) });
        break;
    }
  }
}

function shadeHex(hex: number, k: number) {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * k));
  const b = Math.min(255, Math.round((hex & 255) * k));
  return (r << 16) | (g << 8) | b;
}

export function buildPlan(): CityPlan {
  const buildings: Building[] = [];
  const courts: Court[] = [];
  const ramps: Ramp[] = [];
  const props: DynProp[] = [];
  const items: StaticItem[] = [];
  const exhibits: Exhibit3D[] = [];
  const spots: SpotPlace[] = [];
  const landmarks: Landmark[] = [];
  const stations: Station[] = [];
  const screens: ScreenSpot[] = [];
  const npcs: Npc[] = [];
  const paths: CityPlan['paths'] = [];
  const walls: CityPlan['walls'] = [];
  const blocks: Block[] = [];
  const spot = (key: string, s: string, x: number, z: number, model: string, rot = 0, r = 4.5) => spots.push({ key, spot: s, x, z, model, rot, r });

  const B = (ix: number, iz: number, id: string, name: string, district: string, ground: Block['ground']) => {
    const l = lotOf(ix, iz);
    const b: Block = { id, name, district, cx: (l.x0 + l.x1) / 2, cz: (l.z0 + l.z1) / 2, lot: { x0: l.x0, x1: l.x1, z0: l.z0, z1: l.z1 }, plinth: l.plinth, ground };
    blocks.push(b);
    return b;
  };

  const NW = B(0, 0, 'nw', 'The Playground', 'playground', 'playground');
  const N = B(1, 0, 'n', 'Tech Block', 'tech', 'courtyard');
  const NE = B(2, 0, 'ne', 'Kroc Gym & Health', 'health', 'courtyard');
  const W = B(0, 1, 'w', 'Iverson Lane', 'celebrity', 'courtyard');
  const C = B(1, 1, 'c', 'Chilo’s Square', 'center', 'paved');
  const E = B(2, 1, 'e', 'Football Stadium', 'market', 'courtyard');
  const SW = B(0, 2, 'sw', 'Activism Plaza & Humanity Park', 'park', 'park');
  const S = B(1, 2, 's', 'Sports Media District', 'social', 'courtyard');
  const SE = B(2, 2, 'se', 'The Stadium', 'stadium', 'stadium');

  /** Perimeter rows of a block. */
  const perimeter = (bl: Block, seed: number, opt: { n?: Partial<RowOpts> | false; s?: Partial<RowOpts> | false; e?: Partial<RowOpts> | false; w?: Partial<RowOpts> | false; floors?: [number, number]; depth?: number }) => {
    const r = rng(seed);
    const D = opt.depth ?? 13;
    const base = (o: Partial<RowOpts> | false | undefined): RowOpts | null =>
      o === false ? null : { district: bl.district, r, floors: opt.floors ?? [4, 8], depth: [D - 1.5, D + 1], ...(o ?? {}) };
    const { x0, x1, z0, z1 } = bl.lot;
    const no = base(opt.n);
    const so = base(opt.s);
    const eo = base(opt.e);
    const wo = base(opt.w);
    const before = buildings.length;
    if (no) row(buildings, `${bl.id}-n`, 'n', z0, x0, x1, { ...no, cornerStart: false, cornerEnd: false });
    const nRow = buildings.slice(before);
    const mid = buildings.length;
    if (so) row(buildings, `${bl.id}-s`, 's', z1, x0, x1, so);
    const sRow = buildings.slice(mid);
    // side rows start where the corner buildings on that side finish (or at the lot edge if none)
    const nearW = (b: Building) => b.x - b.w / 2 < x0 + 16;
    const nearE = (b: Building) => b.x + b.w / 2 > x1 - 16;
    const za = (near: (b: Building) => boolean) => {
      const ends = nRow.filter(near);
      return ends.length ? Math.max(...ends.map((b) => b.z + b.d / 2 + 0.5)) : z0;
    };
    const zb = (near: (b: Building) => boolean) => {
      const ends = sRow.filter(near);
      return ends.length ? Math.min(...ends.map((b) => b.z - b.d / 2 - 0.5)) : z1;
    };
    if (wo) row(buildings, `${bl.id}-w`, 'w', x0, za(nearW), zb(nearW), { ...wo, cornerStart: true, cornerEnd: true });
    if (eo) row(buildings, `${bl.id}-e`, 'e', x1, za(nearE), zb(nearE), { ...eo, cornerStart: true, cornerEnd: true });
  };

  /* ================= CENTRE: Chilo’s Square — the way in ================= */
  // Chilo's sits at the head of the square, framed by taller apartments; the court is on the east side.
  const chilos = { x: -7, z: -4.5, w: 17, d: 9 };
  perimeter(C, 42, {
    floors: [8, 12],
    depth: 12,
    n: { shopRate: 0.95, setbackRate: 0.7 },
    s: false,
    e: false,
    w: { floors: [5, 8], shopRate: 0.9, depth: [8.5, 10] },
  });
  {
    const r = rng(4242);
    let i = 0;
    for (const b of buildings) if (b.id.startsWith('c-w')) b.backShop = makeShop(r, 'center', i++);
  }
  buildings.push({
    id: 'c-chilos',
    x: chilos.x,
    z: chilos.z,
    w: chilos.w,
    d: chilos.d,
    facing: 's',
    floors: 3,
    wall: 'brick',
    color: 0x9c4a3a,
    trim: 0x2f2d2b,
    roof: 'cornice',
    rooftop: 'none',
    landmark: 'chilos',
    sides: { left: false, right: true },
  });
  courts.push({ kind: 'basketball', x: 13.5, z: 6, w: 26, d: 14, rot: Math.PI / 2, variant: 'terracotta', fence: true, hoops: true, cage: false, label: 'CLAIBORNE COURT', art: 'claiborne' });
  // the square: tables outside Chilo's, string lights, trees, benches
  for (const [x, z] of [[-14, 2.6], [-10, 3.4], [-1.5, 2.8], [2, 3.6]] as const) items.push({ kind: 'cafeTable', x, z });
  items.push({ kind: 'stringLights', x: chilos.x, z: 4, rot: 0, scale: 1 });
  items.push({ kind: 'cart', x: 1.6, z: 18.5, rot: -Math.PI / 2, label: 'HOT DOGS' }, { kind: 'bikeRack', x: -12.8, z: 21.5, rot: Math.PI / 2 }, { kind: 'planter', x: -1, z: 21 }, { kind: 'planter', x: 2.2, z: 13 });
  for (const [x, z] of [[-13.6, 9.5], [23.8, -6], [23.8, 21]] as const) items.push({ kind: 'tree', x, z, scale: 1.05 });
  for (const [x, z, rot] of [[-12, 12.5, 0], [-2, 12.5, 0]] as const) items.push({ kind: 'bench', x, z, rot });
  items.push({ kind: 'newsbox', x: -14.4, z: 7.6, rot: Math.PI / 2, color: 0xc8423a }, { kind: 'newsbox', x: -14.4, z: 8.6, rot: Math.PI / 2, color: 0x37526a });
  walls.push({ x: -13.6, z: 16.5, w: 8, d: 0.6, h: 3.4, mural: 'orientation', facing: 'e' });
  spot('claiborne', 'claiborne', 13.5, 21, 'none', 0, 4);
  props.push({ kind: 'basketball', x: 11, z: 2 }, { kind: 'basketball', x: 15, z: 10 }, { kind: 'basketball', x: -6, z: 14 }, { kind: 'soccer', x: -9, z: 9 });
  props.push({ kind: 'sign', x: 0.5, z: 15 }, { kind: 'cone', x: -22, z: 31 }, { kind: 'cone', x: -21, z: 32 });
  ramps.push({ x: 24, z: 32, len: 5, wid: 3.4, h: 0.8, rot: -Math.PI / 2 });
  landmarks.push({ id: 'chilos', name: 'Chilo’s', x: chilos.x, z: chilos.z, stop: { x: -6.5, z: 11, heading: Math.PI }, spot: 'claiborne' });

  /* ================= N: Tech Block — tracking, betting, measurement (Exhibit 01) ================= */
  perimeter(N, 101, {
    floors: [6, 11],
    s: {
      fixed: [
        {
          at: -8.5,
          w: 17,
          d: 14,
          floors: 7,
          build: { wall: 'brick', color: P.brick, trim: P.charcoal, roof: 'cornice', rooftop: 'none', rooftopSign: 'PERFORM MORE', fireEscape: false, shop: { name: 'FLAGSHIP SNEAKERS', kind: 'sneakers', awning: null, signColor: '#1f2a44', window: 'sneakers' } },
        },
        {
          at: 5,
          w: 10,
          d: 13,
          floors: 6,
          build: { wall: 'concrete', color: 0x8794a0, trim: 0xe0a92e, roof: 'flat', rooftop: 'vents', fireEscape: false, shop: { name: 'ODDS ON', kind: 'betting', awning: null, signColor: '#1f2a44', window: 'odds' } },
        },
      ],
      gaps: [[12, 30]],
      shopRate: 1,
    },
    n: { floors: [9, 14], setbackRate: 0.8, fixed: [{ at: 2, w: 16, d: 14, floors: 15, build: { wall: 'concrete', style: 'glass', color: 0xa6bac4, trim: 0x2f2d2b, roof: 'flat', rooftop: 'antenna', setback: { floor: 9, inset: 2.5 }, rooftopSign: 'TRACKD' } }] },
    e: { gaps: [[-62, -41.5]] },
    w: { floors: [6, 9] },
  });
  // the tracking plaza (SE corner of the block): a lane of running track with data pylons
  paths.push({ x0: 13, z0: -57, x1: 25.5, z1: -41.5, kind: 'track' });
  spot('tracked-runner', '', 19, -49, 'runner', 0, 0);
  // the measuring machine stands in the courtyard, reached through the tracking plaza
  items.push({ kind: 'camera', x: 25, z: -42, rot: -Math.PI * 0.75 }, { kind: 'camera', x: 13.2, z: -56.6, rot: Math.PI * 0.25 }, { kind: 'camera', x: -25, z: -39.4, rot: Math.PI * 0.75 });
  items.push({ kind: 'billboard', x: -6, z: -68, rot: 0, label: 'tracked', scale: 1.2 });
  landmarks.push({ id: 'tech', name: 'Tech Block', x: 19, z: -49, stop: { x: 18, z: -36.5, heading: Math.PI / 2 }, spot: undefined });

  /* ================= NE: Kroc Gym & the health district (Exhibit 02) ================= */
  const kroc = { x: 62, z: -53.5, w: 32, d: 24, door: { x: 62, w: 9 } };
  perimeter(NE, 202, {
    floors: [5, 9],
    s: {
      fixed: [{ at: kroc.x, w: kroc.w, d: kroc.d, floors: 3, build: { wall: 'brick', color: 0x8e4b3c, trim: 0x2f2d2b, roof: 'sawtooth', rooftop: 'none', landmark: 'kroc' } }],
      gaps: [[44.5, 46]],
      shopRate: 0.9,
      district: 'health',
    },
    e: {
      fixed: [
        {
          at: -64.5,
          w: 14,
          d: 14,
          floors: 6,
          build: { wall: 'stone', color: 0xe2d8c6, trim: P.forest, roof: 'cornice', rooftop: 'garden', rooftopSign: 'SPORTS MEDICINE', shop: { name: 'RECORD ST CLINIC', kind: 'recovery', awning: P.forest, signColor: '#2f5d4a', window: 'performance' } },
        },
      ],
      shopRate: 0.9,
    },
    n: { shopRate: 0.5 },
    w: { shopRate: 0.7, floors: [6, 10] },
  });
  {
    const rc = buildings.find((b) => b.id === 'ne-s-1');
    if (rc) rc.shop = { name: 'RECOVERY', kind: 'recovery', awning: 0x1f8a83, signColor: '#173a36', window: 'performance' };
  }
  spot('kroc', 'kroc', kroc.x - 12.5, -39.4, 'none', 0, 3.4);
  spot('barbell-tape', '', kroc.x + 10, -39.6, 'barbell-tape', 0, 0);
  // health plaques along Biles Way and Record Street
  spot('biles', 'biles', 92.5, -38.6, 'trophy-tape', 0, 3.5);
  for (let i = 0; i < 8; i++) props.push({ kind: 'cone', x: 64 + (i % 4) * 3.5, z: -70.5 + Math.floor(i / 4) * 3 });
  landmarks.push({ id: 'kroc', name: 'Kroc Gym', x: kroc.x, z: kroc.z, stop: { x: kroc.door.x, z: -36.5, heading: Math.PI }, spot: 'kroc' });

  /* ================= E: The Market — labor and capitalism (Exhibit 03) ================= */
  const clubhouse = { x: 74.6, z: 16, w: 21.6, d: 13, door: { x: 74.6, w: 3 } };
  perimeter(E, 303, {
    floors: [6, 9],
    n: false,
    s: { shopRate: 1, district: 'stadium', fixed: [{ at: clubhouse.x, w: clubhouse.w, d: clubhouse.d, floors: 3, build: { wall: 'stone', color: 0x2c3a30, trim: 0xb89a5a, roof: 'cornice', rooftop: 'none', landmark: 'clubhouse' } }] },
    w: false,
    e: false,
  });
  landmarks.push({ id: 'clubhouse', name: 'The Clubhouse', x: clubhouse.x, z: clubhouse.z, stop: { x: 80, z: 29.4, heading: -Math.PI / 2 } });
  const football = { x: 70, z: -7.6, w: 41.6, d: 29.1, pw: 27, pd: 14.5, tunnel: { z: -7.6, w: 6 } };
  spot('athlete-asset', 'athlete-asset', 46.6, 13, 'athlete-asset', -Math.PI / 2, 4);
  items.push({ kind: 'kiosk', x: 46.6, z: 6.0, rot: -Math.PI / 2, label: 'TICKETS' }, { kind: 'cart', x: 46.6, z: 3.0, rot: -Math.PI / 2, label: 'HOT DOGS' }, { kind: 'cart', x: 92.6, z: 4.5, rot: Math.PI / 2, label: 'MERCH' });
  props.push({ kind: 'crate', x: 93.4, z: -12 }, { kind: 'crate', x: 94.2, z: -11 }, { kind: 'cone', x: 62, z: -8 }, { kind: 'cone', x: 66, z: -11 }, { kind: 'cone', x: 74, z: -5 });
  landmarks.push({ id: 'football', name: 'Football Stadium', x: football.x, z: football.z, stop: { x: 37.5, z: -7.6, heading: 0 } });

  /* ================= W: Iverson Lane — sports celebrity (Exhibit 04) ================= */
  perimeter(W, 404, {
    floors: [5, 9],
    n: { gaps: [[-82, -64], [-60, -44.5]], shopRate: 0.8 },
    e: {
      gaps: [[-23, -9.5]],
      fixed: [
        {
          at: -2,
          w: 14,
          d: 14,
          floors: 6,
          build: { wall: 'brick', color: P.brickLight, trim: P.offWhite, roof: 'parapet', rooftop: 'court', fireEscape: true, shop: { name: 'HALFTIME BARBERSHOP', kind: 'barber', awning: P.terracotta, signColor: '#a4523f', window: 'magazines' } },
        },
        { at: 12.5, w: 15, d: 16, floors: 4, build: { wall: 'stone', color: 0xd8cfbf, trim: 0x7a3b33, roof: 'cornice', rooftop: 'none', landmark: 'cinema' } },
      ],
      shopRate: 1,
      walls: { brick: 5, painted: 2, stone: 1 },
    },
    s: { shopRate: 0.9, gaps: [[-58, -44.5]] },
    w: { shopRate: 1, district: 'pacquiao' },
  });
  // the corner lot on Iverson Lane and Biles Way: the long-three court
  courts.push({ kind: 'half', x: -52, z: -15.5, w: 13, d: 11, rot: 0, variant: 'purple', fence: true, hoops: true, label: 'THE LONG THREE', art: 'arcs' });
  courts.push({ kind: 'basketball', x: -72, z: -4, w: 24, d: 13, rot: Math.PI / 2, variant: 'green', fence: true, hoops: true, label: 'TITLE IX COURT', art: 'ninth' });
  items.push({ kind: 'bleacher', x: -81.6, z: -4, rot: Math.PI / 2, scale: 1.0 }, { kind: 'lamp', x: -64.2, z: -17.6 }, { kind: 'lamp', x: -64.2, z: 8.4 }, { kind: 'lamp', x: -79.8, z: -17.6, rot: Math.PI }, { kind: 'speaker', x: -64.4, z: -4, rot: -Math.PI / 2 }, { kind: 'cart', x: -64.2, z: -22, rot: Math.PI, label: 'ICE POPS' });
  props.push({ kind: 'basketball', x: -50, z: -14 }, { kind: 'basketball', x: -72, z: 2 }, { kind: 'basketball', x: -41.4, z: 6 });
  spot('iverson', 'iverson', -42.2, -10.5, 'none', -Math.PI / 2, 3.2);
  spot('clark', 'clark', -42.2, -19.6, 'none', -Math.PI / 2, 3.2);
  spot('pacquiao', 'pacquiao', -97.8, -6, 'none', Math.PI / 2, 3.2);
  // celebrity posters repeat down the lane: the image multiplies, the person shrinks
  // walking west along Play Boulevard the same images multiply on the shop walls
  for (let i = 0, x = -60; x > -95; i++) {
    items.push({ kind: 'poster', x, z: 22.62, rot: 0, label: `celebrity-${i % 4}` });
    x -= Math.max(1.05, 4.2 - i * 0.35);
  }
  {
    // a rooftop billboard over Play Boulevard: one athlete, enormous
    const b = buildings.filter((x) => x.id.startsWith('w-s')).sort((a, c) => Math.abs(a.x + 76) - Math.abs(c.x + 76))[0];
    if (b) items.push({ kind: 'billboard', x: b.x, z: b.z + 2, rot: 0, label: 'celebrity', scale: 1.5, y: buildingHeight(b) + 0.4 });
  }

  /* ================= SE: The Stadium (Exhibit 05) ================= */
  const stadium = { x: 70, z: 67, w: 49, d: 38, pw: 30, pd: 19, tunnel: { z: 67, w: 5.5 } };
  courts.push({ kind: 'pitch', x: stadium.x, z: stadium.z, w: stadium.pw, d: stadium.pd, rot: 0 });
  // Suni Square: the fan plaza between the stadium and Play Boulevard
  for (let i = 0; i < 4; i++) items.push({ kind: 'flagpole', x: 56 + i * 4, z: 44.2, rot: 0, label: `flag-${i}`, color: [0xc8423a, 0x2f5d8a, 0xe0a92e, 0x2f6d4a, 0xefe3c8, 0x6a3d7a, 0x1f2a44, 0xd9772e, 0x3f8f7a][i] });
  items.push({ kind: 'kiosk', x: 58.4, z: 41.0, rot: 0, label: 'TICKETS' }, { kind: 'cart', x: 82, z: 40.4, rot: 0, label: 'HOT FOOD' }, { kind: 'cart', x: 89, z: 40.4, rot: 0, label: 'SCARVES' });
  items.push({ kind: 'camera', x: 59, z: 46.6, rot: Math.PI * 0.85 }, { kind: 'camera', x: 81, z: 46.6, rot: -Math.PI * 0.85 });
  props.push({ kind: 'soccer', x: 66, z: 40.5 }, { kind: 'soccer', x: 72, z: 66 }, { kind: 'soccer', x: 64, z: 70 });
  spot('suni', 'suni', 88.5, 25.4, 'none', 0, 3.4);
  spot('stadium-security', '', 70, 45, 'gate', 0, 0);
  spot('the-crowd', 'the-crowd', 93.6, 44.8, 'crowd', 0, 3.2);
  spot('odds-kiosk', '', 62.5, 40.9, 'betting-kiosk', 0, 0);
  spot('odds-kiosk-2', '', -45.6, -52.6, 'betting-kiosk', -Math.PI / 2, 0);
  landmarks.push({ id: 'stadium', name: 'The Stadium', x: stadium.x, z: stadium.z, stop: { x: 62, z: 36.5, heading: Math.PI / 2 } });

  /* ================= S: Social Media Block (Exhibit 06) ================= */
  perimeter(S, 606, {
    floors: [5, 8],
    depth: 10,
    n: {
      gaps: [[-4.5, 4.5]],
      fixed: [
        {
          at: -14,
          w: 16,
          d: 13,
          floors: 6,
          build: { wall: 'brick', color: P.brick, trim: P.offWhite, roof: 'parapet', fireEscape: true, shop: { name: 'THE DAILY FEED', kind: 'news', awning: P.dustyBlue, signColor: '#2f2d2b', window: 'social' } },
        },
      ],
      shopRate: 1,
    },
    s: { gaps: [[-4.5, 4.5]], shopRate: 0.8 },
    e: { district: 'stadium', shopRate: 1 },
    w: { district: 'park', shopRate: 0.6 },
  });
  {
    const r = rng(616);
    row(buildings, 's-lw', 'e', -4.5, 56, 72, { district: 'social', r, floors: [4, 6], depth: [8, 9.5], shopRate: 1, cornerStart: true, cornerEnd: true });
    row(buildings, 's-le', 'w', 4.5, 56, 72, { district: 'social', r, floors: [4, 6], depth: [8, 9.5], shopRate: 1, cornerStart: true, cornerEnd: true });
  }
  paths.push({ x0: -4.5, z0: 38, x1: 4.5, z1: 90, kind: 'paved' });
  const sx = 4.45;
  screens.push(
    { x: -14, y: 6.2, z: 41.4, w: 4.2, h: 2.6, rot: Math.PI, stage: 1, content: 'game' },
    { x: -sx, y: 4.2, z: 52, w: 3.2, h: 2.4, rot: Math.PI / 2, stage: 2, content: 'screenshot' },
    { x: sx, y: 4.6, z: 58, w: 3.6, h: 2.6, rot: -Math.PI / 2, stage: 3, content: 'feed' },
    { x: -sx, y: 4.8, z: 63, w: 4.4, h: 2.8, rot: Math.PI / 2, stage: 4, content: 'compare' },
    { x: sx, y: 7.6, z: 65, w: 3, h: 2.2, rot: -Math.PI / 2, stage: 5, content: 'spread' },
    { x: -sx, y: 8.2, z: 70, w: 3, h: 2.2, rot: Math.PI / 2, stage: 5, content: 'spread' },
    { x: sx, y: 3.8, z: 72, w: 3.4, h: 2.2, rot: -Math.PI / 2, stage: 5, content: 'spread' },
    { x: -sx, y: 11.2, z: 60, w: 3.4, h: 2.4, rot: Math.PI / 2, stage: 5, content: 'feed' },
    { x: sx, y: 11.6, z: 69, w: 3.4, h: 2.4, rot: -Math.PI / 2, stage: 5, content: 'compare' },
    { x: -sx, y: 4.2, z: 74, w: 3.2, h: 2.4, rot: Math.PI / 2, stage: 6, content: 'verdict' },
    { x: sx, y: 6.4, z: 52, w: 2.8, h: 2, rot: -Math.PI / 2, stage: 6, content: 'verdict' },
    { x: 0, y: 5.6, z: 88.6, w: 6, h: 3, rot: Math.PI, stage: 6, content: 'verdict' },
  );
  items.push({ kind: 'busShelter', x: 10, z: 39.6, rot: Math.PI, label: 'phone' });
  items.push({ kind: 'billboard', x: 0, z: 89.2, rot: Math.PI, label: 'frame' });
  const socialTriggers = [
    { x: -12, z: 35, r: 9, stage: 1 },
    { x: 0, z: 48, r: 6, stage: 2 },
    { x: 0, z: 56, r: 6, stage: 3 },
    { x: 0, z: 62, r: 6, stage: 4 },
    { x: 0, z: 69, r: 6, stage: 5 },
    { x: 0, z: 77, r: 7, stage: 6 },
  ];

  /* ================= SW: Athlete Activism Plaza + Humanity Park (Exhibit 07) ================= */
  const plaza = { x0: SW.lot.x0 - 1, x1: SW.lot.x1 + 1, z0: SW.lot.z0 - 1, z1: 61 };
  const park = { x0: SW.lot.x0 - 1, x1: SW.lot.x1 + 1, z0: 61, z1: SW.lot.z1 + 1 };
  const sculpture = { x: SW.cx, z: (park.z0 + park.z1) / 2 + 1 };
  walls.push({ x: -70, z: 59.4, w: 30, d: 0.8, h: 5.6, mural: 'wall-of-names', facing: 'n' });
  spot('wall-of-names', 'wall-of-names', -70, 55.5, 'none', 0, 7);
  spot('edwards', 'edwards', -60, 48.5, 'podium', 0, 5);
  spot('athlete-activist', 'athlete-activist', -84, 48, 'activist', 0, 4);
  for (const [x, z] of [[-93, 44], [-47, 44], [-93, 57], [-47, 57]] as const) items.push({ kind: 'lamp', x, z });
  items.push({ kind: 'speaker', x: -50, z: 52, rot: -Math.PI / 2 });
  landmarks.push({ id: 'activism', name: 'Athlete Activism Plaza', x: -70, z: 50, stop: { x: -70, z: 36.5, heading: Math.PI / 2 }, spot: 'edwards' });
  {
    const r = rng(707);
    for (let i = 0; i < 70; i++) {
      const x = r.range(park.x0 + 2, park.x1 - 2);
      const z = r.range(park.z0 + 2, park.z1 - 2);
      if (Math.hypot(x - sculpture.x, z - sculpture.z) < 10) continue;
      if (Math.abs(x - sculpture.x) < 3.4 || Math.abs(z - sculpture.z) < 3.4) continue;
      items.push({ kind: 'tree', x, z, scale: r.range(0.95, 1.45) });
    }
    paths.push({ x0: park.x0, z0: sculpture.z - 2.6, x1: park.x1, z1: sculpture.z + 2.6, kind: 'gravel' });
    paths.push({ x0: sculpture.x - 2.6, z0: park.z0, x1: sculpture.x + 2.6, z1: park.z1, kind: 'gravel' });
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + Math.PI / 8;
      items.push({ kind: 'bench', x: sculpture.x + Math.cos(ang) * 8.5, z: sculpture.z + Math.sin(ang) * 8.5, rot: -ang + Math.PI / 2 });
    }
    ramps.push({ x: SW.cx + 18, z: sculpture.z + 8, len: 6, wid: 4, h: 1.1, rot: 0 });
    props.push({ kind: 'soccer', x: SW.cx - 12, z: sculpture.z + 6 });
  }

  /* ================= NW: The Playground — sport is also play ================= */
  perimeter(NW, 909, {
    floors: [6, 10],
    n: { shopRate: 0.5 },
    w: { shopRate: 0.8, district: 'pacquiao' },
    s: false,
    e: false,
  });
  const playground = { x0: -82, x1: NW.lot.x1, z0: -73.5, z1: NW.lot.z1 };
  courts.push({ kind: 'half', x: -73, z: -51, w: 13, d: 11, rot: 0, variant: 'blue', fence: false, hoops: true, art: 'play-a' });
  courts.push({ kind: 'half', x: -57, z: -51, w: 13, d: 11, rot: Math.PI, variant: 'blue', fence: false, hoops: true, art: 'play-b' });
  courts.push({ kind: 'soccer', x: -62, z: -66, w: 20, d: 11, rot: 0, fence: true, cage: true, art: 'cage' });
  courts.push({ kind: 'handball', x: -77, z: -64, w: 5, d: 7, rot: Math.PI / 2 });
  paths.push({ x0: -82, z0: -73.5, x1: -44.5, z1: -41.5, kind: 'rubber' });
  ramps.push({ x: -49, z: -66, len: 5, wid: 3.2, h: 0.9, rot: Math.PI / 2 }, { x: -49, z: -60, len: 5, wid: 3.2, h: 0.9, rot: -Math.PI / 2 });
  items.push({ kind: 'bleacher', x: -65, z: -44.5, rot: Math.PI, scale: 0.8 });
  items.push({ kind: 'cart', x: -47.5, z: -44, rot: -Math.PI / 2, label: 'ICE POPS' });
  items.push({ kind: 'speaker', x: -80.5, z: -45, rot: Math.PI / 2 });
  for (const [x, z] of [[-46.5, -71.5], [-46.5, -55.5]] as const) items.push({ kind: 'tree', x, z, scale: 1.1 });
  items.push({ kind: 'hoop', x: -80.2, z: -72.6, rot: 0, label: 'hidden' });
    props.push({ kind: 'soccer', x: -62, z: -66 }, { kind: 'basketball', x: -71, z: -49 }, { kind: 'basketball', x: -58, z: -52 });
    landmarks.push({ id: 'playground', name: 'The Playground', x: -64, z: -58, stop: { x: -60, z: -36.5, heading: -Math.PI / 2 }, spot: undefined });

  /* ---------- exhibit stops (kept clear of furniture) ---------- */
  const exhibitStops: { x: number; z: number }[] = [];
  exhibitStops.push({ x: 62, z: -41 }, { x: -72, z: -25 }, { x: 42, z: -7.6 }, { x: 18, z: -40 }, { x: 0, z: 40 }, { x: 80, z: 40 }, { x: 86, z: 40 }, { x: 92, z: 40 }, { x: 41, z: 74 }, { x: 41, z: 82 }, { x: 46, z: 38 });
  const keepClear: { x: number; z: number }[] = [...exhibitStops, ...spots.map((s) => ({ x: s.x, z: s.z })), { x: kroc.door.x, z: -39 }, { x: 43, z: stadium.tunnel.z }];

  /* ---------- the edge of the city: a backdrop row, then a skyline beyond the playable zone ---------- */
  {
    const r = rng(1234);
    const o = { district: 'center', r, floors: [6, 12] as [number, number], depth: [12, 14] as [number, number], backdrop: true, shopRate: 0, setbackRate: 0.5 };
    const X = EDGE.x;
    const Z = EDGE.z;
    row(buildings, 'out-n', 's', -Z, -X - 14, X + 14, o);
    row(buildings, 'out-s', 'n', Z, -X - 14, X + 14, o);
    row(buildings, 'out-w', 'e', -X, -Z, Z, o);
    row(buildings, 'out-e', 'w', X, -Z, Z, o);
  }
  const skyline: Tower[] = [];
  {
    const r = rng(4321);
    const colors = [0xcfc6b8, 0xb8a58e, 0x8f5a48, 0x9fa6a8, 0xd9cdb6, 0x7a4b3d, 0xbdb3a3, 0x7d8a90, 0xc4b49a, 0xa88a6e];
    for (let ring = 0; ring < 3; ring++) {
      const R0 = 150 + ring * 55;
      const n = 30 + ring * 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r.range(-0.04, 0.04);
        // a squarish ring so it follows the grid
        const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const d = R0 * Math.min(sq, 1.35) + r.range(-10, 10);
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        const tall = r.chance(0.18 + ring * 0.08);
        skyline.push({
          x,
          z,
          w: r.range(14, 26),
          d: r.range(14, 24),
          h: tall ? r.range(70, 140 + ring * 30) : r.range(28, 60),
          color: r.pick(colors),
          crown: tall ? r.pick(['stepped', 'spire', 'flat'] as const) : r.pick(['flat', 'tank', 'tank'] as const),
        });
      }
    }
  }

  /* ---------- the elevated line above Record Street, and the subway below ---------- */
  stations.push({ id: 'el-record', name: 'RECORD ST', x: EL_X, z: 4, rot: 0, lines: ['labor', 'power'] });
  const sub = (id: string, name: string, x: number, z: number, rot: number, lines: LineId[]) => {
    stations.push({ id, name, x, z, rot, lines });
    items.push({ kind: 'subway', x, z, rot, label: id });
    spot(id, 'subway', x, z, 'none', rot, 3);
  };
  sub('sub-chilos', 'CHILO’S SQ', -21, 24.3, Math.PI / 2, ['play', 'media']);
  sub('sub-kroc', 'BILES WAY', 84, -39.8, Math.PI / 2, ['body']);
  sub('sub-stadium', 'SUNI SQ', 94, 39.8, Math.PI / 2, ['power', 'play', 'labor']);
  sub('sub-market', 'LABOR LANE', 42.8, 14, 0, ['labor']);
  sub('sub-tech', 'TECH', -21, -39.8, Math.PI / 2, ['power', 'media']);
  sub('sub-playground', 'THE PLAYGROUND', -42.8, -84, 0, ['play']);
  sub('sub-park', 'ACTIVISM PLAZA', -42.8, 74, 0, ['power', 'play']);

  /* ---------- street furniture along every street ---------- */
  {
    const r = rng(555);
    const nearClear = (x: number, z: number, d = 6.5) => keepClear.some((s) => Math.hypot(s.x - x, s.z - z) < d);
    const along = ROAD_HALF + 1.0;
    for (const zs of STREET_Z) {
      for (const side of [-1, 1]) {
        const z = zs + side * along;
        if (Math.abs(z) > BOUNDS.z1) continue;
        for (let x = -102; x <= 102; x += 10) {
          if (STREET_X.some((sx) => Math.abs(sx - x) < 10)) continue;
          if (nearClear(x, z)) continue;
          if (zs === 32 && side < 0 && x > -26 && x < 26) continue; // Chilo's Square stays open to the boulevard
          const lamp = (Math.round(x / 10) + side) % 3 === 0;
          items.push({ kind: lamp ? 'lamp' : 'tree', x: x + r.range(-0.8, 0.8), z, rot: side > 0 ? 0 : Math.PI, scale: lamp ? 1 : r.range(0.85, 1.1) });
        }
      }
    }
    for (const xs of STREET_X) {
      for (const side of [-1, 1]) {
        const x = xs + side * along;
        if (Math.abs(x) > BOUNDS.x1) continue;
        for (let z = -92; z <= 92; z += 10) {
          if (STREET_Z.some((sz) => Math.abs(sz - z) < 10)) continue;
          if (nearClear(x, z)) continue;
          if (xs === EL_X) {
            if ((Math.round(z / 10) + side) % 2 === 0) items.push({ kind: 'lamp', x, z, rot: side > 0 ? Math.PI / 2 : -Math.PI / 2 });
            continue;
          }
          const lamp = (Math.round(z / 10) + side) % 3 === 0;
          items.push({ kind: lamp ? 'lamp' : 'tree', x, z: z + r.range(-0.8, 0.8), rot: side > 0 ? Math.PI / 2 : -Math.PI / 2, scale: lamp ? 1 : r.range(0.85, 1.1) });
        }
      }
    }
    // street signs and traffic signals at every intersection
    for (const xs of STREET_X)
      for (const zs of STREET_Z) {
        if (Math.abs(xs) < 100 || Math.abs(zs) < 90) {
          items.push({ kind: 'signal', x: xs - ROAD_HALF - 0.8, z: zs + ROAD_HALF + 0.8, rot: 0, label: 'ns' });
          items.push({ kind: 'signal', x: xs + ROAD_HALF + 0.8, z: zs - ROAD_HALF - 0.8, rot: Math.PI, label: 'ns' });
          items.push({ kind: 'signal', x: xs - ROAD_HALF - 0.8, z: zs - ROAD_HALF - 0.8, rot: Math.PI / 2, label: 'ew' });
          items.push({ kind: 'signal', x: xs + ROAD_HALF + 0.8, z: zs + ROAD_HALF + 0.8, rot: -Math.PI / 2, label: 'ew' });
        }
      }
    // sidewalk details: hydrants, meters, news boxes, bins, bike racks, steam, and parked cars at the kerb
    const details: StaticKind[] = ['hydrant', 'trash', 'mailbox', 'meter', 'meter', 'newsbox', 'bikeRack', 'electrical', 'bench', 'steam'];
    const carColors = [P.dustyBlue, P.mustard, P.forest, P.terracotta, P.cream, 0x2f2d2b, 0xb5463a, 0xd8d3c8, 0x37526a];
    for (let i = 0; i < 380; i++) {
      const alongX = r.chance(0.5);
      const parked = r.chance(0.5);
      const kind: StaticKind = parked ? 'parkedCar' : r.pick(details);
      if (alongX) {
        const zs = r.pick(STREET_Z);
        const side = r.chance(0.5) ? -1 : 1;
        const x = r.range(-100, 100);
        const z = parked ? zs + side * (ROAD_HALF - 1.25) : kind === 'steam' ? zs + side * 1.8 : zs + side * (ROAD_HALF + 2.3);
        if (Math.abs(z) > BOUNDS.z1 - 1) continue;
        if (STREET_X.some((sx) => Math.abs(sx - x) < 12) || nearClear(x, zs + side * 7, 7)) continue;
        if (zs === 32 && side < 0 && x > -26 && x < 26 && !parked) continue;
        items.push({ kind, x, z, rot: parked ? Math.PI / 2 : side > 0 ? 0 : Math.PI, color: r.pick(carColors) });
      } else {
        const xs = r.pick(STREET_X);
        const side = r.chance(0.5) ? -1 : 1;
        const z = r.range(-92, 92);
        const x = parked ? xs + side * (ROAD_HALF - 1.25) : kind === 'steam' ? xs + side * 1.8 : xs + side * (ROAD_HALF + 2.3);
        if (Math.abs(x) > BOUNDS.x1 - 1) continue;
        if (xs === EL_X && parked) continue;
        if (STREET_Z.some((sz) => Math.abs(sz - z) < 12) || nearClear(xs + side * 7, z, 7)) continue;
        items.push({ kind, x, z, rot: parked ? 0 : side > 0 ? Math.PI / 2 : -Math.PI / 2, color: r.pick(carColors) });
      }
    }
    // keep parked cars apart from each other
    const cars = items.filter((i) => i.kind === 'parkedCar');
    for (let i = cars.length - 1; i >= 0; i--) {
      if (cars.slice(0, i).some((o) => Math.hypot(o.x - cars[i].x, o.z - cars[i].z) < 5.5)) items.splice(items.indexOf(cars[i]), 1);
    }
    // alley dumpsters
    for (const [x, z, rot] of [[-72, -38, 0], [10, -84, 0], [78, 6, -Math.PI / 2], [-48, 32.5, 0], [24, 77, Math.PI / 2], [-60, 6, Math.PI / 2]] as const) {
      if (!nearClear(x, z, 4)) items.push({ kind: 'dumpster', x, z, rot, color: r.pick([P.forest, 0x37526a, 0x5f7f6a]) });
    }
  }

  /* ---------- exhibits ---------- */
  // exhibits are numbered in the author's order; every other place is a landmark (0)
  const num = (id: PlaceId) => EXHIBITS.filter((e) => e.enabled).findIndex((e) => e.place === id) + 1;
  const place = (id: PlaceId, _n: number, district: string, stop: [number, number, number], box: [number, number, number, number, number], totem: [number, number, number], radius: number) =>
    exhibits.push({
      id,
      n: num(id),
      district,
      stop: { x: stop[0], z: stop[1], heading: stop[2] },
      box: { x: box[0], z: box[1], w: box[2], d: box[3], h: box[4] },
      view: { tx: box[0], ty: Math.min(6, box[4] / 2), tz: box[1], px: stop[0] + (stop[0] - box[0]) * 0.4, py: 14, pz: stop[1] + (stop[1] - box[1]) * 0.4 },
      totem: { x: totem[0], z: totem[1], rot: totem[2] },
      radius,
    });
  place('spectacle', 1, C.name, [-6.5, 11, Math.PI], [chilos.x, chilos.z, chilos.w, chilos.d, 11], [3.6, 2.2, 0], 7.5);
  place('global-game', 2, SE.name, [62, 36.5, Math.PI / 2], [stadium.x, stadium.z, stadium.w, stadium.d, 15], [75.6, 45.4, Math.PI], 12);
  place('build-body', 3, NE.name, [kroc.door.x, -36.5, Math.PI], [kroc.x, kroc.z, kroc.w, kroc.d, 11], [kroc.door.x + 6.4, -40.1, 0], 9);
  place('who-protects', 4, W.name, [-72, -29, Math.PI], [-72, -4, 13, 24, 4], [-64.4, -20.4, Math.PI], 10);
  place('surface', 5, E.name, [39, football.z, 0], [football.x, football.z, football.w, football.d, 14], [46.4, football.z - 5.4, -Math.PI / 2], 10);
  place('clubhouse', 6, E.name, [80, 29.4, -Math.PI / 2], [clubhouse.x, clubhouse.z, clubhouse.w, clubhouse.d, 12], [83.6, 24.0, 0], 8);
  place('attention', 7, S.name, [0, 37, 0], [0, 58, 9, 32, 12], [3.9, 41.2, Math.PI], 8);
  place('ratings', 8, N.name, [18, -36.5, Math.PI / 2], [19, -49, 8, 8, 6], [13.4, -40.2, 0], 9);
  place('person', 9, SW.name, [sculpture.x + 6, sculpture.z - 9, Math.atan2(-6, 9)], [sculpture.x, sculpture.z, 8, 8, 6], [sculpture.x + 3.4, sculpture.z - 6.4, Math.PI], 11);
  for (const e of exhibits) if (e.n) items.push({ kind: 'totem', x: e.totem.x, z: e.totem.z, rot: e.totem.rot, label: String(e.n) });

  /* ---------- people ---------- */
  {
    const r = rng(77);
    const clothes = [P.forest, P.terracotta, P.dustyBlue, P.mustard, 0x6a3d7a, P.charcoal, 0xc8423a, P.cream, 0x1f2a44, 0xe07a2e];
    // pickup games
    npcs.push({ kind: 'shooter', x: 13.5, z: -2, rot: 0, color: P.mustard }, { kind: 'shooter', x: 11, z: 12, rot: Math.PI, color: P.forest }, { kind: 'shooter', x: 16, z: 15, rot: Math.PI, color: 0xc8423a });
    npcs.push({ kind: 'shooter', x: -50, z: -13, rot: Math.PI, color: 0xc8423a }, { kind: 'shooter', x: -73.5, z: -13.4, rot: Math.PI, color: 0xe8742c }, { kind: 'shooter', x: -70, z: 5.2, rot: 0, color: 0x6a3d7a });
    npcs.push({ kind: 'shooter', x: -71, z: -48, rot: Math.PI, color: 0x1f2a44 }, { kind: 'shooter', x: -59, z: -53, rot: 0, color: 0xe07a2e });
    // Chilo's patio and the square
    npcs.push({ kind: 'sitter', x: -14, z: 1.9, rot: 0, color: P.forest }, { kind: 'sitter', x: -10, z: 2.7, rot: 0, color: P.mustard }, { kind: 'sitter', x: 2, z: 2.9, rot: 0, color: 0x37526a });
    npcs.push({ kind: 'watcher', x: 4.2, z: 6.5, rot: Math.PI / 2, color: P.terracotta }, { kind: 'watcher', x: 4.2, z: 11, rot: Math.PI / 2, color: P.dustyBlue });
    // the gym, the tracking lane, the skate bowl
    npcs.push({ kind: 'lifter', x: kroc.x - kroc.w / 2 + 3.6, z: kroc.z - 4.2, rot: -Math.PI / 2, color: 0xc8423a }, { kind: 'lifter', x: kroc.x - kroc.w / 2 + 3.6, z: kroc.z + 0.4, rot: -Math.PI / 2, color: P.forest }, { kind: 'lifter', x: kroc.x - 2, z: kroc.z - 6.9, rot: 0, color: 0x6a3d7a });
    npcs.push({ kind: 'jogger', x: 15, z: -55, rot: 0, path: [[15, -55], [23.5, -55], [23.5, -43.5], [15, -43.5]], color: P.mustard });
    npcs.push({ kind: 'skater', x: -49, z: -63, rot: 0, path: [[-49, -69], [-49, -57]], color: 0x1f2a44 });
    for (let i = 0; i < 18; i++) {
      const vertical = r.chance(0.45);
      const s = r.pick([-70, -10, 10, 70]);
      const st = vertical ? r.pick(STREET_X.slice(1, 3)) : r.pick(STREET_Z.slice(1, 3));
      const side = r.chance(0.5) ? 1 : -1;
      const off = st + side * (ROAD_HALF + 2.3);
      const path: [number, number][] = vertical ? [[off, s - 20], [off, s + 20]] : [[s - 22, off], [s + 22, off]];
      npcs.push({ kind: 'walker', x: path[0][0], z: path[0][1], rot: 0, path, color: r.pick(clothes) });
    }
    npcs.push({ kind: 'jogger', x: park.x0 + 3, z: park.z0 + 3, rot: 0, path: [[park.x0 + 3, park.z0 + 3], [park.x1 - 3, park.z0 + 3], [park.x1 - 3, park.z1 - 3], [park.x0 + 3, park.z1 - 3]], color: P.dustyBlue });
    for (let i = 0; i < 6; i++) npcs.push({ kind: 'supporter', x: 50 + i * 7, z: 40, rot: Math.PI, path: [[47 + i * 7, 40], [55 + i * 7, 40]], color: i % 2 ? 0xc8423a : P.cream });
    // delivery cyclists ride the streets
    npcs.push({ kind: 'cyclist', x: -35 + 3, z: -90, rot: 0, path: [[-32, -90], [-32, 90]], color: 0xc8423a });
    npcs.push({ kind: 'cyclist', x: 90, z: 33.4, rot: 0, path: [[95, 33.4], [-95, 33.4]], color: P.mustard });
    npcs.push({ kind: 'cyclist', x: -90, z: -32 - 3, rot: 0, path: [[-95, -35], [95, -35]], color: 0x2f6d4a });
  }

  /* ---------- gatherings ---------- */
  const crowd: CrowdSpot[] = [];
  {
    const r = rng(3131);
    const W = -Math.PI / 2;
    const E = Math.PI / 2;
    const line = (n: number, x0: number, z0: number, x1: number, z1: number, rot: number, poses: CrowdSpot['pose'][], o: Partial<CrowdSpot> = {}) => {
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        crowd.push({ x: x0 + (x1 - x0) * t + r.range(-0.25, 0.25), z: z0 + (z1 - z0) * t + r.range(-0.25, 0.25), rot: rot + r.range(-0.25, 0.25), pose: r.pick(poses), ...o });
      }
    };
    /** a knot of people facing each other */
    const knot = (x: number, z: number, n: number, poses: CrowdSpot['pose'][] = ['talk', 'stand', 'crossed', 'talk'], R = 0.75) => {
      const a0 = r.range(0, 6);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2;
        crowd.push({ x: x + Math.sin(a) * R, z: z + Math.cos(a) * R, rot: a + Math.PI + r.range(-0.2, 0.2), pose: r.pick(poses) });
      }
    };
    // Claiborne Court: along the fence, waiting for next
    line(8, 4.1, -5, 4.1, 17, E, ['lean', 'crossed', 'stand', 'phone', 'cheer', 'crossed']);
    line(6, 23.2, -4, 23.2, 16, W, ['crossed', 'stand', 'cheer', 'point']);
    // Chilo's
    knot(-1.8, 5.4, 4);
    knot(-12.6, 5.6, 3);
    knot(3.0, 10.4, 3);
    crowd.push({ x: -5.9, z: 1.6, rot: 0.2, pose: 'lean' }, { x: -4.4, z: 1.5, rot: -0.3, pose: 'phone' });
    // two people in rival jerseys sharing a hot dog
    crowd.push({ x: 0.2, z: 17.2, rot: 0.9, pose: 'talk', color: 0xc8342f }, { x: 1.2, z: 16.7, rot: -2.0, pose: 'talk', color: 0x0a4f9e });
    for (const [x, z] of [[-12.4, 12.4], [-11.6, 12.4], [-2.4, 12.4]] as const) crowd.push({ x, z, rot: 0, pose: 'sit' });
    // Title IX court and the Long Three
    line(7, -63.4, -13, -63.4, 5, W, ['cheer', 'crossed', 'stand', 'point', 'cheer']);
    for (let i = 0; i < 16; i++) crowd.push({ x: -81.2 - Math.floor(i / 8) * 0.7, z: -9 + (i % 8) * 1.25, rot: E, pose: i % 3 ? 'sit' : 'cheer', y: i < 8 ? 0.3 : 0.75, kid: i % 5 === 2 });
    line(9, -64.6, -11, -64.6, 4, W, ['cheer', 'cheer', 'point', 'stand']);
    line(5, -43.4, -19, -43.4, -11.5, W, ['phone', 'crossed', 'cheer', 'lean']);
    // the line for the Palace
    line(8, -40.8, 7.5, -40.8, 18.5, Math.PI, ['stand', 'phone', 'talk', 'crossed']);
    // the Playground
    for (let i = 0; i < 6; i++) crowd.push({ x: -67.4 + i * 0.95, z: -44.2, rot: Math.PI, pose: 'sit', kid: i % 3 === 1, y: 0.1 });
    line(5, -78.8, -46.5, -78.8, -55, E, ['crossed', 'stand', 'phone', 'cheer']);
    knot(-49.5, -47, 4, ['talk', 'cheer', 'stand']);
    line(4, -60.5, -58.6, -55, -58.6, Math.PI, ['cheer', 'lean', 'crossed']);
    // an old hand teaching a child to shoot on the side hoop
    crowd.push({ x: -79.4, z: -69.6, rot: Math.PI + 0.2, pose: 'point', old: true, color: 0xf5ecd8 }, { x: -80.4, z: -70.4, rot: Math.PI, pose: 'cheer', kid: true, color: 0xf2b62f });
    knot(-64, -46.8, 3, ['cheer', 'talk', 'cheer']);
    // stadium square on match day
    for (let i = 0; i < 9; i++) knot(50 + i * 5.2 + r.range(-1, 1), r.pick([39.6, 42.6, 43.2]), r.int(2, 4), ['cheer', 'talk', 'stand', 'cheer', 'phone']);
    line(5, 46.4, 41.8, 46.4, 44.8, E, ['stand', 'phone', 'crossed']);
    // the plaza: listening
    for (let i = 0; i < 13; i++) {
      const a = -0.9 + (i / 12) * 1.8;
      const R = 7.4 + (i % 2) * 1.5;
      crowd.push({ x: -60 + Math.sin(a) * R, z: 48.5 - Math.cos(a) * R, rot: -a, pose: r.pick(['stand', 'crossed', 'cheer', 'phone', 'stand']) });
    }
    knot(-76, 41.4, 3);
    // Kroc Gym and the recovery centre next door
    knot(54.5, -38.6, 3, ['talk', 'crossed', 'stand']);
    line(3, 68.5, -39.6, 72.5, -39.6, 0, ['lean', 'phone', 'crossed']);
    crowd.push({ x: 80.6, z: -39.4, rot: 0, pose: 'sit' }, { x: 81.6, z: -39.4, rot: 0.2, pose: 'sit' });
    // Tech: heads down
    line(6, 13.6, -40, 23, -40, 0, ['phone', 'phone', 'stand']);
    // Social Media Block: more phones the further you go
    for (let i = 0; i < 14; i++) crowd.push({ x: (i % 2 ? 1 : -1) * r.range(2.4, 3.6), z: 46 + i * 2.4, rot: r.range(0, 6), pose: r.chance(0.35 + i * 0.05) ? 'phone' : 'talk' });
    // Market and Labor Lane
    knot(46.4, -14, 4, ['cheer', 'talk', 'stand']);
    knot(47, -2.4, 3);
    knot(40.8, 4, 3);
    line(4, 60, 24.6, 74, 24.6, 0, ['phone', 'talk', 'stand', 'crossed']);
    // Pacquiao Street
    knot(-98.2, -13, 4);
    knot(-98, 4, 3);
    // the pavements everywhere: pairs, phones, people waiting to cross
    for (const zs of STREET_Z.slice(1, 3))
      for (const side of [-1, 1])
        for (let x = -92; x <= 92; x += 11.5) {
          if (STREET_X.some((sx) => Math.abs(sx - x) < 11)) continue;
          knot(x + r.range(-3, 3), zs + side * (ROAD_HALF + r.range(1.6, 2.6)), r.pick([1, 2, 2, 3]), ['talk', 'phone', 'stand', 'crossed', 'point']);
        }
    for (const xs of STREET_X.slice(1, 3))
      for (const side of [-1, 1])
        for (let z = -84; z <= 84; z += 12.5) {
          if (STREET_Z.some((sz) => Math.abs(sz - z) < 11)) continue;
          knot(xs + side * (ROAD_HALF + r.range(1.6, 2.6)), z + r.range(-3, 3), r.pick([1, 2, 2, 3]), ['talk', 'phone', 'stand', 'lean', 'crossed']);
        }
    // inside Kroc Gym: round the octagon, at the ring, at the bags, under the office
    {
      const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
      const cx = 62;
      const cz = -53;
      for (const [x, z, pose] of [[56.4, -50.4, 'cheer'], [57.4, -47.9, 'point'], [66.9, -48.4, 'cheer'], [67.7, -51.0, 'talk'], [62.6, -46.9, 'crossed'], [60.6, -47.2, 'phone'], [56.2, -55.8, 'crossed']] as const)
        crowd.push({ x, z, rot: face(x, z, cx, cz), pose });
      crowd.push({ x: 68.8, z: -61.6, rot: face(68.8, -61.6, 72.4, -59.6), pose: 'point' }, { x: 71.0, z: -53.9, rot: Math.PI, pose: 'stand' }, { x: 74.2, z: -53.9, rot: Math.PI, pose: 'talk' }, { x: 59.2, z: -62.6, rot: 0, pose: 'crossed' });
    }
    // more of the square
    knot(-9.5, 8.2, 4, ['cheer', 'talk', 'phone', 'stand']);
    knot(-3.6, 17.6, 3, ['talk', 'cheer', 'stand']);
    knot(-11.4, 16.4, 3, ['phone', 'talk', 'crossed']);
    line(6, -13.6, 23.4, 1.4, 23.4, Math.PI, ['stand', 'phone', 'talk', 'crossed']);
    // the football ground on game day
    line(9, 46.2, -20, 46.2, -11.5, E, ['cheer', 'stand', 'phone', 'talk']);
    line(7, 46.4, -3.4, 46.4, 5.5, E, ['cheer', 'talk', 'phone']);
    // the park
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      if (i % 2) crowd.push({ x: sculpture.x + Math.cos(ang) * 8.5, z: sculpture.z + Math.sin(ang) * 8.5, rot: Math.atan2(-Math.cos(ang), -Math.sin(ang)), pose: 'sit' });
    }
  }

  // nobody stands in the road or inside a wall
  for (const c of crowd) {
    for (const sx of STREET_X) if (Math.abs(c.x - sx) < ROAD_HALF + 0.5) c.x = sx + Math.sign(c.x - sx || 1) * (ROAD_HALF + 0.5);
    for (const sz of STREET_Z) if (Math.abs(c.z - sz) < ROAD_HALF + 0.5) c.z = sz + Math.sign(c.z - sz || 1) * (ROAD_HALF + 0.5);
  }
  for (let i = crowd.length - 1; i >= 0; i--) {
    const c = crowd[i];
    if (buildings.some((b) => { const f = footprint(b); return c.x > f.x0 - 0.3 && c.x < f.x1 + 0.3 && c.z > f.z0 - 0.3 && c.z < f.z1 + 0.3; })) crowd.splice(i, 1);
  }

  const grounds: GroundPaint[] = [
    { art: 'square', x: -5.5, z: 13.2, w: 19, d: 13 },
    { art: 'crossing', x: -35, z: 41.2, w: 11.4, d: 3.4, road: true },
    { art: 'crossing', x: -35, z: 22.8, w: 11.4, d: 3.4, road: true },
    { art: 'crossing', x: 35, z: 41.2, w: 11.4, d: 3.4, road: true },
    { art: 'crossing', x: 35, z: -22.8, w: 11.4, d: 3.4, road: true },
    { art: 'crossing', x: -35, z: -22.8, w: 11.4, d: 3.4, road: true },
    { art: 'gather', x: -35, z: 32, w: 11.6, d: 11.6, road: true },
    { art: 'gather', x: 35, z: -32, w: 11.6, d: 11.6, road: true },
    { art: 'square', x: 35, z: 32, w: 11.6, d: 11.6, road: true },
    { art: 'square', x: -35, z: -32, w: 11.6, d: 11.6, road: true },
    { art: 'crossing', x: 35, z: -41.2, w: 11.4, d: 3.4, road: true },
    { art: 'crossing', x: -35, z: -41.2, w: 11.4, d: 3.4, road: true },
    { art: 'gather', x: 46.8, z: -8, w: 4.4, d: 8, rot: 0 },
    { art: 'square', x: 19, z: -44.4, w: 10, d: 5 },
    { art: 'fans', x: -70, z: 41.6, w: 44, d: 4.6, rot: Math.PI },
    { art: 'gather', x: -60, z: 48.5, w: 20, d: 18 },
    { art: 'track', x: -83, z: 49.5, w: 22, d: 19 },
    { art: 'fans', x: 72, z: 41.6, w: 44, d: 4.6, rot: Math.PI },
    { art: 'stencilHuman', x: sculpture.x + 4.8, z: sculpture.z + 5.4, w: 2.2, d: 3.2, rot: -0.7 },
    { art: 'fistShadow', x: -56.6, z: 45.4, w: 3.4, d: 6.4, rot: -0.93 },
    { art: 'chalk', x: -46.8, z: -60, w: 4, d: 6, rot: 0.1 },
    { art: 'chalk', x: 28.6, z: 12, w: 2.8, d: 5, rot: -0.05 },
  ];

  // more height: ordinary buildings rise a storey or two, and a few corners become landmarks
  for (const b of buildings) {
    if (b.backdrop || b.landmark || b.wall === 'brownstone' || b.wall === 'wood') continue;
    // painted walls keep the height they were composed for
    // (the hand murals were composed for the final heights, so their towers still grow)
    if (HERO_SPEC.some((h) => h.ids.includes(b.id) && !h.key.startsWith('power-hand'))) continue;
    const r = rng(hashId(b.id) ^ 0x77);
    if (b.floors < 8) b.floors += r.chance(0.55) ? 2 : 1;
    else if (b.floors < 12 && r.chance(0.22)) {
      b.floors += 5;
      b.setback = { floor: Math.round(b.floors * 0.6), inset: 2 };
    }
  }
  assignStyles(buildings);
  const heroes = placeHeroes(buildings);
  // (after the heights are final)
  // fight-night billboards on two low roofs: over Chilo's Square and down Biles Way
  // the roofs that carry a billboard or a lounge keep nothing else up there
  for (const id of ['c-n-3', 'ne-s-2', 'w-w-1', 'c-n-4', 's-e-0']) {
    const b = buildings.find((x) => x.id === id);
    if (b) b.rooftop = 'none';
  }
  for (const id of ['c-n-3', 'ne-s-2']) {
    const b = buildings.find((x) => x.id === id);
    if (b) items.push({ kind: 'billboard', x: b.x, z: b.z + 1, rot: 0, label: 'fight', scale: 1.1, y: buildingHeight(b) + 0.4 });
  }
  // painted directly on the landmark buildings
  heroes.push(
    { key: 'supporters', x: stadium.x - 6, y: 1.0, z: 46.5, w: 14.4, h: 5.2, facing: 'n' },
    { key: 'wall-33', x: -52.5, y: 1.4, z: 20.06, w: 14, h: 11, facing: 's' },
    { key: 'barbell', x: kroc.x - kroc.w / 2 - 0.03, y: 1.6, z: kroc.z, w: 22.6, h: 8.4, facing: 'w' },
    { key: 'lift', x: kroc.x, y: 4.9, z: kroc.z + kroc.d / 2 + 0.05, w: 12.4, h: 3.2, facing: 's' },
    { key: 'measure', x: 51.6, y: 0.5, z: kroc.z + kroc.d / 2 - 0.54, w: 10, h: 2.6, facing: 'n' },
  );
  {
    const r = rng(8642);
    for (const t of skyline) if (t.h > 60 && r.chance(0.42)) Object.assign(t, { skin: 'glass', color: r.pick([0xb9cad3, 0xa6bac4, 0xc9d4d2, 0x9db0bb, 0xd0d6d6]) });
  }

  return {
    blocks,
    buildings,
    courts,
    ramps,
    props,
    items,
    exhibits,
    spots,
    landmarks,
    stations,
    screens,
    npcs,
    crowd,
    paths,
    walls,
    heroes,
    grounds,
    skyline,
    streets: [
      { name: 'IVERSON LANE', axis: 'x', at: -35 },
      { name: 'LABOR LANE', axis: 'x', at: 35 },
      { name: 'PACQUIAO ST', axis: 'x', at: -105 },
      { name: 'RECORD STREET', axis: 'x', at: 105 },
      { name: 'BILES WAY', axis: 'z', at: -32 },
      { name: 'PLAY BOULEVARD', axis: 'z', at: 32 },
      { name: 'NUMBER 10 AVE', axis: 'z', at: -96 },
      { name: '1930 CUP WAY', axis: 'z', at: 96 },
    ],
    spawn: { x: -6.5, z: 11, heading: Math.PI },
    stadium,
    football,
    chilos,
    kroc,
    clubhouse,
    park,
    plaza,
    playground,
    sculpture,
    socialTriggers,
    zones: [
      { id: 'chilos', x: chilos.x, z: chilos.z + 6, r: 16 },
      { id: 'court', x: 13.5, z: 6, r: 14 },
      { id: 'court', x: -72, z: -3, r: 16 },
      { id: 'gym', x: kroc.x, z: kroc.z, r: 18 },
      { id: 'stadium', x: stadium.x, z: stadium.z, r: 40 },
      { id: 'stadium', x: football.x, z: football.z, r: 30 },
      { id: 'tech', x: 10, z: -52, r: 22 },
      { id: 'playground', x: -64, z: -58, r: 24 },
      { id: 'park', x: sculpture.x, z: sculpture.z, r: 22 },
      { id: 'social', x: 0, z: 64, r: 22 },
    ],
  };
}

/** Footprint of a building as an axis-aligned rectangle. */
export function footprint(b: Building) {
  const ew = b.facing === 'e' || b.facing === 'w';
  const fw = ew ? b.d : b.w;
  const fd = ew ? b.w : b.d;
  return { x0: b.x - fw / 2, x1: b.x + fw / 2, z0: b.z - fd / 2, z1: b.z + fd / 2 };
}

export const buildingHeight = (b: Building) => GROUND_H + (b.floors - 1) * FLOOR_H;
export const floorY = (f: number) => GROUND_H + (f - 1) * FLOOR_H;
