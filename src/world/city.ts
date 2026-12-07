/**
 * Builds the city from the plan: merged static architecture (a few draw calls per material),
 * instanced windows and trees, caged courts, New York street furniture, and every collider.
 *
 * Materials are a small stylized library (brick, stone, stucco, concrete, painted steel, glass,
 * asphalt, rubber...) with world-scale UVs, vertex-colour tinting, baked ground occlusion and,
 * on medium and high quality, physically based shading with normal maps and sky reflections.
 */
import * as THREE from 'three';
import { P, CSS } from './palette';
import { rng } from './rng';
import { CanvasAtlas, type UVRect } from './atlas';
import { ChunkedBuilder, ChunkedInstances, GeoBuilder, SketchLines, mtx, type GeoLike } from './geo';
import * as T from './textures';
import { M } from './textures';
import {
  paintBillboard,
  paintBlade,
  paintCourtBoard,
  paintDisplay,
  paintGhost,
  paintLabel,
  paintMural,
  paintPlaque,
  paintPoster,
  paintRooftopSign,
  paintSign,
  paintStreetSign,
  paintSubway,
  paintTag,
  paintTotem,
} from './art';
import { BOUNDS, CURB_H, EDGE, EL_X, FLOOR_H, GROUND_H, ROAD_HALF, SIDEWALK, STREET_X, STREET_Z, buildingHeight, footprint, type Building, type CityPlan, type Court, type StaticItem, type Style, type Tower } from './layout';
import type { Face, HeroWall } from './heroes';
import { muralFor, releasePhotoCache } from './photoMurals';
import { windowMaterial } from './interiors';
import { COURT_ART, GROUND_ART, type GroundArt } from './courtArt';
import { EXHIBITS } from '../content/exhibits';
import type { PlaceId } from '../state/model';

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h?: number;
}
export interface Circle {
  x: number;
  z: number;
  r: number;
}

type Mat = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
const BUILDERS = ['brick', 'stucco', 'wood', 'stone', 'concrete', 'paint', 'metal', 'roof', 'awning', 'sign', 'blade', 'contact', 'art', 'mural', 'poster', 'display', 'glass', 'asphalt', 'sidewalk', 'grass', 'gravel', 'chainlink', 'tile', 'shutter', 'glow', 'rubber', 'facade', 'curtain'] as const;
export type BuilderKey = (typeof BUILDERS)[number];
export type Builders = Record<BuilderKey, ChunkedBuilder>;
export type Materials = Record<BuilderKey | 'crown', Mat | THREE.MeshBasicMaterial>;

export interface CityKit {
  quality: 'low' | 'medium' | 'high';
  mats: Materials;
  b: Builders;
  lines: SketchLines;
  signAtlas: CanvasAtlas;
  artAtlas: CanvasAtlas;
  muralAtlas: CanvasAtlas;
  posterAtlas: CanvasAtlas;
  bladeAtlas: CanvasAtlas;
  windows: { frame: ChunkedInstances; wide: ChunkedInstances; loft: ChunkedInstances; glass: ChunkedInstances; lit: ChunkedInstances; simple: ChunkedInstances; shade: ChunkedInstances };
  trees: { trunk: ChunkedInstances; crown: ChunkedInstances; crown2: ChunkedInstances };
  rects: Rect[];
  circles: Circle[];
  plinths: Rect[];
  extra: THREE.Object3D[];
  courtTex: Record<string, THREE.Texture>;
  /** animated bits the World drives every frame */
  anim: {
    flags: { x: number; y: number; z: number; rot: number; color: number; w: number; h: number }[];
    signals: { x: number; y: number; z: number; rot: number; axis: 'ns' | 'ew' }[];
    steam: { x: number; z: number }[];
    tickers: THREE.Texture[];
  };
}

export function createKit(quality: 'low' | 'medium' | 'high' = 'high'): CityKit {
  const std = quality !== 'low';
  const tex = {
    brick: T.brickTexture(),
    brickN: std ? T.brickNormal() : null,
    stucco: T.stuccoTexture(),
    wood: T.woodTexture(),
    stone: T.stoneTexture(),
    stoneN: std ? T.stoneNormal() : null,
    concrete: T.concreteTexture(),
    metal: T.metalTexture(),
    roof: T.roofTexture(),
    awning: T.awningTexture(),
    asphalt: T.asphaltTexture(),
    sidewalk: T.sidewalkTexture(),
    grass: T.grassTexture(),
    gravel: T.gravelTexture(),
    chainlink: T.chainlinkTexture(),
    tile: T.tileTexture(),
    shutter: T.shutterTexture(),
    shutterN: std ? T.shutterNormal() : null,
    facade: T.facadeTextures(),
    curtain: T.curtainTexture(),
    leaf: T.leafTexture(),
  };
  const signAtlas = new CanvasAtlas(2048, '#2a2622');
  // plaques, displays and totems: full resolution on desktop, half on phones
  const artAtlas = std ? new CanvasAtlas(4096, '#2a2622') : new CanvasAtlas(2048, '#2a2622', 0.5);
  const muralAtlas = new CanvasAtlas(2048, '#2a2622');
  const posterAtlas = std ? new CanvasAtlas(4096, '#2a2622') : new CanvasAtlas(2048, '#2a2622', 0.5);
  const bladeAtlas = new CanvasAtlas(2048, '#2a2622');
  const mat = (o: { map?: THREE.Texture | null; normalMap?: THREE.Texture | null; roughness?: number; metalness?: number; env?: number; side?: THREE.Side; transparent?: boolean; alphaTest?: number; depthWrite?: boolean; emissive?: number; emissiveMap?: THREE.Texture; emissiveIntensity?: number; vertexColors?: boolean; normalScale?: number }) => {
    const vc = o.vertexColors ?? true;
    if (std) {
      const m = new THREE.MeshStandardMaterial({
        vertexColors: vc,
        map: o.map ?? null,
        normalMap: o.normalMap ?? null,
        roughness: o.roughness ?? 0.9,
        metalness: o.metalness ?? 0,
        side: o.side ?? THREE.FrontSide,
        transparent: o.transparent ?? false,
        alphaTest: o.alphaTest ?? 0,
        depthWrite: o.depthWrite ?? true,
        emissive: o.emissive ?? 0x000000,
        emissiveMap: o.emissiveMap ?? null,
        emissiveIntensity: o.emissiveIntensity ?? 1,
        envMapIntensity: o.env ?? 0.35,
      });
      if (o.normalMap) m.normalScale.setScalar(o.normalScale ?? 1);
      return m;
    }
    return new THREE.MeshLambertMaterial({
      vertexColors: vc,
      map: o.map ?? null,
      side: o.side ?? THREE.FrontSide,
      transparent: o.transparent ?? false,
      alphaTest: o.alphaTest ?? 0,
      depthWrite: o.depthWrite ?? true,
      emissive: o.emissive ?? 0x000000,
      emissiveMap: o.emissiveMap ?? null,
      emissiveIntensity: o.emissiveIntensity ?? 1,
    });
  };
  const mats: Materials = {
    brick: mat({ map: tex.brick, normalMap: tex.brickN, roughness: 0.92, normalScale: 0.9 }),
    stucco: mat({ map: tex.stucco, roughness: 0.95 }),
    wood: mat({ map: tex.wood, roughness: 0.8 }),
    stone: mat({ map: tex.stone, normalMap: tex.stoneN, roughness: 0.88, normalScale: 0.6 }),
    concrete: mat({ map: tex.concrete, roughness: 0.93 }),
    paint: mat({ roughness: 0.72 }),
    metal: mat({ map: tex.metal, roughness: 0.48, metalness: 0.55, env: 0.8 }),
    roof: mat({ map: tex.roof, roughness: 1 }),
    awning: mat({ map: tex.awning, side: THREE.DoubleSide, roughness: 0.85 }),
    sign: mat({ map: signAtlas.texture, roughness: 0.6 }),
    blade: mat({ map: bladeAtlas.texture, roughness: 0.6 }),
    art: mat({ map: artAtlas.texture, roughness: 0.7 }),
    mural: mat({ map: muralAtlas.texture, roughness: 0.9 }),
    poster: mat({ map: posterAtlas.texture, roughness: 0.85 }),
    display: mat({ map: artAtlas.texture, emissive: 0xffffff, emissiveMap: artAtlas.texture, emissiveIntensity: 0.55, roughness: 0.2, env: 0.6 }),
    glass: mat({ roughness: 0.08, metalness: 0.3, env: 1.7 }),
    asphalt: mat({ map: tex.asphalt, roughness: 0.78, env: 0.55 }),
    sidewalk: mat({ map: tex.sidewalk, roughness: 0.94 }),
    grass: mat({ map: tex.grass, roughness: 1 }),
    gravel: mat({ map: tex.gravel, roughness: 1 }),
    chainlink: mat({ map: tex.chainlink, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6, metalness: 0.4 }),
    tile: mat({ map: tex.tile, roughness: 0.3, env: 0.6 }),
    shutter: mat({ map: tex.shutter, normalMap: tex.shutterN, roughness: 0.55, metalness: 0.45, env: 0.7 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: std ? new THREE.Color(1.75, 1.7, 1.6) : 0xffffff }),
    contact: new THREE.MeshBasicMaterial({ color: 0x1a120c, alphaMap: T.contactTexture(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    rubber: mat({ map: tex.gravel, roughness: 0.98 }),
    facade: mat({ map: tex.facade.map, emissive: 0xffffff, emissiveMap: tex.facade.emissive, emissiveIntensity: 1.1, roughness: 0.85 }),
    curtain: mat({ map: tex.curtain, roughness: 0.14, metalness: 0.45, env: 1.5 }),
    crown: mat({ vertexColors: false, roughness: 0.95, map: tex.leaf }),
  };
  // rain streaks, soot and street splash on the masonry
  for (const key of ['brick', 'stucco', 'stone', 'concrete'] as const) T.weather(mats[key], key === 'stone' ? 0.8 : 1);
  tex.chainlink.repeat.set(1, 1);
  tex.leaf.repeat.set(3, 2);
  const b = Object.fromEntries(BUILDERS.map((k) => [k, new ChunkedBuilder()])) as Builders;
  return {
    quality,
    mats,
    b,
    lines: new SketchLines(),
    signAtlas,
    artAtlas,
    muralAtlas,
    posterAtlas,
    bladeAtlas,
    windows: { frame: new ChunkedInstances(), wide: new ChunkedInstances(), loft: new ChunkedInstances(), glass: new ChunkedInstances(), lit: new ChunkedInstances(), simple: new ChunkedInstances(), shade: new ChunkedInstances() },
    trees: { trunk: new ChunkedInstances(), crown: new ChunkedInstances(), crown2: new ChunkedInstances() },
    rects: [],
    circles: [],
    plinths: [],
    extra: [],
    courtTex: {
      terracotta: T.courtTexture('terracotta'),
      blue: T.courtTexture('blue'),
      green: T.courtTexture('green'),
      purple: T.courtTexture('blue'),
      pitch: T.pitchTexture(),
    },
    anim: { flags: [], signals: [], steam: [], tickers: [] },
  };
}

/* ------------------------------------------------------------------------------------------ */
/*                                       shared shapes                                         */
/* ------------------------------------------------------------------------------------------ */

export const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
export const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
export const CONE = new THREE.ConeGeometry(1, 1, 12);
export const TORUS = new THREE.TorusGeometry(1, 0.08, 6, 16);
/** Car bodies, drawn in profile (x = length, y = height) and extruded across the width. */
function carProfile(pts: [number, number][], width: number, bevel = 0.07) {
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}
const CAR_BODY = carProfile([[-2.1, 0.42], [2.08, 0.42], [2.14, 0.7], [1.95, 0.86], [0.95, 0.96], [-1.5, 0.98], [-2.06, 0.92], [-2.14, 0.6]], 1.8);
const CAR_GLASS = carProfile([[0.86, 0.98], [0.3, 1.42], [-0.88, 1.44], [-1.46, 0.98]], 1.56, 0.1);
const CAR_SUV = carProfile([[-2.1, 0.42], [2.08, 0.42], [2.14, 0.8], [1.95, 1.0], [1.0, 1.08], [-2.0, 1.1], [-2.14, 0.7]], 1.84);
const CAR_SUV_GLASS = carProfile([[0.98, 1.1], [0.5, 1.68], [-1.8, 1.7], [-2.0, 1.1]], 1.62, 0.1);
export const SPHERE = new THREE.SphereGeometry(1, 12, 8);

/** a quad on the plane z = 0 facing +z, w × h, centred, with atlas UVs */
export function atlasQuad(gb: GeoLike, m: THREE.Matrix4, w: number, h: number, uv: UVRect, color = 0xffffff) {
  const V = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  gb.quad(V(-w / 2, -h / 2), V(w / 2, -h / 2), V(w / 2, h / 2), V(-w / 2, h / 2), [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]], color, 0, m);
}

export const sub = (a: THREE.Matrix4, b: THREE.Matrix4) => a.clone().multiply(b);

/* ------------------------------------------------------------------------------------------ */
/*                                         buildings                                           */
/* ------------------------------------------------------------------------------------------ */

export const ROT: Record<Building['facing'], number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

const WIN_W = 1.2;
const WIN_H = 1.7;
/** A recessed pane inside a protruding frame, mullion, stone sill and lintel: depth without holes. */
const WINDOW_FRAME = (() => {
  const gb = new GeoBuilder();
  const t = 0.1;
  const dz = 0.12;
  const back = { nz: true } as const;
  // frame
  gb.box(0, WIN_H / 2 + t / 2, dz / 2 - 0.04, WIN_W + 2 * t, t, dz, { uvScale: 0, skip: { ...back, ny: true } });
  gb.box(-WIN_W / 2 - t / 2, 0, dz / 2 - 0.04, t, WIN_H, dz, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  gb.box(WIN_W / 2 + t / 2, 0, dz / 2 - 0.04, t, WIN_H, dz, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  // sash bar and mullion: a two-over-two window
  gb.box(0, 0.12, 0.045, WIN_W, 0.06, 0.04, { uvScale: 0, skip: back });
  gb.box(0, 0, 0.045, 0.05, WIN_H, 0.04, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  // sill and lintel, in a lighter stone tone (instance colour tints the frame; sills stay light)
  gb.box(0, -WIN_H / 2 - t - 0.06, 0.12, WIN_W + 0.5, 0.12, 0.3, { uvScale: 0, color: 0xe8e2d6, skip: back });
  gb.box(0, WIN_H / 2 + t + 0.12, 0.05, WIN_W + 0.46, 0.24, 0.12, { uvScale: 0, color: 0xe8e2d6, skip: { ...back, ny: true } });
  return gb.build();
})();
/** Distant windows: just a sill and a dark pane frame. */
const WINDOW_SIMPLE = (() => {
  const gb = new GeoBuilder();
  gb.box(0, -WIN_H / 2 - 0.1, 0.08, WIN_W + 0.3, 0.1, 0.18, { uvScale: 0, color: 0xe8e2d6, skip: { nz: true } });
  gb.box(0, WIN_H / 2 + 0.08, 0.04, WIN_W + 0.24, 0.14, 0.08, { uvScale: 0, skip: { nz: true, ny: true } });
  return gb.build();
})();
const WINDOW_GLASS = new THREE.PlaneGeometry(WIN_W, WIN_H);
/** A post-war aluminium slider: a wide pane, a fixed lower vent and a thin frame, no stone trim. */
const WIDE_W = 2.1;
const WIDE_H = 1.55;
const WINDOW_WIDE = (() => {
  const gb = new GeoBuilder();
  const t = 0.07;
  const back = { nz: true } as const;
  gb.box(0, WIDE_H / 2 + t / 2, 0.02, WIDE_W + 2 * t, t, 0.1, { uvScale: 0, skip: { ...back, ny: true } });
  gb.box(0, -WIDE_H / 2 - t / 2, 0.02, WIDE_W + 2 * t, t, 0.1, { uvScale: 0, skip: { ...back, py: true } });
  gb.box(-WIDE_W / 2 - t / 2, 0, 0.02, t, WIDE_H, 0.1, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  gb.box(WIDE_W / 2 + t / 2, 0, 0.02, t, WIDE_H, 0.1, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  gb.box(0.18, 0, 0.045, 0.05, WIDE_H, 0.04, { uvScale: 0, skip: back });
  gb.box(0, -WIDE_H * 0.22, 0.045, WIDE_W, 0.05, 0.04, { uvScale: 0, skip: back });
  gb.box(0, -WIDE_H / 2 - t - 0.04, 0.08, WIDE_W + 0.24, 0.07, 0.2, { uvScale: 0, color: 0xd8d4cc, skip: back });
  return gb.build();
})();
/** A warehouse loft window: a big steel sash divided into small panes, under a brick soldier arch. */
const LOFT_W = 1.9;
const LOFT_H = 2.25;
const WINDOW_LOFT = (() => {
  const gb = new GeoBuilder();
  const t = 0.09;
  const back = { nz: true } as const;
  gb.box(0, LOFT_H / 2 + t / 2, 0.0, LOFT_W + 2 * t, t, 0.12, { uvScale: 0, skip: { ...back, ny: true } });
  gb.box(-LOFT_W / 2 - t / 2, 0, 0.0, t, LOFT_H, 0.12, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  gb.box(LOFT_W / 2 + t / 2, 0, 0.0, t, LOFT_H, 0.12, { uvScale: 0, skip: { ...back, py: true, ny: true } });
  for (const x of [-LOFT_W / 6, LOFT_W / 6]) gb.box(x, 0, 0.04, 0.035, LOFT_H, 0.03, { uvScale: 0, skip: back });
  for (let i = 1; i < 4; i++) gb.box(0, -LOFT_H / 2 + (i * LOFT_H) / 4, 0.04, LOFT_W, 0.035, 0.03, { uvScale: 0, skip: back });
  // the sill (stone) and a segmental soldier-course arch (brick-tinted by the wall colour later)
  gb.box(0, -LOFT_H / 2 - t - 0.06, 0.1, LOFT_W + 0.36, 0.12, 0.26, { uvScale: 0, color: 0xcfc6b6, skip: back });
  return gb.build();
})();
/** Blinds and curtains: a quad hung from the window head (top at y = 0, extends down to y = -1). */
const WINDOW_SHADE = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
const SHADES = [0xf1ece0, 0xe8dfc8, 0xd9cbb0, 0xf4f1ea, 0xc9b48e, 0xe2d6c0, 0xb7a27c, 0xd8d2c6, 0x9a8a72];

export type WinKind = 'std' | 'wide' | 'loft';
const WIN_DIM: Record<WinKind, [number, number]> = { std: [WIN_W, WIN_H], wide: [WIDE_W, WIDE_H], loft: [LOFT_W, LOFT_H] };

const fb = (f: number) => (f <= 1 ? 0 : GROUND_H + (f - 2) * FLOOR_H);
const winY = (f: number) => fb(f) + 1.62;

function addWindow(k: CityKit, m: THREE.Matrix4, trim: number, r: ReturnType<typeof rng>, simple = false, kind: WinKind = 'std', sx = 1, sy = 1) {
  const [w, h] = WIN_DIM[kind];
  const ms = sx !== 1 || sy !== 1 ? sub(m, new THREE.Matrix4().makeScale(sx, sy, 1)) : m;
  if (simple) k.windows.simple.add(kind === 'std' ? ms : sub(ms, new THREE.Matrix4().makeScale(w / WIN_W, h / WIN_H, 1)), trim);
  else k.windows[kind === 'std' ? 'frame' : kind].add(ms, trim);
  const g = sub(ms, new THREE.Matrix4().makeTranslation(0, 0, 0.018).scale(new THREE.Vector3(w / WIN_W, h / WIN_H, 1)));
  if (r.chance(0.07)) k.windows.lit.add(g, r.pick([0xffd79a, 0xf5c77e, 0xffe2b0]));
  else {
    k.windows.glass.add(g, r.pick([0x8193a0, 0x72848f, 0x90a0a8, 0x687883, 0x9aa9b2, 0x5f6e78]));
    // about half the windows have a blind or curtain drawn part-way
    if (r.chance(0.5)) {
      const frac = r.chance(0.2) ? 1 : r.range(0.12, 0.7);
      k.windows.shade.add(sub(ms, new THREE.Matrix4().makeTranslation(0, h / 2 - 0.02, 0.026).scale(new THREE.Vector3(w * 0.97, h * frac, 1))), r.pick(SHADES));
    }
  }
}

/** Per-style facade rules: how wide a bay is, which window and how it is scaled. */
const STYLE_RULES: Record<Style, { bay: number; win: WinKind; sx: number; sy: number }> = {
  tenement: { bay: 2.55, win: 'std', sx: 1, sy: 1 },
  brownstone: { bay: 2.55, win: 'std', sx: 1, sy: 1.12 },
  prewar: { bay: 2.35, win: 'std', sx: 1, sy: 1.1 },
  deco: { bay: 2.05, win: 'std', sx: 0.85, sy: 1.05 },
  glass: { bay: 3, win: 'std', sx: 1, sy: 1 },
  castiron: { bay: 2.4, win: 'std', sx: 1.12, sy: 1.32 },
  postwar: { bay: 3.1, win: 'wide', sx: 1, sy: 1 },
  loft: { bay: 2.85, win: 'loft', sx: 1, sy: 1 },
};

interface Section {
  y0: number;
  y1: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  f0: number;
  f1: number;
}

export function addBuilding(k: CityKit, bld: Building) {
  if (bld.landmark) return; // built by landmarks.ts
  const r = rng(hash(bld.id));
  const H = buildingHeight(bld);
  const W = bld.w;
  const D = bld.d;
  const base = mtx(bld.x, CURB_H, bld.z, ROT[bld.facing]);
  const L = (x: number, y: number, z: number, ry = 0, rx = 0) => sub(base, mtx(x, y, z, ry, 1, 1, 1, rx));
  const wallKey = bld.wall === 'brownstone' ? 'stone' : bld.wall;
  const wall = k.b[wallKey];
  const uvs = M[wallKey as keyof typeof M] ?? 3;
  const paint = k.b.paint;
  const metal = k.b.metal;
  const stone = k.b.stone;
  const trim = bld.trim;
  const sill = bld.wall === 'brownstone' ? shade(bld.color, 1.25) : 0xd8cfbf;
  const front = D / 2;
  const simple = !!bld.backdrop;
  const style: Style = bld.style ?? (bld.wall === 'brownstone' ? 'brownstone' : 'tenement');
  const st = STYLE_RULES[style];
  const glassy = style === 'glass';
  const blank = (f: Face) => !!bld.blank?.includes(f);

  // sections: a base, and a tower above the setback
  const secs: Section[] = [];
  const sf = bld.setback && bld.setback.floor < bld.floors ? bld.setback.floor : 0;
  const H1 = sf ? fb(sf) : H;
  secs.push({ y0: 0, y1: H1, x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2, f0: 1, f1: sf ? sf - 1 : bld.floors });
  if (sf) {
    const ins = bld.setback!.inset;
    const side = W > 11 ? ins * 0.6 : 0;
    secs.push({ y0: H1, y1: H, x0: -W / 2 + side, x1: W / 2 - side, z0: -D / 2, z1: D / 2 - ins, f0: sf, f1: bld.floors });
  }

  secs.forEach((s, si) => {
    const sw = s.x1 - s.x0;
    const sd = s.z1 - s.z0;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const top = si === secs.length - 1;
    if (glassy) {
      k.b.curtain.box(cx, (s.y0 + s.y1) / 2, cz, sw, s.y1 - s.y0, sd, { color: bld.color, uvScale: T.CURTAIN_REPEAT, skip: { py: true, ny: true }, matrix: base });
      // slim metal corner fins
      for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) metal.box(x, (s.y0 + s.y1) / 2, z, 0.22, s.y1 - s.y0, 0.22, { color: bld.trim, matrix: base });
    } else if (style === 'prewar' && si === 0 && s.f1 >= 3) {
      // a limestone base two storeys up, brick above
      const yb = fb(3) + 0.1;
      stone.box(cx, yb / 2, cz, sw, yb, sd, { color: 0xd9d0bf, uvScale: M.stone, skip: { py: true, ny: true }, ao: 8, matrix: base });
      wall.box(cx, (yb + s.y1) / 2, cz, sw, s.y1 - yb, sd, { color: bld.color, uvScale: uvs, skip: { py: true, ny: true }, matrix: base });
      // rusticated joints and a heavy belt course on top of the base
      for (let y = GROUND_H + 0.65; y < yb - 0.2; y += 0.65) stone.box(cx, y, s.z1 + 0.012, sw, 0.05, 0.03, { color: 0x9c9384, uvScale: M.stone, matrix: base, skip: { nz: true } });
      stone.box(cx, yb, s.z1 + 0.12, sw + 0.2, 0.36, 0.26, { color: 0xe2d9c8, uvScale: M.stone, matrix: base, skip: { nz: true } });
    } else {
      wall.box(cx, (s.y0 + s.y1) / 2, cz, sw, s.y1 - s.y0, sd, { color: bld.color, uvScale: uvs, skip: { py: true, ny: true }, ao: si === 0 ? 8 : 0, matrix: base });
    }
    if (!simple || si === 0) k.lines.box(cx, (s.y0 + s.y1) / 2, cz, sw, s.y1 - s.y0, sd, base, { verticals: !simple });
    k.b.roof.box(cx, s.y1 + 0.01, cz, sw - 0.05, 0.02, sd - 0.05, { color: 0xb9b2a7, uvScale: M.roof, skip: { px: true, nx: true, pz: true, nz: true, ny: true }, matrix: base });

    // windows on the front of this section
    const bays = Math.max(1, Math.floor((sw - 1.0) / st.bay));
    const sp = sw / bays;
    for (let f = Math.max(2, s.f0); f <= s.f1 && !glassy; f++) {
      const y = winY(f);
      if (blank('front') && f > 2) continue;
      for (let i = 0; i < bays; i++) {
        const x = s.x0 + sp * (i + 0.5);
        addWindow(k, L(x, y, s.z1), trim, r, simple, st.win, st.sx, st.sy);
        if (!simple && style !== 'deco' && r.chance(style === 'postwar' ? 0.3 : 0.16)) {
          // a window AC unit on a bracket
          paint.box(x + 0.2, y - 0.62, s.z1 + 0.28, 0.72, 0.44, 0.52, { color: r.pick([0xe4e0d6, 0xd2cec4, 0xc9c4b8]), matrix: base });
          paint.box(x + 0.2, y - 0.62, s.z1 + 0.545, 0.62, 0.3, 0.01, { color: 0x8a867e, matrix: base });
        }
      }
    }
    if (!glassy && !blank('front')) styleDetails(k, bld, style, s, si, base, bays, sp, simple, r);
    // back and side windows (not for the backdrop's outer faces)
    if (!simple && !glassy) {
      for (let f = Math.max(2, s.f0); f <= s.f1; f++) {
        const y = winY(f);
        for (let i = 0; i < bays; i++) if (r.chance(0.7) && !blank('back')) addWindow(k, L(s.x0 + sp * (i + 0.5), y, s.z0, Math.PI), trim, r, true, st.win, st.sx, st.sy);
      }
      const sideBays = Math.max(1, Math.floor((sd - 1.6) / 3));
      const ssp = sd / sideBays;
      for (const side of ['left', 'right'] as const) {
        const show = !blank(side) && (si > 0 || (bld.sides?.[side] && bld.mural?.side !== side && bld.ghost?.side !== side));
        if (!show) continue;
        const x = side === 'left' ? s.x0 : s.x1;
        const ry = side === 'left' ? -Math.PI / 2 : Math.PI / 2;
        for (let f = Math.max(2, s.f0); f <= s.f1; f++) for (let i = 0; i < sideBays; i++) addWindow(k, L(x, winY(f), s.z0 + ssp * (i + 0.5), ry), trim, r, si > 0, st.win, st.sx, st.sy);
      }
    }

    // quoins: stone corner strips on brick and stone buildings
    if (!simple && (style === 'tenement' || style === 'prewar') && (bld.wall === 'brick' || bld.wall === 'stone') && r.chance(0.6)) {
      for (const x of [s.x0 + 0.28, s.x1 - 0.28]) {
        for (let y = Math.max(s.y0, GROUND_H); y < s.y1 - 0.5; y += 0.9) {
          const wide = Math.round(y / 0.9) % 2 === 0;
          stone.box(x + (x < 0 ? (wide ? 0.12 : 0) : wide ? -0.12 : 0), y + 0.4, s.z1 + 0.04, wide ? 0.8 : 0.56, 0.76, 0.1, { color: shade(sill, 0.98), uvScale: M.stone, matrix: base, skip: { nz: true } });
        }
      }
    }
    // belt course above the shopfront and at the setback
    if (si === 0 && !simple && !glassy && style !== 'postwar') {
      if (!bld.shop && !bld.exhibit) stone.box(cx, GROUND_H + 0.12, s.z1 + 0.07, sw + 0.1, 0.3, 0.16, { color: sill, uvScale: M.stone, matrix: base, skip: { nz: true } });
      if (bld.sides?.left) stone.box(s.x0 - 0.06, GROUND_H + 0.12, cz, 0.14, 0.3, sd, { color: sill, uvScale: M.stone, matrix: base });
      if (bld.sides?.right) stone.box(s.x1 + 0.06, GROUND_H + 0.12, cz, 0.14, 0.3, sd, { color: sill, uvScale: M.stone, matrix: base });
      // a stone water table at the base
      stone.box(cx, 0.35, s.z1 + 0.05, sw, 0.7, 0.12, { color: shade(sill, 0.85), uvScale: M.stone, matrix: base, skip: { nz: true } });
    }

    // the top of each section: cornice, parapet or coping
    const roofKind = top ? bld.roof : 'parapet';
    if (roofKind === 'cornice') {
      const n = Math.max(2, Math.round(sw / 1.15));
      paint.box(cx, s.y1 - 0.5, s.z1 + 0.06, sw, 0.8, 0.12, { color: trim, matrix: base, skip: { nz: true } }); // frieze
      if (!simple) for (let i = 0; i <= n; i++) paint.box(s.x0 + (i * sw) / n, s.y1 - 0.32, s.z1 + 0.32, 0.18, 0.55, 0.5, { color: shade(trim, 0.92), matrix: base });
      paint.box(cx, s.y1 + 0.08, s.z1 + 0.42, sw + 0.7, 0.3, 0.86, { color: trim, matrix: base });
      paint.box(cx, s.y1 + 0.26, s.z1 + 0.5, sw + 0.82, 0.08, 1.0, { color: shade(trim, 1.1), matrix: base });
      if (bld.sides?.left || si > 0) paint.box(s.x0 - 0.35, s.y1 + 0.08, cz + 0.2, 0.7, 0.3, sd + 0.4, { color: trim, matrix: base });
      if (bld.sides?.right || si > 0) paint.box(s.x1 + 0.35, s.y1 + 0.08, cz + 0.2, 0.7, 0.3, sd + 0.4, { color: trim, matrix: base });
      k.lines.box(cx, s.y1 + 0.12, s.z1 + 0.45, sw + 0.8, 0.38, 0.9, base, { verticals: false });
      // a low parapet behind the cornice
      wall.box(cx, s.y1 + 0.45, cz - 0.2, sw - 0.1, 0.9, sd - 0.6, { color: bld.color, uvScale: uvs, matrix: base, skip: { ny: true } });
      k.b.roof.box(cx, s.y1 + 0.91, cz - 0.2, sw - 0.6, 0.02, sd - 1.1, { color: 0xb9b2a7, uvScale: M.roof, matrix: base, skip: { ny: true, px: true, nx: true, pz: true, nz: true } });
    } else if (roofKind === 'sawtooth' && top) {
      const n = Math.max(3, Math.round(sd / 4));
      for (let i = 0; i < n; i++) {
        const z = s.z0 + (i + 0.5) * (sd / n);
        const len = sd / n / Math.cos(0.5);
        k.b.roof.box(cx, 0, 0, sw, 0.12, len, { color: 0x9a948c, uvScale: M.roof, matrix: sub(base, mtx(cx, s.y1 + Math.sin(0.5) * len * 0.5, z, 0, 1, 1, 1, -0.5)) });
        k.b.glass.box(cx, s.y1 + 0.95, z + sd / n / 2 - 0.05, sw - 0.4, 1.9, 0.04, { color: 0x7f9aa6, matrix: base });
      }
    } else if (roofKind === 'flat' && top && glassy) {
      metal.box(cx, s.y1 + 0.5, cz, sw + 0.1, 1.0, sd + 0.1, { color: bld.trim, matrix: base, skip: { ny: true } });
    } else if (roofKind === 'flat' && top) {
      stone.box(cx, s.y1 + 0.15, cz, sw + 0.14, 0.3, sd + 0.14, { color: shade(bld.color, 0.9), uvScale: M.stone, matrix: base, skip: { ny: true } });
    } else if (glassy) {
      metal.box(cx, s.y1 + 0.5, cz, sw + 0.1, 1.0, sd + 0.1, { color: bld.trim, matrix: base, skip: { ny: true } });
    } else {
      // parapet with a stone coping (also the terrace wall at a setback)
      for (const [x, z, w, d] of [[cx, s.z1 - 0.15, sw, 0.3], [cx, s.z0 + 0.15, sw, 0.3], [s.x0 + 0.15, cz, 0.3, sd], [s.x1 - 0.15, cz, 0.3, sd]] as const) {
        wall.box(x, s.y1 + 0.5, z, w, 1.0, d, { color: bld.color, uvScale: uvs, matrix: base, skip: { ny: true, py: true } });
      }
      stone.box(cx, s.y1 + 1.05, s.z1 - 0.15, sw + 0.12, 0.12, 0.44, { color: sill, uvScale: M.stone, matrix: base });
      stone.box(cx, s.y1 + 1.05, s.z0 + 0.15, sw + 0.12, 0.12, 0.44, { color: sill, uvScale: M.stone, matrix: base });
      stone.box(s.x0 + 0.15, s.y1 + 1.05, cz, 0.44, 0.12, sd, { color: sill, uvScale: M.stone, matrix: base });
      stone.box(s.x1 - 0.15, s.y1 + 1.05, cz, 0.44, 0.12, sd, { color: sill, uvScale: M.stone, matrix: base });
      if (!simple) k.lines.box(cx, s.y1 + 0.55, cz, sw, 1.1, sd, base, { verticals: false });
    }
  });

  const top = secs[secs.length - 1];
  const tcx = (top.x0 + top.x1) / 2;
  const tcz = (top.z0 + top.z1) / 2;
  const tw = top.x1 - top.x0;
  const td = top.z1 - top.z0;

  if (style === 'deco' && bld.floors >= 10) decoCrown(k, bld, base, tcx, tcz, tw, td, H, simple);
  if (!simple && !glassy) {
    // downpipe on the front corner
    metal.geometry(CYL6, sub(base, mtx(W / 2 - 0.22, H1 / 2, front + 0.1, 0, 0.07, H1, 0.07)), shade(trim, 0.75));
  }

  // ground floor
  const bays0 = Math.max(1, Math.floor((W - 1.0) / st.bay));
  const sp0 = W / bays0;
  if (!bld.shop && !bld.exhibit && !simple) {
    if (bld.stoop) addStoop(k, bld, base, W, front, r);
    else if (glassy) addDoor(k, base, 0, front, 0x2a2826, bld.trim);
    else {
      for (let i = 0; i < bays0; i++) {
        const x = -W / 2 + sp0 * (i + 0.5);
        if (i === Math.floor(bays0 / 2)) {
          addDoor(k, base, x, front, r.pick([P.forest, 0x6c5446, P.charcoal, 0x37526a, 0x7a3b33]), trim);
        } else addWindow(k, L(x, 1.9, front), trim, r, false, st.win === 'wide' ? 'wide' : 'std', 1, st.win === 'std' ? st.sy : 1);
      }
    }
  } else if (simple) {
    if (!glassy) for (let i = 0; i < bays0; i++) addWindow(k, L(-W / 2 + sp0 * (i + 0.5), 1.9, front), trim, r, true, st.win, st.sx, st.sy);
  }
  if (bld.backShop) addShopfront(k, { ...bld, shop: bld.backShop, exhibit: undefined }, sub(base, mtx(0, 0, 0, Math.PI)), W, front, r);
  if (bld.shop || bld.exhibit) addShopfront(k, bld, base, W, front, r);

  // a soft contact shadow where the facade meets the sidewalk
  contactStrip(k, base, -W / 2, W / 2, front);
  if (bld.sides?.left) contactStrip(k, sub(base, mtx(0, 0, 0, -Math.PI / 2)), -D / 2, D / 2, W / 2);
  if (bld.sides?.right) contactStrip(k, sub(base, mtx(0, 0, 0, Math.PI / 2)), -D / 2, D / 2, W / 2);
  if (simple) {
    addRooftop(k, bld, base, tcx, tcz, tw, td, H, r, true);
    return addCollider(k, bld, H);
  }

  // fire escape
  if (bld.fireEscape && !glassy && bld.floors >= 3) addFireEscape(k, base, bays0 >= 3 ? -W / 2 + sp0 : -W / 4, front, Math.min(bld.floors, sf ? sf - 1 : bld.floors));

  // concrete balconies
  if (bld.balconies && !glassy) {
    for (let f = 2; f <= (sf ? sf - 1 : bld.floors); f++) {
      const y = fb(f);
      for (let i = 0; i < bays0; i++) {
        if ((i + f) % 2) continue;
        const x = -W / 2 + sp0 * (i + 0.5);
        k.b.concrete.box(x, y + 0.06, front + 0.55, 2.2, 0.14, 1.1, { color: shade(bld.color, 0.95), uvScale: M.concrete, matrix: base });
        for (const px of [-1.05, -0.35, 0.35, 1.05]) metal.box(x + px, y + 0.55, front + 1.06, 0.04, 0.9, 0.04, { color: trim, matrix: base });
        metal.box(x, y + 1.0, front + 1.06, 2.2, 0.06, 0.06, { color: trim, matrix: base });
        if (r.chance(0.35)) paint.box(x - 0.3, y + 0.6, front + 1.1, 0.9, 0.7, 0.02, { color: r.pick([0xc8423a, 0x2f5d8a, 0xe0a92e, 0x2f6d4a]), matrix: base });
      }
    }
  }

  // murals and ghost signs
  if (bld.mural) {
    const side = bld.mural.side;
    const big = bld.mural.high;
    const faceW = side === 'front' || side === 'back' ? W : D;
    const mw = Math.min(faceW - 1.2, big ? 16 : 12);
    const mh = Math.min((big ? H1 - GROUND_H - 2 : H - 1.5), mw * (big ? 0.62 : 0.75));
    const uv = k.muralAtlas.add(`mural-${bld.mural.key}`, 640, Math.round((640 * mh) / mw), paintMural(bld.mural.key));
    const y = big ? H1 - mh / 2 - 0.8 : Math.min(H / 2 + 0.4, H - mh / 2 - 0.6);
    if (side === 'back') atlasQuad(k.b.mural, L(0, y, -front - 0.04, Math.PI), mw, mh, uv);
    else if (side === 'front') atlasQuad(k.b.mural, L(0, y, front + 0.04), mw, mh, uv);
    else atlasQuad(k.b.mural, L(side === 'left' ? -W / 2 - 0.04 : W / 2 + 0.04, y, 0, side === 'left' ? -Math.PI / 2 : Math.PI / 2), mw, mh, uv);
  }
  if (bld.ghost) {
    const gw = Math.min(D - 2, 10);
    const gh = gw * 0.42;
    const uv = k.posterAtlas.add(bld.ghost.key, 512, 216, paintGhost(bld.ghost.key));
    const side = bld.ghost.side;
    atlasQuad(k.b.poster, L(side === 'left' ? -W / 2 - 0.03 : W / 2 + 0.03, Math.min(H1 - gh / 2 - 1, GROUND_H + 4 + gh / 2 + r.range(0, 4)), 0, side === 'left' ? -Math.PI / 2 : Math.PI / 2), gw, gh, uv);
  }

  if (bld.scaffold) addSidewalkShed(k, base, W, front, r);
  addRooftop(k, bld, base, tcx, tcz, tw, td, H, r, false);
  addCollider(k, bld, H);
}

/**
 * The ornament that tells the building types apart: Art Deco piers and spandrels, cast-iron
 * columns and floor entablatures, pre-war keystones and loft soldier arches. Front face only.
 */
function styleDetails(k: CityKit, bld: Building, style: Style, s: Section, si: number, base: THREE.Matrix4, bays: number, sp: number, simple: boolean, r: ReturnType<typeof rng>) {
  const f0 = Math.max(2, s.f0);
  const sw = s.x1 - s.x0;
  const cx = (s.x0 + s.x1) / 2;
  const z = s.z1;
  if (style === 'deco') {
    // continuous brick piers between the windows, rising past the parapet; dark spandrel panels
    const y0 = Math.max(s.y0, si === 0 ? GROUND_H + 0.3 : s.y0);
    const h = s.y1 - y0 + 1.3;
    for (let i = 0; i <= bays; i++) {
      const x = s.x0 + sp * i + (i === 0 ? 0.24 : i === bays ? -0.24 : 0);
      k.b.brick.box(x, y0 + h / 2, z + 0.11, 0.48, h, 0.22, { color: shade(bld.color, 1.06), uvScale: M.brick, matrix: base, skip: { nz: true } });
    }
    if (!simple)
      for (let f = f0 + 1; f <= s.f1; f++)
        for (let i = 0; i < bays; i++) k.b.paint.box(s.x0 + sp * (i + 0.5), fb(f) - 0.02, z + 0.03, WIN_W * 0.85, 1.05, 0.06, { color: shade(bld.trim, 1.25), matrix: base, skip: { nz: true } });
    // a chevron band at the top of the section
    k.b.stone.box(cx, s.y1 - 0.6, z + 0.06, sw, 0.5, 0.12, { color: 0xd8c8a8, uvScale: M.stone, matrix: base, skip: { nz: true } });
    if (!simple) for (let x = s.x0 + 0.4; x < s.x1 - 0.3; x += 0.8) k.b.paint.box(0, 0, 0, 0.3, 0.3, 0.04, { color: shade(bld.trim, 1.4), matrix: sub(base, mtx(x, s.y1 - 0.6, z + 0.13, 0, 1, 1, 1, 0, Math.PI / 4)) });
  } else if (style === 'castiron') {
    if (simple) return;
    // engaged columns between the bays on every floor, with an entablature at each floor line
    for (let f = f0; f <= s.f1; f++) {
      const y = fb(f);
      k.b.paint.box(cx, y + 0.12, z + 0.1, sw, 0.3, 0.2, { color: shade(bld.color, 1.05), matrix: base, skip: { nz: true } });
      k.b.paint.box(cx, y + 0.3, z + 0.16, sw + 0.06, 0.08, 0.3, { color: shade(bld.color, 1.12), matrix: base, skip: { nz: true } });
      for (let i = 0; i <= bays; i++) {
        const x = s.x0 + sp * i + (i === 0 ? 0.22 : i === bays ? -0.22 : 0);
        const ch = FLOOR_H - 0.55;
        k.b.paint.geometry(CYL, sub(base, mtx(x, y + 0.36 + ch / 2, z + 0.06, 0, 0.17, ch, 0.17)), shade(bld.color, 1.02));
        k.b.paint.box(x, y + 0.36 + ch - 0.06, z + 0.12, 0.5, 0.16, 0.26, { color: shade(bld.color, 1.1), matrix: base, skip: { nz: true } });
      }
    }
  } else if (style === 'prewar') {
    if (simple) return;
    // keystones over the upper windows
    for (let f = Math.max(f0, 4); f <= s.f1; f++)
      for (let i = 0; i < bays; i++) k.b.stone.box(s.x0 + sp * (i + 0.5), winY(f) + WIN_H * 0.55 + 0.42, z + 0.12, 0.32, 0.46, 0.16, { color: 0xe2d9c8, uvScale: M.stone, matrix: base, skip: { nz: true } });
    // a second, lighter cornice line two floors below the top
    if (si === 0 && s.f1 >= 7) k.b.stone.box(cx, fb(s.f1 - 1) + 0.1, z + 0.14, sw + 0.1, 0.3, 0.28, { color: 0xe2d9c8, uvScale: M.stone, matrix: base, skip: { nz: true } });
  } else if (style === 'loft') {
    // segmental arches of brick laid on end over each window
    for (let f = f0; f <= s.f1; f++)
      for (let i = 0; i < bays; i++) {
        const x = s.x0 + sp * (i + 0.5);
        const y = winY(f) + LOFT_H / 2 + 0.24;
        k.b.brick.box(x, y, z + 0.05, LOFT_W + 0.5, 0.36, 0.1, { color: shade(bld.color, 0.82), uvScale: M.brick, matrix: base, skip: { nz: true } });
        if (!simple) k.b.brick.box(x, y + 0.2, z + 0.05, LOFT_W * 0.6, 0.1, 0.1, { color: shade(bld.color, 0.82), uvScale: M.brick, matrix: base, skip: { nz: true } });
      }
    // a painted band of the old company name sometimes survives under the parapet
    if (!simple && si === 0 && r.chance(0.35)) k.b.paint.box(cx, s.y1 - 0.9, z + 0.012, sw * 0.8, 0.9, 0.02, { color: shade(bld.color, 1.25), matrix: base, skip: { nz: true } });
  } else if (style === 'postwar') {
    if (simple) return;
    // a horizontal concrete floor slab edge shows every few floors on the white brick
    for (let f = f0; f <= s.f1; f += 1) k.b.concrete.box(cx, fb(f) + 0.02, z + 0.02, sw, 0.18, 0.05, { color: 0xd4d0c6, uvScale: M.concrete, matrix: base, skip: { nz: true } });
  }
}

/** An Art Deco crown: stepped masses and a short mast above the top setback. */
function decoCrown(k: CityKit, bld: Building, base: THREE.Matrix4, cx: number, cz: number, tw: number, td: number, H: number, simple: boolean) {
  let w = tw * 0.72;
  let d = td * 0.72;
  let y = H + 1.2;
  for (let i = 0; i < 3; i++) {
    const h = 3.4 - i * 0.8;
    k.b.brick.box(cx, y + h / 2, cz, w, h, d, { color: shade(bld.color, 1.04 + i * 0.03), uvScale: M.brick, matrix: base, skip: { ny: true } });
    k.b.stone.box(cx, y + h - 0.2, cz, w + 0.2, 0.4, d + 0.2, { color: 0xd8c8a8, uvScale: M.stone, matrix: base });
    if (!simple) k.lines.box(cx, y + h / 2, cz, w, h, d, base, { verticals: false });
    y += h;
    w *= 0.7;
    d *= 0.7;
  }
  if (bld.floors >= 13) k.b.metal.geometry(CYL6, sub(base, mtx(cx, y + 3, cz, 0, 0.12, 6, 0.12)), 0x8a8478);
}

/** A dark gradient on the ground along a wall foot (local frame: wall at z = front, facing +z). */
export function contactStrip(k: CityKit, m: THREE.Matrix4, x0: number, x1: number, front: number, depth = 1.1) {
  const V = (x: number, z: number) => new THREE.Vector3(x, CURB_H + 0.012, z);
  k.b.contact.quad(V(x0, front + depth), V(x1, front + depth), V(x1, front), V(x0, front), [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff, 0, m);
}

function addDoor(k: CityKit, base: THREE.Matrix4, x: number, front: number, color: number, trim: number, y = 0) {
  // recessed door with a transom and a stone surround
  k.b.paint.box(x, y + 1.2, front - 0.25, 1.2, 2.4, 0.06, { color, matrix: base });
  k.b.paint.box(x, y + 1.2, front - 0.12, 1.3, 2.5, 0.25, { color: 0x3a342e, matrix: base, skip: { pz: true, nz: true } });
  k.b.glass.box(x, y + 2.68, front - 0.2, 1.1, 0.38, 0.02, { color: 0xe4c48a, matrix: base });
  k.b.stone.box(x, y + 3.0, front + 0.06, 1.8, 0.24, 0.16, { color: 0xd8cfbf, uvScale: M.stone, matrix: base });
  for (const s of [-1, 1]) k.b.stone.box(x + s * 0.8, y + 1.45, front + 0.04, 0.2, 2.9, 0.12, { color: trim === P.charcoal ? 0xcfc6b6 : 0xd8cfbf, uvScale: M.stone, matrix: base });
  k.b.glow.box(x + 0.85, y + 2.2, front + 0.12, 0.14, 0.2, 0.08, { color: 0xffe2b0, matrix: base });
}

function addStoop(k: CityKit, bld: Building, base: THREE.Matrix4, W: number, front: number, r: ReturnType<typeof rng>) {
  // the brownstone stoop: seven steps up to a parlour-floor door, iron railings, a garden-level window
  const x = W / 2 - 1.5;
  const rise = 1.5;
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const y = ((i + 1) * rise) / steps;
    k.b.stone.box(x, y / 2, front + 2.6 - (i * 2.4) / steps, 1.7, y, 2.4 / steps + 0.02, { color: shade(bld.color, 1.05), uvScale: M.stone, matrix: base });
  }
  k.b.stone.box(x, rise / 2, front + 0.4, 1.9, rise, 0.8, { color: shade(bld.color, 1.05), uvScale: M.stone, matrix: base });
  for (const s of [-1, 1]) {
    k.b.stone.box(x + s * 0.95, rise / 2 + 0.2, front + 1.4, 0.2, rise + 0.4, 2.8, { color: shade(bld.color, 0.9), uvScale: M.stone, matrix: base });
    const m = sub(base, mtx(x + s * 0.95, rise + 0.75, front + 1.5, 0, 1, 1, 1, Math.atan2(rise, 2.6)));
    k.b.metal.box(0, 0, 0, 0.05, 0.05, 2.9, { color: 0x24221f, matrix: m });
    for (let i = 0; i < 6; i++) k.b.metal.box(x + s * 0.95, rise + 0.4 - i * 0.22, front + 0.4 + i * 0.42, 0.03, 0.8, 0.03, { color: 0x24221f, matrix: base });
  }
  addDoor(k, base, x, front, r.pick([0x3e2a20, 0x2f2d2b, 0x2f3d33]), bld.trim, rise);
  // garden-level window and railing
  const wx = -W / 2 + Math.min(2, W / 4);
  k.b.glass.box(wx, 0.9, front + 0.02, 1.4, 1.0, 0.02, { color: 0x4f5d66, matrix: base });
  for (let i = 0; i < 8; i++) k.b.metal.box(wx - 1.2 + i * 0.34, 0.5, front + 1.2, 0.03, 1.0, 0.03, { color: 0x24221f, matrix: base });
  k.b.metal.box(wx, 1.0, front + 1.2, 2.5, 0.05, 0.05, { color: 0x24221f, matrix: base });
  // planters in the parlour windows
  if (r.chance(0.6)) {
    const p = new THREE.Vector3(-W / 2 + 1.4, GROUND_H + 0.9, front + 0.3).applyMatrix4(base);
    k.trees.crown2.add(mtx(p.x, p.y, p.z, 0, 0.5, 0.25, 0.3), r.pick([P.sage, 0x7f9a66, 0xc8423a]));
  }
  const c0 = new THREE.Vector3(x - 1.05, 0, front).applyMatrix4(base);
  const c1 = new THREE.Vector3(x + 1.05, 0, front + 2.8).applyMatrix4(base);
  k.rects.push({ x0: Math.min(c0.x, c1.x), x1: Math.max(c0.x, c1.x), z0: Math.min(c0.z, c1.z), z1: Math.max(c0.z, c1.z), h: 1.6 });
}

function addFireEscape(k: CityKit, base: THREE.Matrix4, fx: number, front: number, floors: number) {
  const m = k.b.metal;
  const col = 0x2a2826;
  for (let f = 2; f <= floors; f++) {
    const y = fb(f) + 0.02;
    m.box(fx, y, front + 0.65, 3.6, 0.06, 1.3, { color: col, matrix: base });
    for (let s = 0; s < 6; s++) m.box(fx - 1.6 + s * 0.64, y + 0.04, front + 0.65, 0.04, 0.04, 1.26, { color: 0x4a4642, matrix: base });
    m.box(fx, y + 0.98, front + 1.28, 3.6, 0.05, 0.05, { color: col, matrix: base });
    m.box(fx, y + 0.5, front + 1.28, 3.6, 0.03, 0.03, { color: col, matrix: base });
    for (const px of [-1.78, -0.9, 0, 0.9, 1.78]) m.box(fx + px, y + 0.5, front + 1.28, 0.04, 1.0, 0.04, { color: col, matrix: base });
    for (const px of [-1.78, 1.78]) m.box(fx + px, y + 0.98, front + 0.65, 0.05, 0.05, 1.3, { color: col, matrix: base });
    if (f < floors) {
      const ang = Math.atan2(FLOOR_H, 2.7);
      const sm = sub(base, mtx(fx + 0.1, y + FLOOR_H / 2, front + 0.7, 0, 1, 1, 1, 0, ang));
      m.box(0, 0, 0, Math.hypot(FLOOR_H, 2.7), 0.06, 0.62, { color: 0x3a3632, matrix: sm });
      for (const z of [-0.32, 0.32]) m.box(0, 0.45, z, Math.hypot(FLOOR_H, 2.7), 0.04, 0.04, { color: col, matrix: sm });
    }
    k.lines.box(fx, y + 0.5, front + 0.65, 3.6, 1, 1.3, base, { verticals: false });
  }
  // the drop ladder to the sidewalk, hooked up
  m.box(fx + 1.4, GROUND_H - 1.0, front + 1.22, 0.5, 2.0, 0.04, { color: col, matrix: base });
  for (let i = 0; i < 6; i++) m.box(fx + 1.4, GROUND_H - 1.9 + i * 0.32, front + 1.24, 0.5, 0.03, 0.03, { color: 0x4a4642, matrix: base });
}

function addSidewalkShed(k: CityKit, base: THREE.Matrix4, W: number, front: number, r: ReturnType<typeof rng>) {
  // a sidewalk shed under construction scaffolding: green plywood deck on steel pipes
  const d = SIDEWALK - 0.4;
  const h = 3.4;
  k.b.paint.box(0, h, front + d / 2, W, 0.22, d, { color: 0x3f6b4d, matrix: base });
  k.b.paint.box(0, h + 0.55, front + d - 0.05, W, 0.9, 0.06, { color: 0x3f6b4d, matrix: base });
  const n = Math.max(2, Math.round(W / 2.4));
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + (i * W) / n;
    k.b.metal.geometry(CYL6, sub(base, mtx(x, h / 2, front + d - 0.15, 0, 0.06, h, 0.06)), 0x8a8680);
    const p = new THREE.Vector3(x, 0, front + d - 0.15).applyMatrix4(base);
    k.circles.push({ x: p.x, z: p.z, r: 0.12 });
  }
  for (let i = 0; i < 3; i++) k.b.glow.box(-W / 2 + (W * (i + 0.5)) / 3, h - 0.14, front + d / 2, 0.5, 0.06, 0.18, { color: 0xfff1cc, matrix: base });
  const uv = k.posterAtlas.add('post-no-bills', 384, 96, paintTag('POST NO BILLS'));
  atlasQuad(k.b.poster, sub(base, mtx(r.range(-W / 4, W / 4), h + 0.55, front + d - 0.01)), Math.min(W - 1, 3.6), 0.9, uv);
}

function addRooftop(k: CityKit, bld: Building, base: THREE.Matrix4, cx: number, cz: number, tw: number, td: number, H: number, r: ReturnType<typeof rng>, simple: boolean) {
  const paint = k.b.paint;
  const metal = k.b.metal;
  const roofY = H + (bld.roof === 'cornice' ? 0.9 : 0.02);
  // stair bulkhead
  if (!simple && bld.floors >= 3 && tw > 5) {
    const bx = cx - tw / 2 + 2.0;
    const bz = cz - td / 2 + 2.2;
    k.b[bld.wall === 'brownstone' ? 'stone' : bld.wall === 'wood' ? 'stucco' : bld.wall].box(bx, roofY + 1.5, bz, 2.8, 3.0, 3.2, { color: shade(bld.color, 0.92), uvScale: 3, matrix: base, skip: { ny: true } });
    paint.box(bx, roofY + 3.06, bz, 3.0, 0.12, 3.4, { color: 0x6b6560, matrix: base });
    paint.box(bx + 0.4, roofY + 1.1, bz + 1.62, 0.9, 2.1, 0.06, { color: 0x4a4540, matrix: base });
    k.lines.box(bx, roofY + 1.5, bz, 2.8, 3.0, 3.2, base);
  }
  const rt = bld.rooftop ?? 'none';
  if (rt === 'tank') {
    // the New York water tower: a timber barrel on a steel stand
    const tx = cx + r.range(-tw / 5, tw / 5);
    const tz = cz + r.range(-td / 5, td / 6);
    const s = r.range(0.9, 1.15);
    const legH = 3.2 * s;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) metal.box(tx + lx * 1.05 * s, roofY + legH / 2, tz + lz * 1.05 * s, 0.14, legH, 0.14, { color: 0x3c3834, matrix: base });
    for (const y of [legH * 0.45, legH * 0.9]) {
      metal.box(tx, roofY + y, tz - 1.05 * s, 2.2 * s, 0.07, 0.07, { color: 0x3c3834, matrix: base });
      metal.box(tx, roofY + y, tz + 1.05 * s, 2.2 * s, 0.07, 0.07, { color: 0x3c3834, matrix: base });
      metal.box(tx - 1.05 * s, roofY + y, tz, 0.07, 0.07, 2.2 * s, { color: 0x3c3834, matrix: base });
      metal.box(tx + 1.05 * s, roofY + y, tz, 0.07, 0.07, 2.2 * s, { color: 0x3c3834, matrix: base });
    }
    metal.box(tx, roofY + legH, tz, 2.7 * s, 0.14, 2.7 * s, { color: 0x3c3834, matrix: base });
    const barrelH = 3.4 * s;
    k.b.wood.geometry(CYL, sub(base, mtx(tx, roofY + legH + barrelH / 2 + 0.07, tz, 0, 1.25 * s, barrelH, 1.25 * s)), r.pick([0xb48a5e, 0x9c7a55, 0x8f7158]), 0);
    for (let i = 0; i < 4; i++) metal.geometry(TORUS, sub(base, mtx(tx, roofY + legH + 0.4 + i * barrelH * 0.27, tz, 0, 1.27 * s, 1.27 * s, 0.4, Math.PI / 2)), 0x2a2826);
    paint.geometry(CONE, sub(base, mtx(tx, roofY + legH + barrelH + 0.55 * s, tz, 0, 1.4 * s, 1.0 * s, 1.4 * s)), 0x5a504a);
    paint.geometry(SPHERE, sub(base, mtx(tx, roofY + legH + barrelH + 1.12 * s, tz, 0, 0.14, 0.14, 0.14)), 0x2a2826);
    if (!simple) k.lines.box(tx, roofY + legH + barrelH / 2, tz, 2.5 * s, barrelH, 2.5 * s, base, { verticals: false });
  } else if (rt === 'vents') {
    for (let i = 0; i < 3; i++) {
      const vx = cx + r.range(-tw / 3, tw / 3);
      const vz = cz + r.range(-td / 3, td / 4);
      metal.box(vx, roofY + 0.5, vz, r.range(1, 1.8), 1.0, r.range(0.9, 1.5), { color: 0xb8b2a8, matrix: base });
      metal.geometry(CYL, sub(base, mtx(vx, roofY + 1.3, vz, 0, 0.3, 0.6, 0.3)), 0x9a948c);
    }
  } else if (rt === 'antenna') {
    const ax = cx + tw / 4;
    const az = cz;
    metal.geometry(CYL6, sub(base, mtx(ax, roofY + 4, az, 0, 0.08, 8, 0.08)), 0x3c3834);
    for (let i = 0; i < 3; i++) metal.box(ax, roofY + 4 + i * 1.6, az, 1.4 - i * 0.3, 0.05, 0.05, { color: 0x3c3834, matrix: base });
    paint.geometry(SPHERE, sub(base, mtx(ax, roofY + 8.1, az, 0, 0.14, 0.14, 0.14)), 0xc8423a);
    paint.geometry(SPHERE, sub(base, mtx(cx - tw / 4, roofY + 1.0, cz, 0, 0.9, 0.9, 0.25, 0.4)), 0xe4e0d6);
  } else if (rt === 'garden') {
    for (let i = 0; i < 3; i++) {
      const gx = cx - tw / 3 + i * (tw / 3);
      k.b.wood.box(gx, roofY + 0.3, cz - td / 4, 1.8, 0.6, 0.9, { color: P.wood, uvScale: M.wood, matrix: base });
      const wp = new THREE.Vector3(gx, roofY + 1.1, cz - td / 4).applyMatrix4(base);
      k.trees.crown2.add(mtx(wp.x, wp.y, wp.z, r.next() * 6, 0.55, 0.45, 0.55), r.pick([P.sage, 0x7f9a66]));
    }
  } else if (rt === 'court') {
    const cw = Math.min(tw - 2, 12);
    const cd = Math.min(td - 2, 10);
    const tex = k.courtTex.terracotta;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), new THREE.MeshLambertMaterial({ map: tex }));
    const g = m.geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < g.count; i++) g.setX(i, g.getX(i) * 0.5);
    m.rotation.x = -Math.PI / 2;
    const p = new THREE.Vector3(cx, roofY + 0.05, cz).applyMatrix4(base);
    m.position.copy(p);
    m.rotation.z = ROT[bld.facing];
    m.receiveShadow = true;
    k.extra.push(m);
    fenceRect(k, sub(base, mtx(cx, 0, cz)), 0, 0, cw + 0.6, cd + 0.6, roofY + 0.05, 3.2, false);
    hoop(k, sub(base, mtx(cx - cw / 2 + 0.4, roofY + 0.05, cz, Math.PI / 2)));
  }
  if (bld.rooftopSign) {
    const uv = k.signAtlas.add(`roof-${bld.rooftopSign}`, 512, 128, paintRooftopSign(bld.rooftopSign));
    const sw = Math.min(tw * 0.85, bld.rooftopSign.length * 0.9 + 2.4);
    const sh = sw / 4;
    const z = cz + td / 2 - 1.4;
    for (const px of [-sw / 2 + 0.4, 0, sw / 2 - 0.4]) metal.box(cx + px, roofY + sh / 2 + 0.6, z - 0.2, 0.12, sh + 1.2, 0.12, { color: P.charcoal, matrix: base });
    metal.box(cx, roofY + sh / 2 + 1.1, z - 0.05, sw + 0.2, sh + 0.2, 0.12, { color: P.charcoal, matrix: base });
    atlasQuad(k.b.sign, sub(base, mtx(cx, roofY + sh / 2 + 1.1, z + 0.02)), sw, sh, uv);
    // bulbs along the top
    for (let i = 0; i < Math.round(sw / 0.7); i++) k.b.glow.box(cx - sw / 2 + 0.3 + i * 0.7, roofY + sh + 1.28, z + 0.04, 0.12, 0.12, 0.12, { color: 0xffe7b0, matrix: base });
  }
}

export function addCollider(k: CityKit, b: Building, H: number) {
  const f = footprint(b);
  k.rects.push({ ...f, h: H });
}

export function addShopfront(k: CityKit, bld: Building, base: THREE.Matrix4, W: number, front: number, r: ReturnType<typeof rng>) {
  const paint = k.b.paint;
  const shop = bld.shop!;
  const exhibit = !!bld.exhibit;
  const dark = 0x2a2724;
  const pil = 0.5;
  // cast-iron pilasters, a cornice over the sign band, and a stone base
  for (const px of [-W / 2 + pil / 2, W / 2 - pil / 2]) {
    paint.box(px, GROUND_H / 2, front + 0.14, pil, GROUND_H, 0.28, { color: bld.trim, matrix: base });
    paint.box(px, GROUND_H - 0.25, front + 0.2, pil + 0.12, 0.2, 0.36, { color: shade(bld.trim, 1.1), matrix: base });
  }
  paint.box(0, GROUND_H - 0.25, front + 0.12, W, 0.5, 0.24, { color: bld.trim, matrix: base });
  paint.box(0, GROUND_H - 0.02, front + 0.1, W + 0.1, 0.1, 0.2, { color: shade(bld.trim, 1.15), matrix: base });
  const inner = W - 2 * pil - 0.2;
  const doorW = exhibit ? 2.0 : 1.2;
  const winW = inner - doorW - 0.3;
  const winX = -W / 2 + pil + 0.1 + winW / 2;
  const doorX = W / 2 - pil - 0.1 - doorW / 2;
  const signY = 3.2;
  if (shop.shutter && !exhibit) {
    // the shop is closed: a roll-down steel shutter with a tag on it
    k.b.shutter.box(0, 1.5, front + 0.06, W - 2 * pil, 3.0, 0.08, { color: r.pick([0xd8d4cc, 0xb9c4c8, 0xc8bfa8]), uvScale: M.shutter, matrix: base });
    paint.box(0, 3.05, front + 0.2, W - 2 * pil, 0.3, 0.3, { color: 0x6e6a64, matrix: base });
    const uv = k.posterAtlas.add(`tag-${(hash(bld.id) % 6) + 1}`, 256, 96, paintTag(''));
    atlasQuad(k.b.poster, sub(base, mtx(r.range(-W / 5, W / 5), 1.4, front + 0.105)), Math.min(W - 1.6, 2.8), 1.05, uv);
  } else {
    const uv = k.artAtlas.add(`display-${shop.window ?? 'plain'}`, 256, 160, paintDisplay(shop.window ?? 'plain'));
    const parts = exhibit ? 2 : winW > 4.5 ? 2 : 1;
    const pw = winW / parts;
    for (let i = 0; i < parts; i++) {
      const x = winX - winW / 2 + pw * (i + 0.5);
      // each layer stands a little proud of the wall behind it, so none of them flicker up close
      paint.box(x, 1.72, front - 0.02, pw, 2.5, 0.08, { color: dark, matrix: base });
      atlasQuad(k.b.display, sub(base, mtx(x, 1.75, front + 0.04)), pw - 0.16, 2.2, uv);
      // a transom strip of small panes above the display
      k.b.glass.box(x, 2.96, front + 0.035, pw - 0.16, 0.36, 0.02, { color: 0xd8c08a, matrix: base });
      paint.box(x, 2.76, front + 0.03, pw, 0.06, 0.08, { color: bld.trim, matrix: base });
      paint.box(x, 0.36, front + 0.1, pw, 0.72, 0.2, { color: shade(bld.trim, 0.85), matrix: base });
      paint.box(x - pw / 2 + 0.03, 1.8, front + 0.05, 0.06, 2.6, 0.1, { color: bld.trim, matrix: base });
    }
    // recessed glazed door
    paint.box(doorX, 1.4, front - 0.3, doorW, 2.8, 0.06, { color: exhibit ? P.charcoal : r.pick([P.forest, 0x6c5446, P.charcoal, 0x7a3b33]), matrix: base });
    paint.box(doorX, 1.45, front - 0.14, doorW + 0.1, 2.9, 0.3, { color: 0x34302c, matrix: base, skip: { pz: true, nz: true } });
    k.b.glass.box(doorX, 1.7, front - 0.26, doorW * 0.68, 1.5, 0.02, { color: 0xe4c48a, matrix: base });
    if (!exhibit && r.chance(0.5)) {
      // a little neon OPEN sign in the window
      k.b.glow.box(winX + winW / 2 - 0.6, 2.3, front + 0.02, 0.7, 0.24, 0.02, { color: r.pick([0xff5a4a, 0x6fe0ff, 0xffd060]), matrix: base });
    }
  }
  k.lines.box(0, GROUND_H / 2, front + 0.14, W, GROUND_H, 0.28, base, { verticals: false });
  // sign board with thickness
  const sw = shop.noSign ? 0 : Math.min(W - 1.2, exhibit ? 11 : 7.5);
  if (sw) {
  const sh = sw / 4.8;
  const suv = k.signAtlas.add(`sign-${shop.name}-${shop.signColor}`, 384, 80, paintSign(shop));
  paint.box(0, signY + sh / 2 - 0.1, front + 0.3, sw + 0.12, sh + 0.12, 0.14, { color: P.charcoal, matrix: base });
  atlasQuad(k.b.sign, sub(base, mtx(0, signY + sh / 2 - 0.1, front + 0.375)), sw, sh, suv);
  k.lines.box(0, signY + sh / 2 - 0.1, front + 0.3, sw + 0.12, sh + 0.12, 0.14, base);
  // a neon line under the board
  k.b.glow.box(0, signY - 0.16, front + 0.4, sw * 0.96, 0.05, 0.05, { color: [0xff4a5a, 0x3ad0ff, 0xffb03a, 0x6aff9a, 0xc87aff][hash(shop.name) % 5], matrix: base });
  // gooseneck lamps over the sign
  for (const px of [-sw / 3, sw / 3]) {
    k.b.metal.box(px, signY + sh + 0.15, front + 0.6, 0.05, 0.05, 0.6, { color: 0x24221f, matrix: base });
    k.b.glow.box(px, signY + sh + 0.08, front + 0.88, 0.22, 0.08, 0.14, { color: 0xfff0c8, matrix: base });
  }
  }
  // awning
  if (shop.awning != null && !shop.shutter) {
    const aw = winW + 0.3;
    const depth = 1.6;
    const tilt = 0.38;
    const top = 2.95;
    const am = sub(base, mtx(winX, top - Math.sin(tilt) * depth * 0.5, front + Math.cos(tilt) * depth * 0.5, 0, 1, 1, 1, tilt));
    k.b.awning.box(0, 0, 0, aw, 0.05, depth, { color: shop.awning, uvScale: 1, matrix: am });
    for (const sx of [-aw / 2, aw / 2]) {
      const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
      k.b.awning.quad(V(sx, top, front), V(sx, top - Math.sin(tilt) * depth, front + Math.cos(tilt) * depth), V(sx, top, front + Math.cos(tilt) * depth), V(sx, top, front), [[0, 0], [1, 0], [1, 1], [0, 1]], shade(shop.awning, 0.85), 0, sub(base, mtx(winX, 0, 0)));
    }
    const valance = sub(base, mtx(winX, top - Math.sin(tilt) * depth - 0.14, front + Math.cos(tilt) * depth));
    k.b.awning.box(0, 0, 0, aw, 0.3, 0.04, { color: shop.awning, uvScale: 1, matrix: valance });
    k.lines.box(0, 0, 0, aw, 0.05, depth, am, { verticals: false });
  }
  // a projecting blade sign on some shops
  if (!exhibit && r.chance(0.45)) {
    const bx = -W / 2 + 0.35;
    const buv = k.bladeAtlas.add(`blade-${shop.name}`, 80, 224, paintBlade(shop));
    k.b.metal.box(bx, 4.2, front + 0.55, 0.06, 0.06, 1.1, { color: 0x24221f, matrix: base });
    k.b.paint.box(bx, 3.9, front + 0.95, 0.12, 1.6, 0.62, { color: P.charcoal, matrix: base });
    atlasQuad(k.b.blade, sub(base, mtx(bx + 0.065, 3.9, front + 0.95, Math.PI / 2)), 0.56, 1.5, buv);
    atlasQuad(k.b.blade, sub(base, mtx(bx - 0.065, 3.9, front + 0.95, -Math.PI / 2)), 0.56, 1.5, buv);
  }
}

/* ------------------------------------------------------------------------------------------ */
/*                                   streets and ground                                        */
/* ------------------------------------------------------------------------------------------ */

export function addStreets(k: CityKit, plan: CityPlan) {
  const pad = 60;
  k.b.asphalt.ground(-EDGE.x - pad, -EDGE.z - pad, EDGE.x + pad, EDGE.z + pad, 0, P.asphalt, M.asphalt);
  const curb = (x0: number, z0: number, x1: number, z1: number) => {
    k.b.sidewalk.box((x0 + x1) / 2, CURB_H / 2, (z0 + z1) / 2, x1 - x0, CURB_H, z1 - z0, { color: P.sidewalk, uvScale: M.sidewalk });
    // granite kerb: a lighter band around the edge
    const t = 0.3;
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0, x0 + t, z1], [x1 - t, z0, x1, z1]]) {
      k.b.stone.box((a + c) / 2, CURB_H / 2 + 0.006, (b + d) / 2, c - a, CURB_H + 0.012, d - b, { color: 0xc9c4ba, uvScale: M.stone, skip: { ny: true } });
    }
    k.plinths.push({ x0, x1, z0, z1 });
    k.lines.box((x0 + x1) / 2, CURB_H / 2, (z0 + z1) / 2, x1 - x0, CURB_H, z1 - z0, undefined, { verticals: false });
  };
  for (const bl of plan.blocks) {
    const p = bl.plinth;
    curb(p.x0, p.z0, p.x1, p.z1);
    const l = bl.lot;
    if (bl.ground === 'courtyard') k.b.concrete.ground(l.x0 + 1, l.z0 + 1, l.x1 - 1, l.z1 - 1, CURB_H + 0.004, 0xd6cfc2, M.concrete);
    if (bl.ground === 'paved') k.b.stone.ground(l.x0, l.z0, l.x1, l.z1, CURB_H + 0.004, 0xd9cdb8, M.stone);
    if (bl.ground === 'park') {
      k.b.grass.ground(plan.park.x0, plan.park.z0, plan.park.x1, plan.park.z1, CURB_H + 0.004, P.grass, M.grass);
      k.b.stone.ground(plan.plaza.x0, plan.plaza.z0, plan.plaza.x1, plan.plaza.z1, CURB_H + 0.004, 0xd8cfbf, M.stone);
    }
    if (bl.ground === 'playground') k.b.concrete.ground(l.x0 + 0.5, l.z0 + 0.5, l.x1 - 0.5, l.z1 - 0.5, CURB_H + 0.004, 0xcfc8bc, M.concrete);
    if (bl.ground === 'stadium') k.b.stone.ground(l.x0, l.z0, l.x1, l.z1, CURB_H + 0.004, 0xd3c9b6, M.stone);
  }
  // outer sidewalks, outside the outer road
  const X = BOUNDS.x1;
  const Z = BOUNDS.z1;
  const sw = SIDEWALK;
  curb(-X - sw, -Z - sw, X + sw, -Z);
  curb(-X - sw, Z, X + sw, Z + sw);
  curb(-X - sw, -Z, -X, Z);
  curb(X, -Z, X + sw, Z);
  // world boundary: the car stays on the outer road
  k.rects.push({ x0: -X - 30, x1: -X + 0.3, z0: -Z - 30, z1: Z + 30 }, { x0: X - 0.3, x1: X + 30, z0: -Z - 30, z1: Z + 30 });
  k.rects.push({ x0: -X - 30, x1: X + 30, z0: -Z - 30, z1: -Z + 0.3 }, { x0: -X - 30, x1: X + 30, z0: Z - 0.3, z1: Z + 30 });

  // markings: double yellow centre lines, white lane dashes, stop bars and ladder crosswalks
  const mark = k.b.paint;
  const near = (v: number, arr: number[], d: number) => arr.some((a) => Math.abs(a - v) < d);
  const yellow = 0xe2b34a;
  const white = 0xf0ebe0;
  const xEnd = BOUNDS.x1;
  const zEnd = BOUNDS.z1;
  const cross = ROAD_HALF + SIDEWALK;
  for (const xs of STREET_X) {
    for (let z = -zEnd; z < zEnd; z += 2) {
      if (near(z + 1, STREET_Z, cross + 0.5)) continue;
      for (const o of [-0.16, 0.16]) mark.ground(xs + o - 0.06, z, xs + o + 0.06, z + 2.02, 0.012, yellow);
    }
    for (let z = -zEnd; z < zEnd; z += 6) {
      if (near(z + 1.5, STREET_Z, cross + 2)) continue;
      for (const o of [-3, 3]) mark.ground(xs + o - 0.07, z, xs + o + 0.07, z + 3, 0.012, white);
    }
  }
  for (const zs of STREET_Z) {
    for (let x = -xEnd; x < xEnd; x += 2) {
      if (near(x + 1, STREET_X, cross + 0.5)) continue;
      for (const o of [-0.16, 0.16]) mark.ground(x, zs + o - 0.06, x + 2.02, zs + o + 0.06, 0.012, yellow);
    }
    for (let x = -xEnd; x < xEnd; x += 6) {
      if (near(x + 1.5, STREET_X, cross + 2)) continue;
      for (const o of [-3, 3]) mark.ground(x, zs + o - 0.07, x + 3, zs + o + 0.07, 0.012, white);
    }
  }
  for (const xs of STREET_X)
    for (const zs of STREET_Z) {
      for (const s of [-1, 1]) {
        const c = ROAD_HALF + 1.5;
        // ladder crosswalks: two rails and wide rungs
        for (const o of [-1.4, 1.4]) {
          mark.ground(xs - ROAD_HALF, zs + s * c + o - 0.12, xs + ROAD_HALF, zs + s * c + o + 0.12, 0.013, white);
          mark.ground(xs + s * c + o - 0.12, zs - ROAD_HALF, xs + s * c + o + 0.12, zs + ROAD_HALF, 0.013, white);
        }
        for (let i = 0; i < 9; i++) {
          const o = -ROAD_HALF + 0.4 + i * 1.4;
          mark.ground(xs + o - 0.32, zs + s * c - 1.3, xs + o + 0.32, zs + s * c + 1.3, 0.013, white);
          mark.ground(xs + s * c - 1.3, zs + o - 0.32, xs + s * c + 1.3, zs + o + 0.32, 0.013, white);
        }
        // stop bars
        mark.ground(xs + (s > 0 ? 0.2 : -ROAD_HALF), zs + s * (c + 2.0) - 0.22, xs + (s > 0 ? ROAD_HALF : -0.2), zs + s * (c + 2.0) + 0.22, 0.013, white);
        mark.ground(xs + s * (c + 2.0) - 0.22, zs + (s > 0 ? -ROAD_HALF : 0.2), xs + s * (c + 2.0) + 0.22, zs + (s > 0 ? -0.2 : ROAD_HALF), 0.013, white);
      }
      // a manhole in each intersection
      k.b.metal.geometry(CYL, mtx(xs + 2.2, 0.006, zs - 1.6, 0, 0.42, 0.01, 0.42), 0x4a4642);
    }
  // asphalt patches and manholes along the streets
  const r = rng(909);
  for (let i = 0; i < 60; i++) {
    const alongX = r.chance(0.5);
    const s = alongX ? r.pick(STREET_Z) : r.pick(STREET_X);
    const t = r.range(-95, 95);
    if (near(t, alongX ? STREET_X : STREET_Z, cross + 2)) continue;
    const o = r.range(-ROAD_HALF + 1, ROAD_HALF - 1);
    const [x, z] = alongX ? [t, s + o] : [s + o, t];
    if (r.chance(0.5)) k.b.metal.geometry(CYL, mtx(x, 0.006, z, 0, 0.4, 0.01, 0.4), 0x4a4642);
    else k.b.asphalt.ground(x - r.range(0.8, 2), z - r.range(0.6, 1.4), x + r.range(0.8, 2), z + r.range(0.6, 1.4), 0.005, shade(P.asphalt, r.range(0.82, 0.92)), M.asphalt);
  }
  // paths: park gravel, the social lane, playground rubber, the running track
  for (const p of plan.paths) {
    if (p.kind === 'gravel') k.b.gravel.ground(p.x0, p.z0, p.x1, p.z1, CURB_H + 0.008, 0xe5d9bf, M.gravel);
    else if (p.kind === 'rubber') k.b.rubber.ground(p.x0, p.z0, p.x1, p.z1, CURB_H + 0.007, 0x4f7f8c, M.gravel);
    else if (p.kind === 'track') {
      k.b.rubber.ground(p.x0, p.z0, p.x1, p.z1, CURB_H + 0.007, 0xb5503a, M.gravel);
      for (let i = 1; i < 5; i++) {
        const x = p.x0 + ((p.x1 - p.x0) * i) / 5;
        mark.ground(x - 0.05, p.z0, x + 0.05, p.z1, CURB_H + 0.012, white);
      }
    } else k.b.asphalt.ground(p.x0, p.z0, p.x1, p.z1, CURB_H + 0.006, 0x8a857e, M.asphalt);
  }
}

/** The skyline beyond the playable edge: simple towers with a painted facade and lit windows. */
export function addSkyline(k: CityKit, towers: Tower[]) {
  const f = k.b.facade;
  for (const t of towers) {
    const m = mtx(t.x, 0, t.z, Math.atan2(-t.x, -t.z));
    if (t.skin === 'glass') {
      k.b.curtain.box(0, t.h / 2, 0, t.w, t.h, t.d, { color: t.color, uvScale: T.CURTAIN_REPEAT * 1.6, matrix: m, skip: { ny: true } });
      k.b.metal.box(0, t.h + 1.2, 0, t.w * 0.8, 2.4, t.d * 0.8, { color: 0x6b7276, matrix: m, skip: { ny: true } });
      if (t.crown === 'spire' || t.crown === 'stepped') k.b.metal.geometry(CYL6, sub(m, mtx(0, t.h + 14, 0, 0, 0.35, 24, 0.35)), 0xb8bcbe);
      continue;
    }
    f.box(0, t.h / 2, 0, t.w, t.h, t.d, { color: t.color, uvScale: 24.8, matrix: m, skip: { ny: true }, ao: 0 });
    if (t.crown === 'stepped') {
      f.box(0, t.h + 4, 0, t.w * 0.7, 8, t.d * 0.7, { color: t.color, uvScale: 24.8, matrix: m, skip: { ny: true } });
      f.box(0, t.h + 10, 0, t.w * 0.4, 6, t.d * 0.4, { color: t.color, uvScale: 24.8, matrix: m, skip: { ny: true } });
      k.b.metal.geometry(CYL6, sub(m, mtx(0, t.h + 18, 0, 0, 0.3, 10, 0.3)), 0x9a948c);
    } else if (t.crown === 'spire') {
      k.b.stone.geometry(CONE, sub(m, mtx(0, t.h + 7, 0, Math.PI / 4, t.w * 0.45, 14, t.d * 0.45)), shade(t.color, 1.05));
    } else if (t.crown === 'tank') {
      k.b.wood.geometry(CYL, sub(m, mtx(t.w * 0.2, t.h + 4.5, 0, 0, 1.6, 3.6, 1.6)), 0x9c7a55);
      k.b.paint.geometry(CONE, sub(m, mtx(t.w * 0.2, t.h + 6.8, 0, 0, 1.8, 1.1, 1.8)), 0x5a504a);
      k.b.metal.box(t.w * 0.2, t.h + 1.4, 0, 2.6, 2.8, 2.6, { color: 0x3c3834, matrix: m });
    } else {
      k.b.stone.box(0, t.h + 0.3, 0, t.w + 0.4, 0.6, t.d + 0.4, { color: shade(t.color, 0.9), uvScale: 3, matrix: m });
    }
  }
}

/* ------------------------------------------------------------------------------------------ */
/*                                     courts and fences                                       */
/* ------------------------------------------------------------------------------------------ */

export function fenceRect(k: CityKit, base: THREE.Matrix4, cx: number, cz: number, w: number, d: number, y: number, h: number, collide: boolean, gap?: { side: 'n' | 's' | 'e' | 'w'; w: number }) {
  const sides: { x: number; z: number; len: number; ry: number; side: 'n' | 's' | 'e' | 'w' }[] = [
    { x: cx, z: cz - d / 2, len: w, ry: 0, side: 'n' },
    { x: cx, z: cz + d / 2, len: w, ry: 0, side: 's' },
    { x: cx - w / 2, z: cz, len: d, ry: Math.PI / 2, side: 'w' },
    { x: cx + w / 2, z: cz, len: d, ry: Math.PI / 2, side: 'e' },
  ];
  for (const s of sides) {
    const segs: [number, number][] = gap && gap.side === s.side ? [[-s.len / 2, -gap.w / 2], [gap.w / 2, s.len / 2]] : [[-s.len / 2, s.len / 2]];
    for (const [a, b] of segs) {
      const len = b - a;
      const mid = (a + b) / 2;
      const m = sub(base, mtx(s.x + (s.ry ? 0 : mid), y + h / 2, s.z + (s.ry ? mid : 0), s.ry));
      const V = (x: number, yy: number) => new THREE.Vector3(x, yy, 0);
      const u = len / 0.9;
      const v = h / 0.9;
      k.b.chainlink.quad(V(-len / 2, -h / 2), V(len / 2, -h / 2), V(len / 2, h / 2), V(-len / 2, h / 2), [[0, 0], [u, 0], [u, v], [0, v]], 0x9a9a96, 0, m);
      k.b.metal.box(0, h / 2, 0, len, 0.07, 0.07, { color: 0x6e6c68, matrix: m });
      k.b.metal.box(0, 0.05 - h / 2, 0, len, 0.05, 0.05, { color: 0x6e6c68, matrix: m });
      for (let p = 0; p <= Math.ceil(len / 3); p++) {
        const px = -len / 2 + (p * len) / Math.ceil(len / 3);
        k.b.metal.geometry(CYL6, sub(m, mtx(px, 0, 0, 0, 0.05, h, 0.05)), 0x6e6c68);
      }
      if (collide) {
        const c0 = new THREE.Vector3(-len / 2, 0, -0.15).applyMatrix4(m);
        const c1 = new THREE.Vector3(len / 2, 0, 0.15).applyMatrix4(m);
        k.rects.push({ x0: Math.min(c0.x, c1.x), x1: Math.max(c0.x, c1.x), z0: Math.min(c0.z, c1.z), z1: Math.max(c0.z, c1.z), h });
      }
    }
  }
}

export function hoop(k: CityKit, m: THREE.Matrix4) {
  // m: base of the pole, facing +z toward the court. A New York park hoop: gooseneck steel, metal backboard, chain net
  k.b.metal.geometry(CYL, sub(m, mtx(0, 1.7, 0, 0, 0.1, 3.4, 0.1)), 0x2f4a3c);
  k.b.metal.box(0, 3.3, 0.5, 0.12, 0.12, 1.0, { color: 0x2f4a3c, matrix: m });
  k.b.metal.box(0, 3.35, 1.0, 1.8, 1.1, 0.06, { color: 0xeeeae0, matrix: m });
  k.b.paint.box(0, 3.2, 1.035, 0.6, 0.45, 0.01, { color: 0xc8693f, matrix: m });
  k.b.paint.box(0, 3.2, 1.04, 0.5, 0.35, 0.012, { color: 0xeeeae0, matrix: m });
  k.b.metal.geometry(TORUS, sub(m, mtx(0, 3.02, 1.28, 0, 0.24, 0.24, 0.24, Math.PI / 2)), 0xd9772e);
  k.b.metal.geometry(new THREE.CylinderGeometry(0.24, 0.16, 0.42, 10, 1, true), sub(m, mtx(0, 2.8, 1.28)), 0xbdbab2);
  k.lines.box(0, 3.35, 1.0, 1.8, 1.1, 0.06, m);
}

function goal(k: CityKit, m: THREE.Matrix4, s = 1) {
  const w = 5 * s;
  const h = 2 * s;
  for (const x of [-w / 2, w / 2]) k.b.paint.geometry(CYL6, sub(m, mtx(x, h / 2, 0, 0, 0.07, h, 0.07)), 0xf4efe4);
  k.b.paint.box(0, h, 0, w, 0.12, 0.12, { color: 0xf4efe4, matrix: m });
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  k.b.chainlink.quad(V(-w / 2, 0, -1.2 * s), V(w / 2, 0, -1.2 * s), V(w / 2, h, 0), V(-w / 2, h, 0), [[0, 0], [w, 0], [w, 2], [0, 2]], 0xdddddd, 0, m);
}

export function addCourts(k: CityKit, plan: CityPlan) {
  for (const c of plan.courts) {
    const y = CURB_H + 0.014;
    const base = mtx(c.x, CURB_H, c.z, c.rot);
    if (c.kind === 'handball') {
      // the city's game: a concrete handball wall and its court
      k.b.paint.ground(c.x - (Math.abs(Math.sin(c.rot)) > 0.5 ? c.d : c.w) / 2, c.z - (Math.abs(Math.sin(c.rot)) > 0.5 ? c.w : c.d) / 2, c.x + (Math.abs(Math.sin(c.rot)) > 0.5 ? c.d : c.w) / 2, c.z + (Math.abs(Math.sin(c.rot)) > 0.5 ? c.w : c.d) / 2, y, 0x3f6f7d);
      k.b.concrete.box(0, 2.4, -c.d / 2, c.w + 1, 4.8, 0.5, { color: 0xd9d4ca, uvScale: M.concrete, matrix: base });
      k.b.paint.box(0, 1.0, -c.d / 2 + 0.26, c.w + 1, 0.08, 0.02, { color: 0xc8423a, matrix: base });
      k.lines.box(0, 2.4, -c.d / 2, c.w + 1, 4.8, 0.5, base);
      const p0 = new THREE.Vector3(-(c.w + 1) / 2, 0, -c.d / 2 - 0.3).applyMatrix4(base);
      const p1 = new THREE.Vector3((c.w + 1) / 2, 0, -c.d / 2 + 0.3).applyMatrix4(base);
      k.rects.push({ x0: Math.min(p0.x, p1.x), x1: Math.max(p0.x, p1.x), z0: Math.min(p0.z, p1.z), z1: Math.max(p0.z, p1.z), h: 4.8 });
      continue;
    }
    const art = c.art ? COURT_ART[c.art] : undefined;
    const tex = art ? paintGround(art, c.w, c.d, k.quality) : c.kind === 'soccer' || c.kind === 'pitch' ? k.courtTex.pitch : k.courtTex[c.variant ?? 'terracotta'];
    const geo = new THREE.PlaneGeometry(c.w, c.d);
    if (c.kind === 'half' && !art) {
      const g = geo.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < g.count; i++) g.setX(i, g.getX(i) * 0.5);
    }
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    if (c.variant === 'purple' && !art) mat.color.setHex(0xd8c4e8);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.set(-Math.PI / 2, 0, c.rot);
    mesh.position.set(c.x, y, c.z);
    mesh.receiveShadow = true;
    k.extra.push(mesh);
    if (c.kind === 'basketball' || c.kind === 'half') {
      if (c.fence) fenceRect(k, base, 0, 0, c.w + 3, c.d + 3, 0, 3.6, true, { side: 's', w: 3.5 });
      if (c.hoops) {
        hoop(k, sub(base, mtx(-c.w / 2 - 0.2, 0, 0, Math.PI / 2)));
        if (c.kind === 'basketball') hoop(k, sub(base, mtx(c.w / 2 + 0.2, 0, 0, -Math.PI / 2)));
        k.circles.push(pt(base, -c.w / 2 - 0.2, 0, 0.3));
        if (c.kind === 'basketball') k.circles.push(pt(base, c.w / 2 + 0.2, 0, 0.3));
      }
      if (c.kind === 'half' && c.fence) {
        const uv = k.artAtlas.add('courtboard', 256, 128, paintCourtBoard());
        k.b.paint.box(c.w / 2 + 1.5, 2.4, -c.d / 2 + 2, 0.1, 1.2, 2.2, { color: P.charcoal, matrix: base });
        atlasQuad(k.b.art, sub(base, mtx(c.w / 2 + 1.44, 2.4, -c.d / 2 + 2, -Math.PI / 2)), 2.0, 1.0, uv);
      }
      if (c.label) {
        const uv = k.signAtlas.add(`court-${c.label}`, 384, 64, paintStreetSign(c.label));
        k.b.metal.box(0, 3.85, -c.d / 2 - 1.55, 4.2, 0.8, 0.06, { color: P.forest, matrix: base });
        atlasQuad(k.b.sign, sub(base, mtx(0, 3.85, -c.d / 2 - 1.51)), 4, 0.68, uv);
        atlasQuad(k.b.sign, sub(base, mtx(0, 3.85, -c.d / 2 - 1.59, Math.PI)), 4, 0.68, uv);
      }
    } else if (c.kind === 'soccer') {
      goal(k, sub(base, mtx(-c.w / 2 + 0.3, 0, 0, Math.PI / 2)), 0.7);
      goal(k, sub(base, mtx(c.w / 2 - 0.3, 0, 0, -Math.PI / 2)), 0.7);
      if (c.fence) fenceRect(k, base, 0, 0, c.w + 1.5, c.d + 1.5, 0, 4.2, true, { side: 'n', w: 4 });
      if (c.cage) {
        // a caged pitch: the fence continues overhead as a frame
        for (let i = 0; i <= 4; i++) k.b.metal.box(-c.w / 2 - 0.75 + (i * (c.w + 1.5)) / 4, 4.2, 0, 0.06, 0.06, c.d + 1.5, { color: 0x6e6c68, matrix: base });
      }
    }
  }
}

/** Draw a piece of ground art at its real size. */
function paintGround(a: GroundArt, w: number, d: number, quality: 'low' | 'medium' | 'high') {
  const u = a.u * (quality === 'high' ? 1 : quality === 'medium' ? 0.8 : 0.5);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * u);
  cv.height = Math.round(d * u);
  a.paint(cv.getContext('2d')!, cv.width, cv.height, u);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Paint on plazas, crossings and sidewalks. */
export function addGrounds(k: CityKit, plan: CityPlan) {
  const cache = new Map<string, THREE.Texture>();
  for (const g of plan.grounds) {
    const art = GROUND_ART[g.art];
    if (!art) continue;
    const key = `${g.art}-${g.w}-${g.d}`;
    let t = cache.get(key);
    if (!t) cache.set(key, (t = paintGround(art, g.w, g.d, k.quality)));
    const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(g.w, g.d), mat);
    mesh.rotation.set(-Math.PI / 2, 0, g.rot ?? 0);
    mesh.position.set(g.x, (g.road ? 0 : CURB_H) + 0.03, g.z);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    k.extra.push(mesh);
  }
}

function pt(base: THREE.Matrix4, x: number, z: number, r: number): Circle {
  const v = new THREE.Vector3(x, 0, z).applyMatrix4(base);
  return { x: v.x, z: v.z, r };
}

/* ------------------------------------------------------------------------------------------ */
/*                                     street furniture                                        */
/* ------------------------------------------------------------------------------------------ */

const STREET_NAME_AT = (plan: CityPlan, axis: 'x' | 'z', at: number) => plan.streets.find((s) => s.axis === axis && s.at === at)?.name ?? '';

export function addItems(k: CityKit, plan: CityPlan) {
  const p = k.b.paint;
  const mt = k.b.metal;
  const r = rng(808);
  const onSidewalk = (x: number, z: number) => plan.blocks.some((b) => x > b.plinth.x0 && x < b.plinth.x1 && z > b.plinth.z0 && z < b.plinth.z1 && !(x > b.lot.x0 && x < b.lot.x1 && z > b.lot.z0 && z < b.lot.z1));
  for (const it of plan.items) {
    const y = CURB_H + (it.y ?? 0);
    const m = mtx(it.x, y, it.z, it.rot ?? 0, it.scale ?? 1, it.scale ?? 1, it.scale ?? 1);
    switch (it.kind) {
      case 'tree': {
        const s = (it.scale ?? 1) * r.range(0.85, 1.15);
        if (onSidewalk(it.x, it.z)) {
          // a tree pit with a low iron guard
          p.ground(it.x - 0.75, it.z - 0.75, it.x + 0.75, it.z + 0.75, CURB_H + 0.01, 0x4a3a2c);
          for (const [dx, dz, w, d] of [[0, -0.75, 1.5, 0.04], [0, 0.75, 1.5, 0.04], [-0.75, 0, 0.04, 1.5], [0.75, 0, 0.04, 1.5]] as const) mt.box(it.x + dx, CURB_H + 0.25, it.z + dz, w, 0.03, d, { color: 0x24221f });
          for (const [dx, dz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) mt.box(it.x + dx, CURB_H + 0.15, it.z + dz, 0.04, 0.3, 0.04, { color: 0x24221f });
        }
        // a London plane or honey locust: a lean trunk, two limbs, and a loose crown of several clumps
        k.trees.trunk.add(mtx(it.x, CURB_H + 1.7 * s, it.z, 0, 0.15 * s, 3.4 * s, 0.15 * s), 0x6a5a48);
        const lean = r.next() * Math.PI * 2;
        for (const da of [0, 2.4]) {
          const a = lean + da;
          k.trees.trunk.add(mtx(it.x + Math.cos(a) * 0.45 * s, CURB_H + 3.9 * s, it.z + Math.sin(a) * 0.45 * s, -a, 0.08 * s, 1.6 * s, 0.08 * s, 0, 0.5), 0x6a5a48);
        }
        const tone = r.pick([0x7a9650, 0x6f8b4c, 0x86a05a, 0x62803f, 0x8ea562, 0x739055]);
        k.trees.crown.add(mtx(it.x, CURB_H + 4.6 * s, it.z, r.next() * 6, 1.7 * s, 1.25 * s, 1.7 * s), tone);
        for (let c = 0; c < 5; c++) {
          const a = lean + c * 1.3 + r.range(-0.3, 0.3);
          const d = r.range(0.9, 1.6) * s;
          const cs = r.range(0.8, 1.15) * s;
          k.trees.crown2.add(mtx(it.x + Math.cos(a) * d, CURB_H + r.range(3.9, 5.6) * s, it.z + Math.sin(a) * d, r.next() * 6, cs, cs * 0.8, cs), shade(tone, r.range(0.86, 1.14)));
        }
        k.circles.push({ x: it.x, z: it.z, r: 0.3 });
        break;
      }
      case 'lamp': {
        // New York cobra-head street light
        mt.geometry(CYL, sub(m, mtx(0, 0.4, 0, 0, 0.16, 0.8, 0.16)), 0x5a5e5c);
        mt.geometry(CYL6, sub(m, mtx(0, 3.6, 0, 0, 0.08, 7.2, 0.08)), 0x5a5e5c);
        mt.box(0, 7.25, 0.9, 0.08, 0.08, 1.9, { color: 0x5a5e5c, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, -0.12)) });
        mt.box(0, 7.3, 1.95, 0.42, 0.18, 0.8, { color: 0x6e726f, matrix: m });
        k.b.glow.box(0, 7.19, 1.95, 0.32, 0.04, 0.6, { color: 0xfff0c4, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.2 });
        break;
      }
      case 'bench': {
        for (let i = 0; i < 3; i++) k.b.wood.box(0, 0.48, -0.18 + i * 0.18, 1.8, 0.05, 0.14, { color: 0x9a6a3e, matrix: m });
        for (let i = 0; i < 2; i++) k.b.wood.box(0, 0.72 + i * 0.16, -0.3, 1.8, 0.1, 0.04, { color: 0x9a6a3e, matrix: m });
        for (const x of [-0.75, 0.75]) mt.box(x, 0.35, -0.05, 0.08, 0.7, 0.55, { color: 0x2f4a3c, matrix: m });
        k.lines.box(0, 0.5, -0.05, 1.8, 0.1, 0.55, m, { verticals: false });
        break;
      }
      case 'hoop':
        hoop(k, m);
        k.circles.push({ x: it.x, z: it.z, r: 0.3 });
        break;
      case 'goal':
        goal(k, m, it.scale ?? 1);
        break;
      case 'bleacher': {
        const s = it.scale ?? 1;
        for (let i = 0; i < 4; i++) {
          k.b.wood.box(0, 0.35 + i * 0.42, -i * 0.6, 8 * s, 0.08, 0.5, { color: 0xc9a273, matrix: m });
          mt.box(0, 0.17 + i * 0.21, -i * 0.6, 8 * s, 0.34 + i * 0.42, 0.06, { color: 0x8e8c88, matrix: m });
        }
        k.lines.box(0, 0.9, -0.9, 8 * s, 1.8, 2.4, m);
        k.rects.push(rectOf(m, 8 * s, 2.6, -0.9));
        break;
      }
      case 'kiosk': {
        k.b.stucco.box(0, 1.2, 0, 2.6, 2.4, 1.8, { color: P.cream, uvScale: M.stucco, matrix: m });
        k.b.awning.box(0, 2.55, 0.2, 3.0, 0.08, 2.4, { color: P.forest, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, 0.12)) });
        k.b.glass.box(0, 1.35, 0.91, 1.8, 0.9, 0.02, { color: 0xe4c48a, matrix: m });
        const uv = k.signAtlas.add(`label-${it.label}`, 256, 64, paintLabel(it.label ?? ''));
        atlasQuad(k.b.sign, sub(m, mtx(0, 2.15, 0.92)), 2.2, 0.55, uv);
        k.lines.box(0, 1.2, 0, 2.6, 2.4, 1.8, m);
        k.rects.push(rectOf(m, 2.7, 1.9));
        break;
      }
      case 'cart': {
        // a street food cart with an umbrella
        mt.box(0, 0.8, 0, 2.0, 1.0, 1.0, { color: 0xc9ccc8, matrix: m });
        p.box(0, 0.8, 0.505, 1.9, 0.5, 0.01, { color: r.pick([0xc8423a, 0x2f5d8a, P.mustard]), matrix: m });
        for (const x of [-0.7, 0.7]) p.geometry(CYL, sub(m, mtx(x, 0.25, 0.52, 0, 0.25, 0.06, 0.25, Math.PI / 2)), 0x2f2d2b);
        mt.geometry(CYL6, sub(m, mtx(0, 1.9, 0, 0, 0.03, 2.0, 0.03)), 0x2f2d2b);
        k.b.awning.geometry(CONE, sub(m, mtx(0, 2.85, 0, 0, 1.4, 0.5, 1.4)), r.pick([P.terracotta, P.mustard, P.dustyBlue, 0xc8423a]));
        const uv = k.signAtlas.add(`label-${it.label}`, 256, 64, paintLabel(it.label ?? '', CSS.offWhite));
        atlasQuad(k.b.sign, sub(m, mtx(0, 1.45, 0.505)), 1.5, 0.38, uv);
        k.rects.push(rectOf(m, 2.1, 1.1));
        break;
      }
      case 'bike':
      case 'bikeRack': {
        if (it.kind === 'bikeRack') for (const x of [-0.5, 0.5]) mt.geometry(TORUS, sub(m, mtx(x, 0.45, 0, 0, 0.45, 0.45, 0.6, 0, 0)), 0x6e726f);
        for (const x of [-0.5, 0.5]) mt.geometry(TORUS, sub(m, mtx(x + (it.kind === 'bikeRack' ? 0 : 0), 0.35, it.kind === 'bikeRack' ? 0.35 : 0, 0, 0.33, 0.33, 0.33)), 0x2f2d2b);
        p.box(0, 0.6, it.kind === 'bikeRack' ? 0.35 : 0, 1.0, 0.05, 0.05, { color: it.color ?? P.forest, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.45 });
        break;
      }
      case 'hydrant':
        mt.geometry(CYL, sub(m, mtx(0, 0.4, 0, 0, 0.16, 0.8, 0.16)), 0xc8a12e);
        mt.geometry(SPHERE, sub(m, mtx(0, 0.82, 0, 0, 0.16, 0.12, 0.16)), 0xc8a12e);
        mt.geometry(CYL, sub(m, mtx(0, 0.55, 0, 0, 0.07, 0.5, 0.07, 0, Math.PI / 2)), 0xc8a12e);
        k.circles.push({ x: it.x, z: it.z, r: 0.25 });
        break;
      case 'trash':
        mt.geometry(new THREE.CylinderGeometry(0.34, 0.26, 1, 12, 1, true), sub(m, mtx(0, 0.5, 0)), 0x2f4a3c);
        p.geometry(CYL, sub(m, mtx(0, 0.75, 0, 0, 0.3, 0.3, 0.3)), 0xd8d3c8);
        k.circles.push({ x: it.x, z: it.z, r: 0.33 });
        break;
      case 'mailbox':
        mt.box(0, 0.6, 0, 0.55, 1.0, 0.55, { color: 0x2f4f8a, matrix: m });
        mt.geometry(CYL, sub(m, mtx(0, 1.1, 0, 0, 0.275, 0.55, 0.275, 0, Math.PI / 2)), 0x2f4f8a);
        mt.box(0, 0.05, 0, 0.6, 0.1, 0.6, { color: 0x24221f, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.35 });
        break;
      case 'meter':
        mt.geometry(CYL6, sub(m, mtx(0, 0.6, 0, 0, 0.04, 1.2, 0.04)), 0x5a5e5c);
        mt.box(0, 1.3, 0, 0.26, 0.4, 0.2, { color: 0x3a3e3c, matrix: m });
        k.b.glow.box(0, 1.36, 0.105, 0.16, 0.08, 0.01, { color: 0x8fe0a0, matrix: m });
        break;
      case 'newsbox': {
        mt.box(0, 0.6, 0, 0.55, 0.9, 0.5, { color: it.color ?? 0xc8423a, matrix: m });
        k.b.glass.box(0, 0.75, 0.26, 0.4, 0.3, 0.01, { color: 0xd8d0b8, matrix: m });
        mt.box(0, 0.08, 0, 0.5, 0.16, 0.45, { color: 0x24221f, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.33 });
        break;
      }
      case 'electrical':
        mt.box(0, 0.6, 0, 0.9, 1.2, 0.5, { color: 0x8f938d, matrix: m });
        k.lines.box(0, 0.6, 0, 0.9, 1.2, 0.5, m);
        k.circles.push({ x: it.x, z: it.z, r: 0.5 });
        break;
      case 'dumpster':
        mt.box(0, 0.7, 0, 2.2, 1.2, 1.4, { color: it.color ?? P.forest, matrix: m });
        mt.box(0, 1.36, -0.05, 2.25, 0.08, 1.5, { color: 0x24221f, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, -0.08)) });
        for (const x of [-0.9, 0.9]) mt.geometry(CYL, sub(m, mtx(x, 0.08, 0.6, 0, 0.08, 0.06, 0.08)), 0x24221f);
        k.rects.push(rectOf(m, 2.3, 1.5));
        break;
      case 'steam': {
        // an orange-and-white steam stack over a manhole
        for (let i = 0; i < 4; i++) p.geometry(CYL, sub(m, mtx(0, 0.25 + i * 0.5, 0, 0, 0.32, 0.5, 0.32)), i % 2 ? 0xf2ede2 : 0xe07a2e);
        k.anim.steam.push({ x: it.x, z: it.z });
        k.circles.push({ x: it.x, z: it.z, r: 0.4 });
        break;
      }
      case 'planter': {
        k.b.concrete.box(0, 0.3, 0, 1.4, 0.6, 1.4, { color: 0xbab4aa, uvScale: M.concrete, matrix: m });
        k.trees.crown2.add(mtx(it.x, y + 0.95, it.z, r.next() * 6, 0.7, 0.5, 0.7), r.pick([P.sage, 0x7f9a66, 0x8fa86a]));
        k.circles.push({ x: it.x, z: it.z, r: 0.7 });
        break;
      }
      case 'cafeTable': {
        mt.geometry(CYL, sub(m, mtx(0, 0.72, 0, 0, 0.4, 0.04, 0.4)), 0xe9e4d8);
        mt.geometry(CYL6, sub(m, mtx(0, 1.3, 0, 0, 0.03, 2.4, 0.03)), 0x34322f);
        k.b.awning.geometry(CONE, sub(m, mtx(0, 2.4, 0, 0, 1.3, 0.45, 1.3)), r.pick([0xc8423a, P.forest, 0x2f2d2b]));
        for (const x of [-0.6, 0.6]) mt.box(x, 0.45, 0, 0.4, 0.9, 0.4, { color: 0x2f4a3c, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.6 });
        break;
      }
      case 'busShelter': {
        for (const x of [-1.6, 1.6]) mt.box(x, 1.25, 0, 0.08, 2.5, 0.08, { color: 0x34322f, matrix: m });
        mt.box(0, 2.55, 0, 3.6, 0.1, 1.6, { color: 0x5a5e5c, matrix: m });
        k.b.glass.box(0, 1.3, -0.7, 3.2, 2.0, 0.03, { color: 0x9fb2b8, matrix: m });
        const uv = k.artAtlas.add('display-social', 256, 160, paintDisplay('social'));
        atlasQuad(k.b.display, sub(m, mtx(1.2, 1.4, -0.66)), 1.2, 1.9, uv);
        k.rects.push(rectOf(m, 3.6, 0.4, -0.7));
        break;
      }
      case 'signal': {
        // a traffic signal on a mast arm reaching over the lanes it controls, with both street names
        const xs = STREET_X.reduce((a2, b2) => (Math.abs(b2 - it.x) < Math.abs(a2 - it.x) ? b2 : a2));
        const zs = STREET_Z.reduce((a2, b2) => (Math.abs(b2 - it.z) < Math.abs(a2 - it.z) ? b2 : a2));
        const ns = it.label === 'ns';
        const dx = ns ? Math.sign(xs - it.x) : 0;
        const dz = ns ? 0 : Math.sign(zs - it.z);
        const base0 = mtx(it.x, CURB_H, it.z);
        mt.geometry(CYL, sub(base0, mtx(0, 3.2, 0, 0, 0.13, 6.4, 0.13)), 0x5a5e5c);
        mt.box(dx * 2.6, 6.1, dz * 2.6, ns ? 5.2 : 0.12, 0.12, ns ? 0.12 : 5.2, { color: 0x5a5e5c, matrix: base0 });
        for (const d of [2.4, 4.6]) {
          mt.box(dx * d, 5.5, dz * d, ns ? 0.38 : 0.34, 1.1, ns ? 0.34 : 0.38, { color: 0xc8a12e, matrix: base0 });
          mt.box(dx * d, 6.0, dz * d, 0.06, 0.24, 0.06, { color: 0x5a5e5c, matrix: base0 });
          k.anim.signals.push({ x: it.x + dx * d, y: CURB_H + 5.5, z: it.z + dz * d, rot: 0, axis: ns ? 'ns' : 'ew' });
        }
        const nx = STREET_NAME_AT(plan, 'x', xs);
        const nz = STREET_NAME_AT(plan, 'z', zs);
        const ux = k.signAtlas.add(`street-${nx}`, 256, 48, paintStreetSign(nx));
        const uz = k.signAtlas.add(`street-${nz}`, 256, 48, paintStreetSign(nz));
        for (const sgn of [1, -1]) {
          atlasQuad(k.b.sign, mtx(it.x, CURB_H + 3.3, it.z + sgn * 0.03, sgn > 0 ? 0 : Math.PI), 2.0, 0.38, uz);
          atlasQuad(k.b.sign, mtx(it.x + sgn * 0.03, CURB_H + 2.85, it.z, sgn > 0 ? Math.PI / 2 : -Math.PI / 2), 2.0, 0.38, ux);
        }
        k.circles.push({ x: it.x, z: it.z, r: 0.2 });
        break;
      }
      case 'camera': {
        mt.geometry(CYL6, sub(m, mtx(0, 2.4, 0, 0, 0.07, 4.8, 0.07)), 0x5a5e5c);
        mt.box(0, 4.7, 0.3, 0.08, 0.08, 0.6, { color: 0x5a5e5c, matrix: m });
        mt.box(0, 4.55, 0.7, 0.3, 0.26, 0.6, { color: 0xe9e4d8, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, 0.35)) });
        k.b.glow.box(0, 4.42, 1.0, 0.08, 0.08, 0.02, { color: 0xff3b2e, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.15 });
        break;
      }
      case 'flagpole': {
        mt.geometry(CYL6, sub(m, mtx(0, 4, 0, 0, 0.06, 8, 0.06)), 0xd8d3c8);
        mt.geometry(SPHERE, sub(m, mtx(0, 8.05, 0, 0, 0.12, 0.12, 0.12)), 0xc8a12e);
        k.anim.flags.push({ x: it.x, y: CURB_H + 7.0, z: it.z, rot: (it.rot ?? 0) + Math.PI / 2, color: it.color ?? 0xc8423a, w: 2.2, h: 1.3 });
        k.circles.push({ x: it.x, z: it.z, r: 0.15 });
        break;
      }
      case 'stringLights': {
        // poles across the square with bulbs on catenary wires
        const span = 16;
        for (const s of [-1, 1]) mt.geometry(CYL6, sub(m, mtx((s * span) / 2, 2.4, 0, 0, 0.05, 4.8, 0.05)), 0x24221f);
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const x = -span / 2 + u * span;
          const sag = Math.sin(u * Math.PI) * 0.8;
          k.b.glow.geometry(SPHERE, sub(m, mtx(x, 4.6 - sag, 0, 0, 0.08, 0.1, 0.08)), 0xffe2a0);
          if (i < 20) mt.box(x + span / 40, 4.65 - sag, 0, span / 20, 0.015, 0.015, { color: 0x24221f, matrix: m });
        }
        break;
      }
      case 'speaker': {
        mt.box(0, 0.6, 0, 1.0, 1.2, 0.8, { color: 0x24221f, matrix: m });
        for (const yy of [0.35, 0.85]) p.geometry(CYL, sub(m, mtx(0, yy, 0.41, 0, 0.28, 0.02, 0.28, Math.PI / 2)), 0x4a4642);
        mt.box(0, 1.4, 0, 1.0, 0.4, 0.6, { color: 0x3a3632, matrix: m });
        k.circles.push({ x: it.x, z: it.z, r: 0.6 });
        break;
      }
      case 'poster': {
        const uv = k.posterAtlas.add(`poster-${it.label}`, 160, 240, paintPoster(it.label ?? ''));
        atlasQuad(k.b.poster, sub(m, mtx(0, 1.9, 0.02)), 0.95, 1.42, uv);
        break;
      }
      case 'subway': {
        // a subway entrance: green railings around a stair, two globe lamps and a station sign
        const lines = plan.stations.find((s) => s.id === it.label)?.lines ?? [];
        const name = plan.stations.find((s) => s.id === it.label)?.name ?? '';
        const len = 3.6;
        const w = 1.9;
        k.b.tile.box(0, -0.5, 0, w - 0.2, 1.0, len - 0.2, { color: 0xffffff, uvScale: M.tile, matrix: m, skip: { py: true } });
        for (let i = 0; i < 8; i++) k.b.stone.box(0, -0.05 - i * 0.12, -len / 2 + 0.3 + i * 0.4, w - 0.3, 0.12, 0.4, { color: 0xbab4aa, uvScale: M.stone, matrix: m });
        for (const s of [-1, 1]) {
          mt.box((s * w) / 2, 0.55, 0, 0.06, 1.1, len, { color: 0x2f5d3d, matrix: m, skip: {} });
          mt.box((s * w) / 2, 1.1, 0, 0.1, 0.08, len + 0.1, { color: 0x2f5d3d, matrix: m });
          for (let i = 0; i < 9; i++) mt.box((s * w) / 2, 0.55, -len / 2 + (i * len) / 8, 0.04, 1.1, 0.04, { color: 0x2f5d3d, matrix: m });
          mt.geometry(CYL6, sub(m, mtx((s * w) / 2, 1.45, len / 2, 0, 0.05, 0.7, 0.05)), 0x2f5d3d);
          k.b.glow.geometry(SPHERE, sub(m, mtx((s * w) / 2, 1.9, len / 2, 0, 0.2, 0.2, 0.2)), 0x7fe0a0);
        }
        mt.box(0, 0.55, -len / 2, w, 1.1, 0.06, { color: 0x2f5d3d, matrix: m });
        const uv = k.signAtlas.add(`subway-${it.label}`, 384, 96, paintSubway(name, lines));
        mt.box(0, 1.55, -len / 2, w + 0.3, 0.5, 0.06, { color: 0x24221f, matrix: m });
        atlasQuad(k.b.sign, sub(m, mtx(0, 1.55, -len / 2 + 0.04)), w + 0.2, 0.46, uv);
        atlasQuad(k.b.sign, sub(m, mtx(0, 1.55, -len / 2 - 0.04, Math.PI)), w + 0.2, 0.46, uv);
        k.rects.push(rectOf(m, w + 0.2, len + 0.2));
        break;
      }
      case 'streetSign': {
        mt.geometry(CYL6, sub(m, mtx(0, 1.6, 0, 0, 0.05, 3.2, 0.05)), 0x34322f);
        k.circles.push({ x: it.x, z: it.z, r: 0.18 });
        break;
      }
      case 'plaque': {
        k.b.stone.box(0, 0.55, 0, 1.3, 1.1, 0.3, { color: P.stone, uvScale: M.stone, matrix: m });
        const uv = k.artAtlas.add(`plaque-${it.label}`, 320, 180, paintPlaque(it.label ?? ''));
        atlasQuad(k.b.art, sub(m, mtx(0, 0.62, 0.16, 0, 1, 1, 1, -0.2)), 1.1, 0.62, uv);
        k.circles.push({ x: it.x, z: it.z, r: 0.5 });
        break;
      }
      case 'totem': {
        const ex = EXHIBITS.filter((e) => e.enabled)[Number(it.label) - 1];
        const title = ex?.shortLabel || ex?.exhibitTitle || '';
        p.box(0, 1.5, 0, 0.9, 3.0, 0.35, { color: P.forest, matrix: m });
        p.box(0, 3.06, 0, 1.05, 0.12, 0.5, { color: P.mustard, matrix: m });
        const uv = k.artAtlas.add(`totem-${it.label}`, 160, 240, paintTotem(it.label ?? '', title));
        atlasQuad(k.b.art, sub(m, mtx(0, 1.75, 0.18)), 0.8, 1.2, uv);
        atlasQuad(k.b.art, sub(m, mtx(0, 1.75, -0.18, Math.PI)), 0.8, 1.2, uv);
        k.lines.box(0, 1.5, 0, 0.9, 3.0, 0.35, m);
        k.circles.push({ x: it.x, z: it.z, r: 0.5 });
        break;
      }
      case 'billboard': {
        const w = 7;
        const h = 3.4;
        const elevated = (it.y ?? 0) > 0;
        if (!elevated) for (const x of [-w / 3, w / 3]) mt.geometry(CYL6, sub(m, mtx(x, 2.2, 0, 0, 0.12, 4.4, 0.12)), 0x34322f);
        else for (const x of [-w / 3, 0, w / 3]) mt.box(x, 1.6, -0.3, 0.14, 3.2, 0.14, { color: 0x34322f, matrix: m });
        const by = elevated ? 3.2 + h / 2 : 4.4 + h / 2;
        mt.box(0, by, -0.05, w + 0.3, h + 0.3, 0.2, { color: P.charcoal, matrix: m });
        mt.box(0, by - h / 2 - 0.3, 0.3, w + 0.3, 0.06, 0.6, { color: 0x4a4642, matrix: m });
        for (let i = 0; i < 3; i++) k.b.glow.box(-w / 3 + (i * w) / 3, by + h / 2 + 0.3, 0.4, 0.3, 0.1, 0.3, { color: 0xfff0c8, matrix: m });
        const uv = k.posterAtlas.add(`billboard-${it.label}`, 512, 248, paintBillboard(it.label ?? ''));
        if (it.label !== 'frame') atlasQuad(k.b.poster, sub(m, mtx(0, by, 0.06)), w, h, uv);
        if (!elevated) k.circles.push({ x: it.x - Math.cos(it.rot ?? 0) * (w / 3) * (it.scale ?? 1), z: it.z + Math.sin(it.rot ?? 0) * (w / 3) * (it.scale ?? 1), r: 0.25 }, { x: it.x + Math.cos(it.rot ?? 0) * (w / 3) * (it.scale ?? 1), z: it.z - Math.sin(it.rot ?? 0) * (w / 3) * (it.scale ?? 1), r: 0.25 });
        break;
      }
      case 'parkedCar': {
        const cab = hash(`${Math.round(it.x)},${Math.round(it.z)}`) % 4 === 0;
        const col = cab ? 0xf2b51d : (it.color ?? P.dustyBlue);
        const cm = mtx(it.x, 0, it.z, it.rot ?? 0);
        const L2 = r.range(3.9, 4.6);
        // a pressed-steel body in profile, a glasshouse, arches, real wheels
        const suv = hash(`${Math.round(it.z)}`) % 3 === 0;
        const sm = sub(cm, mtx(0, 0, 0, 0, 1, 1, L2 / 4.4));
        p.geometry(suv ? CAR_SUV : CAR_BODY, sm, col);
        k.b.glass.geometry(suv ? CAR_SUV_GLASS : CAR_GLASS, sm, 0x2c3840);
        p.box(0, suv ? 1.74 : 1.47, suv ? -0.35 : -0.2, 1.42, 0.07, (suv ? 2.3 : 1.35) * (L2 / 4.4), { color: shade(col, 1.06), matrix: cm });
        p.box(0, 0.3, 0, 1.78, 0.2, L2 * 0.94, { color: 0x1c1b1a, matrix: cm });
        for (const s of [-1, 1]) {
          k.b.glow.box(s * 0.62, 0.72, L2 / 2 - 0.02, 0.36, 0.14, 0.06, { color: 0xfff1c8, matrix: cm });
          p.box(s * 0.66, 0.78, -L2 / 2 + 0.02, 0.34, 0.16, 0.06, { color: 0xb3261e, matrix: cm });
          p.box(s * 0.98, 1.02, L2 * 0.14, 0.16, 0.12, 0.2, { color: shade(col, 0.9), matrix: cm });
          p.box(s * 0.915, 0.66, 0, 0.02, 0.04, L2 * 0.8, { color: shade(col, 0.6), matrix: cm });
        }
        p.box(0, 0.5, L2 / 2 + 0.01, 1.2, 0.2, 0.06, { color: 0x1c1b1a, matrix: cm });
        p.box(0, 0.46, -L2 / 2 - 0.01, 1.6, 0.16, 0.08, { color: 0x1c1b1a, matrix: cm });
        for (const z of [-L2 * 0.3, L2 * 0.31])
          for (const s of [-1, 1]) {
            p.geometry(CYL, sub(cm, mtx(s * 0.8, 0.36, z, 0, 0.36, 0.24, 0.36, 0, Math.PI / 2)), 0x181716);
            k.b.metal.geometry(CYL, sub(cm, mtx(s * 0.83, 0.36, z, 0, 0.21, 0.22, 0.21, 0, Math.PI / 2)), 0xc9ccc8);
          }
        if (cab) {
          // the roof light and a black stripe along the doors
          p.box(0, 1.62, -0.15, 0.7, 0.22, 0.28, { color: 0xf6f0e2, matrix: cm });
          k.b.glow.box(0, 1.62, -0.15, 0.6, 0.12, 0.3, { color: 0xfff4d0, matrix: cm });
          for (const sx of [-1, 1]) p.box(sx * 0.915, 0.62, 0, 0.02, 0.1, L2 * 0.7, { color: 0x2a2826, matrix: cm });
        }
        k.rects.push(rectOf(cm, 1.9, L2 + 0.1));
        break;
      }
      default:
        break;
    }
  }
}

export function rectOf(m: THREE.Matrix4, w: number, d: number, dz = 0): Rect {
  const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => new THREE.Vector3(x, 0, z + dz).applyMatrix4(m));
  return { x0: Math.min(...pts.map((p) => p.x)), x1: Math.max(...pts.map((p) => p.x)), z0: Math.min(...pts.map((p) => p.z)), z1: Math.max(...pts.map((p) => p.z)) };
}

/** Free-standing mural walls on plazas. */
export function addWalls(k: CityKit, plan: CityPlan) {
  for (const w of plan.walls) {
    const ry = w.facing === 's' ? 0 : w.facing === 'n' ? Math.PI : w.facing === 'e' ? Math.PI / 2 : -Math.PI / 2;
    const m = mtx(w.x, CURB_H, w.z, ry);
    k.b.brick.box(0, w.h / 2, 0, w.w, w.h, w.d, { color: P.brickLight, uvScale: M.brick, matrix: m, ao: 3 });
    k.b.stone.box(0, w.h + 0.08, 0, w.w + 0.2, 0.16, w.d + 0.2, { color: 0xd8cfbf, uvScale: M.stone, matrix: m });
    const big = w.mural === 'wall-of-names';
    const pw = big ? 2040 : w.mural === 'orientation' ? 1024 : 768;
    const ph = Math.round((pw * (w.h - 0.5)) / (w.w - 0.4));
    const atlas = big ? k.posterAtlas : k.muralAtlas;
    const uv = atlas.add(`mural-${w.mural}`, pw, ph, paintMural(w.mural));
    atlasQuad(big ? k.b.poster : k.b.mural, sub(m, mtx(0, w.h / 2, w.d / 2 + 0.02)), w.w - 0.4, w.h - 0.5, uv);
    k.lines.box(0, w.h / 2, 0, w.w, w.h, w.d, m);
    k.rects.push(rectOf(m, w.w, w.d + 0.2));
  }
}

/** Finalise: turn every builder into a mesh. */
/** Hero murals: each wall has its own texture, painted over the masonry's relief and weathered with it. */
export function addHeroes(k: CityKit, heroes: HeroWall[]) {
  const std = k.quality !== 'low';
  const brickN = std ? (k.mats.brick as THREE.MeshStandardMaterial).normalMap : null;
  for (const h of heroes) {
    const m = muralFor(h.key);
    if (!m) continue;
    const ppm = Math.min(k.quality === 'high' ? 80 : k.quality === 'medium' ? 60 : 34, 1840 / Math.max(h.w, h.h));
    const cv = document.createElement('canvas');
    cv.width = Math.round(h.w * ppm);
    cv.height = Math.round(h.h * ppm);
    m.paint(cv.getContext('2d')!, cv.width, cv.height);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(h.w, h.h);
    const uv = geo.getAttribute('uv');
    geo.setAttribute('uv1', new THREE.Float32BufferAttribute(Array.from({ length: uv.count * 2 }, (_, i) => (i % 2 ? uv.getY((i - 1) / 2) * h.h : uv.getX(i / 2) * h.w) / M.brick), 2));
    let mat: THREE.Material;
    if (std) {
      const n = brickN!.clone();
      n.channel = 1;
      n.needsUpdate = true;
      const sm = new THREE.MeshStandardMaterial({ map: t, normalMap: n, roughness: 0.82, envMapIntensity: 0.3 });
      sm.normalScale.setScalar(0.55);
      T.weather(sm, 0.5);
      mat = sm;
    } else mat = new THREE.MeshLambertMaterial({ map: t });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(h.x, CURB_H + h.y + h.h / 2, h.z);
    mesh.rotation.y = ROT[h.facing];
    mesh.receiveShadow = std;
    k.extra.push(mesh);
  }
  releasePhotoCache();
}

export function finalise(k: CityKit, quality: 'low' | 'medium' | 'high') {
  const group = new THREE.Group();
  const shadows = quality !== 'low';
  const add = (key: BuilderKey, cast: boolean, receive = true) => {
    for (const gb of k.b[key].chunks.values()) {
      if (!gb.vertexCount) continue;
      const mesh = new THREE.Mesh(gb.build(), k.mats[key]);
      mesh.castShadow = cast && shadows;
      mesh.receiveShadow = receive && shadows;
      mesh.matrixAutoUpdate = false;
      mesh.name = key;
      group.add(mesh);
    }
  };
  for (const key of ['asphalt', 'sidewalk', 'grass', 'gravel', 'rubber'] as const) add(key, false);
  for (const key of ['brick', 'stucco', 'wood', 'stone', 'concrete', 'paint', 'metal', 'awning', 'tile', 'shutter', 'facade', 'curtain'] as const) add(key, true);
  add('roof', false);
  for (const key of ['sign', 'blade', 'art', 'mural', 'poster', 'display', 'glass', 'glow'] as const) add(key, false);
  add('chainlink', false, false);
  add('contact', false, false);
  const frameMat = quality === 'low' ? new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }) : new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, envMapIntensity: 0.4 });
  const frame = k.windows.frame.build(WINDOW_FRAME, frameMat, { castShadow: false });
  const simpleW = k.windows.simple.build(WINDOW_SIMPLE, frameMat, { castShadow: false });
  const wideW = k.windows.wide.build(WINDOW_WIDE, frameMat, { castShadow: false });
  const loftW = k.windows.loft.build(WINDOW_LOFT, frameMat, { castShadow: false });
  const shadeMat = quality === 'low' ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const shades = k.windows.shade.build(WINDOW_SHADE, shadeMat, { castShadow: false });
  const glass = k.windows.glass.build(WINDOW_GLASS, windowMaterial(WIN_W, WIN_H, false));
  const lit = k.windows.lit.build(WINDOW_GLASS, windowMaterial(WIN_W, WIN_H, true));
  const trunk = k.trees.trunk.build(new THREE.CylinderGeometry(0.7, 1, 1, 7), new THREE.MeshLambertMaterial({ color: 0xffffff }), { castShadow: shadows });
  // a lumpy, leafy clump instead of a smooth ball
  const crownGeo = new THREE.IcosahedronGeometry(1, quality === 'high' ? 3 : 2);
  {
    const a = crownGeo.getAttribute('position') as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      const n = Math.sin(v.x * 7.1 + v.y * 3.3) * Math.sin(v.y * 6.3 - v.z * 4.7) * Math.sin(v.z * 7.7 + v.x * 2.9);
      const f = Math.sin(v.x * 19 + v.z * 7) * Math.sin(v.y * 17 + v.x * 5) * Math.sin(v.z * 21 + v.y * 9);
      v.multiplyScalar(1 + n * 0.16 + f * 0.085);
      a.setXYZ(i, v.x, v.y, v.z);
    }
    crownGeo.computeVertexNormals();
  }
  const crown = k.trees.crown.build(crownGeo, k.mats.crown, { castShadow: shadows });
  const crown2 = k.trees.crown2.build(crownGeo, k.mats.crown, { castShadow: shadows });
  group.add(frame, simpleW, wideW, loftW, shades, glass, lit, trunk, crown, crown2);
  for (const e of k.extra) group.add(e);
  if (quality !== 'low') group.add(k.lines.build(0x2a2018, 0.3));
  for (const a of [k.signAtlas, k.artAtlas, k.muralAtlas, k.posterAtlas, k.bladeAtlas]) a.texture.needsUpdate = true;
  return group;
}

/* ------------------------------------------------------------------------------------------ */

export function shade(hex: number, k: number) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  c.r = Math.min(1, c.r);
  c.g = Math.min(1, c.g);
  c.b = Math.min(1, c.b);
  return c.getHex();
}

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export { EL_X };
export type { Court, StaticItem, PlaceId };
