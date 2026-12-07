/**
 * Landmarks and installations: Chilo's, Kroc Gym (a building you can drive into), the cinema on
 * Iverson Lane, the elevated line over Record Street, the public sculptures, the course
 * installations, and the small animated life of the streets (signals, flags, steam, the train).
 */
import * as THREE from 'three';
import { P, CSS } from './palette';
import { rng } from './rng';
import { GeoBuilder, mtx, type GeoLike } from './geo';
import { M } from './textures';
import { ARTWORK_BY_ID } from '../content/artworks';
import { CURB_H, EL_DECK, EL_X, GROUND_H, STREET_Z, ROAD_HALF, SIDEWALK, buildingHeight, type Building, type CityPlan, type SpotPlace } from './layout';
import { CONE, CYL, CYL6, SPHERE, TORUS, ROT, addBuilding, atlasQuad, rectOf, shade, sub, type CityKit, type Rect } from './city';
import { paintPlaque, paintPoster, paintRooftopSign, paintSign } from './art';
import { FONT, drawAthlete, drawBall, paper, sketchRect, sketchLine, text } from './draw';

type C = CanvasRenderingContext2D;
const BRONZE = 0x8a6a44;

/* ------------------------------------------------------------------------------------------ */
/*                                    shared figure statues                                    */
/* ------------------------------------------------------------------------------------------ */

const CAPS = new THREE.CapsuleGeometry(1, 1, 4, 10);
/** A stylised human figure in bronze (or any colour), built from capsules. h = height. */
function statue(gb: GeoLike, m: THREE.Matrix4, h: number, pose: 'stand' | 'run' | 'fist' | 'lift' | 'pose', color = BRONZE) {
  const s = h / 1.8;
  const limb = (x0: number, y0: number, x1: number, y1: number, r: number, z = 0) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ang = Math.atan2(x1 - x0, y1 - y0);
    gb.geometry(CAPS, sub(m, mtx(((x0 + x1) / 2) * s, ((y0 + y1) / 2) * s, z * s, 0, r * s, (len / 2) * s * 0.75, r * s, 0, -ang)), color);
  };
  gb.geometry(SPHERE, sub(m, mtx(0, 1.66 * s, 0, 0, 0.12 * s, 0.14 * s, 0.12 * s)), color);
  gb.geometry(CAPS, sub(m, mtx(0, 1.22 * s, 0, 0, 0.17 * s, 0.2 * s, 0.12 * s)), color);
  if (pose === 'run') {
    limb(-0.06, 0.92, -0.32, 0.5, 0.07);
    limb(-0.32, 0.5, -0.5, 0.12, 0.06);
    limb(0.06, 0.92, 0.3, 0.6, 0.07);
    limb(0.3, 0.6, 0.18, 0.15, 0.06);
    limb(-0.16, 1.42, -0.36, 1.18, 0.05);
    limb(0.16, 1.42, 0.38, 1.5, 0.05);
  } else if (pose === 'fist') {
    limb(-0.08, 0.9, -0.1, 0.05, 0.07);
    limb(0.08, 0.9, 0.1, 0.05, 0.07);
    limb(0.16, 1.44, 0.22, 1.9, 0.05);
    gb.geometry(SPHERE, sub(m, mtx(0.23 * s, 1.98 * s, 0, 0, 0.07 * s, 0.08 * s, 0.07 * s)), color);
    limb(-0.16, 1.42, -0.2, 0.98, 0.05);
  } else if (pose === 'lift') {
    limb(-0.12, 0.9, -0.2, 0.05, 0.075);
    limb(0.12, 0.9, 0.2, 0.05, 0.075);
    limb(-0.16, 1.44, -0.4, 1.9, 0.055);
    limb(0.16, 1.44, 0.4, 1.9, 0.055);
  } else if (pose === 'pose') {
    limb(-0.1, 0.9, -0.16, 0.05, 0.08);
    limb(0.1, 0.9, 0.16, 0.05, 0.08);
    limb(-0.18, 1.45, -0.46, 1.52, 0.07);
    limb(-0.46, 1.52, -0.42, 1.82, 0.065);
    limb(0.18, 1.45, 0.46, 1.52, 0.07);
    limb(0.46, 1.52, 0.42, 1.82, 0.065);
  } else {
    limb(-0.08, 0.9, -0.1, 0.05, 0.07);
    limb(0.08, 0.9, 0.1, 0.05, 0.07);
    limb(-0.17, 1.42, -0.22, 0.92, 0.05);
    limb(0.17, 1.42, 0.22, 0.92, 0.05);
  }
}

function plinth(k: CityKit, m: THREE.Matrix4, w: number, h: number, d: number) {
  k.b.stone.box(0, h / 2, 0, w, h, d, { color: 0xd8cfbf, uvScale: M.stone, matrix: m });
  k.b.stone.box(0, h + 0.06, 0, w + 0.2, 0.12, d + 0.2, { color: 0xe6ddcc, uvScale: M.stone, matrix: m });
  k.lines.box(0, h / 2, 0, w, h, d, m);
  const c = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
  k.circles.push({ x: c.x, z: c.z, r: Math.max(w, d) / 2 + 0.1 });
}

function plaqueStand(k: CityKit, x: number, z: number, rot: number, id: string, scale = 1) {
  if (!ARTWORK_BY_ID[id]) return;
  const m = mtx(x, CURB_H, z, rot, scale, scale, scale);
  k.b.stone.box(0, 0.55, 0, 1.3, 1.1, 0.3, { color: P.stone, uvScale: M.stone, matrix: m });
  const uv = k.artAtlas.add(`plaque-${id}`, 384, 224, paintPlaque(id));
  atlasQuad(k.b.art, sub(m, mtx(0, 0.66, 0.16, 0, 1, 1, 1, -0.2)), 1.16, 0.68, uv);
  k.circles.push({ x, z, r: 0.5 * scale });
}

function painted(k: CityKit, key: string, w: number, h: number, draw: (c: C, w: number, h: number) => void, atlas: 'art' | 'mural' | 'poster' = 'art') {
  const a = atlas === 'art' ? k.artAtlas : atlas === 'mural' ? k.muralAtlas : k.posterAtlas;
  return a.add(key, w, h, draw);
}

/* ------------------------------------------------------------------------------------------ */
/*                                          Chilo's                                            */
/* ------------------------------------------------------------------------------------------ */

function paintChilosWindow(c: C, w: number, h: number) {
  // the bar from outside: warm light, a counter, and the game on three televisions
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f4cf8e');
  g.addColorStop(1, '#a8673e');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const x = 18 + i * 82;
    c.fillStyle = '#16181c';
    c.fillRect(x, 14, 70, 42);
    c.fillStyle = '#3f8f4a';
    c.fillRect(x + 4, 18, 62, 34);
    sketchLine(c, x + 35, 18, x + 35, 52, { color: 'rgba(255,255,255,0.7)', width: 1.5, passes: 1 });
    drawAthlete(c, x + 22 + i * 6, 50, 28, i === 1 ? 'shoot' : 'kick', '#f6f0e2', { ball: i === 1 ? 'basket' : 'soccer' });
  }
  c.fillStyle = '#5a3420';
  c.fillRect(0, h - 46, w, 14);
  c.fillStyle = '#3a2418';
  c.fillRect(0, h - 32, w, 32);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = '#2a2622';
    c.beginPath();
    c.arc(16 + i * 30, h - 60, 8, 0, Math.PI * 2);
    c.fill();
    c.fillRect(12 + i * 30, h - 56, 8, 14);
  }
  c.fillStyle = 'rgba(255,255,255,0.14)';
  c.beginPath();
  c.moveTo(w * 0.6, 0);
  c.lineTo(w * 0.74, 0);
  c.lineTo(w * 0.42, h);
  c.lineTo(w * 0.28, h);
  c.fill();
}

function paintNeon(label: string, color: string) {
  return (c: C, w: number, h: number) => {
    c.fillStyle = '#1a1614';
    c.fillRect(0, 0, w, h);
    c.shadowColor = color;
    c.shadowBlur = 18;
    text(c, label, w / 2, h / 2 + 2, FONT.display(Math.min(h * 0.7, (w / label.length) * 1.7)), color, 'center', w - 10);
    c.shadowBlur = 0;
    text(c, label, w / 2, h / 2 + 2, FONT.display(Math.min(h * 0.7, (w / label.length) * 1.7)), '#fff6e8', 'center', w - 10);
  };
}

export function buildChilos(k: CityKit, plan: CityPlan) {
  const src = plan.buildings.find((b) => b.landmark === 'chilos')!;
  const bld: Building = { ...src, landmark: undefined, shop: { name: 'CHILO’S', kind: 'bar', awning: 0xb5372c, signColor: '#1f2a44', window: 'trophies', noSign: true }, fireEscape: true, rooftop: 'tank' };
  addBuilding(k, bld);
  const base = mtx(bld.x, CURB_H, bld.z, ROT[bld.facing]);
  const W = bld.w;
  const front = bld.d / 2;
  const H = buildingHeight(bld);
  // the bar windows: replace the generic display with the room and its televisions
  const win = painted(k, 'chilos-window', 288, 160, paintChilosWindow);
  atlasQuad(k.b.display, sub(base, mtx(-W / 2 + 0.6 + (W - 3.4) / 4, 1.75, 0.02 + front)), (W - 3.4) / 2 - 0.2, 2.2, win);
  atlasQuad(k.b.display, sub(base, mtx(-W / 2 + 0.6 + (3 * (W - 3.4)) / 4, 1.75, 0.02 + front)), (W - 3.4) / 2 - 0.2, 2.2, win);
  // a long sign band and a vertical neon blade on the corner
  const band = painted(k, 'chilos-band', 768, 96, paintSign({ name: 'CHILO’S · SPORTS · FOOD · TALK', kind: 'bar', awning: null, signColor: '#1f2a44' }), 'art');
  k.b.paint.box(0, 4.35, front + 0.35, W - 1, 0.95, 0.16, { color: 0x1f2a44, matrix: base });
  atlasQuad(k.b.art, sub(base, mtx(0, 4.35, front + 0.44)), W - 1.2, 0.85, band);
  const blade = painted(k, 'chilos-blade', 96, 384, (c, w, h) => {
    c.fillStyle = '#1a1614';
    c.fillRect(0, 0, w, h);
    c.shadowColor = '#ff5a4a';
    c.shadowBlur = 16;
    'CHILOS'.split('').forEach((l, i) => text(c, l, w / 2, 36 + i * 58, FONT.display(56), '#ff6a5a'));
    c.shadowBlur = 0;
    'CHILOS'.split('').forEach((l, i) => text(c, l, w / 2, 36 + i * 58, FONT.display(56), '#fff0e6'));
  });
  const bx = W / 2 - 0.3;
  k.b.metal.box(bx, 7.2, front + 0.5, 0.08, 0.08, 1.0, { color: 0x24221f, matrix: base });
  k.b.metal.box(bx, 4.8, front + 0.5, 0.08, 0.08, 1.0, { color: 0x24221f, matrix: base });
  k.b.paint.box(bx, 6.0, front + 1.05, 0.2, 3.6, 0.95, { color: 0x1a1614, matrix: base });
  for (const s of [-1, 1]) atlasQuad(k.b.display, sub(base, mtx(bx + s * 0.105, 6.0, front + 1.05, (s * Math.PI) / 2)), 0.86, 3.4, blade);
  // rooftop letters on a steel frame, bulbs along the top
  const roof = painted(k, 'chilos-roof', 512, 128, paintRooftopSign('CHILO’S'), 'art');
  for (const px of [-3, 0, 3]) k.b.metal.box(px, H + 1.6, front - 1.6, 0.12, 3.2, 0.12, { color: 0x24221f, matrix: base });
  atlasQuad(k.b.art, sub(base, mtx(0, H + 2.3, front - 1.52)), 8, 2, roof);
  for (let i = 0; i < 12; i++) k.b.glow.box(-3.9 + i * 0.71, H + 3.45, front - 1.5, 0.14, 0.14, 0.14, { color: 0xffe2a0, matrix: base });
  // the side wall facing the court: a painted welcome
  const side = painted(k, 'chilos-side', 512, 256, (c, w, h) => {
    paper(c, w, h, '#1f2a44', 0.05, 61);
    text(c, 'CHILO’S', w / 2, 60, FONT.display(84), '#e0a92e');
    text(c, 'game on · all welcome', w / 2, 120, FONT.serif(32, true), '#f6f0e2');
    drawBall(c, w * 0.22, 200, 34, 'basket', '#2a2622');
    drawBall(c, w * 0.5, 200, 34, 'soccer', '#2a2622');
    drawAthlete(c, w * 0.8, h - 8, 120, 'celebrate', '#f6f0e2');
  }, 'mural');
  atlasQuad(k.b.mural, sub(base, mtx(W / 2 + 0.04, 6.6, -0.5, Math.PI / 2)), 6.4, 3.2, side);
  // an A-frame chalkboard on the patio
  const ch = painted(k, 'chilos-chalk', 160, 220, (c, w, h) => {
    paper(c, w, h, '#2b302c', 0.08, 71);
    sketchRect(c, 6, 6, w - 12, h - 12, { color: '#d8cfb8', width: 2 });
    text(c, 'TONIGHT', w / 2, 34, FONT.display(30), '#f6f0e2');
    text(c, 'THE GAME', w / 2, 80, FONT.display(30), '#e0a92e');
    text(c, '+ the argument', w / 2, 118, FONT.serif(18, true), '#f6f0e2');
    text(c, 'after', w / 2, 150, FONT.serif(16, true), '#d8cfb8');
    text(c, 'ALL WELCOME', w / 2, 190, FONT.display(24), '#e07a5e');
  });
  const am = mtx(bld.x + 3.5, CURB_H, bld.z + front + 3.2, 0.3);
  for (const s of [-1, 1]) {
    const pm = sub(am, mtx(0, 0.62, s * 0.2, 0, 1, 1, 1, s * 0.2));
    k.b.wood.box(0, 0, 0, 0.8, 1.24, 0.05, { color: 0x6a4a30, uvScale: M.wood, matrix: pm });
    atlasQuad(k.b.art, sub(pm, mtx(0, 0, s * 0.03, s > 0 ? 0 : Math.PI)), 0.7, 1.0, ch);
  }
  k.circles.push({ x: bld.x + 3.5, z: bld.z + front + 3.2, r: 0.5 });
}

/* ------------------------------------------------------------------------------------------ */
/*                                          Kroc Gym                                           */
/* ------------------------------------------------------------------------------------------ */

export interface KrocGym {
  upper: THREE.Group;
  interior: { x0: number; x1: number; z0: number; z1: number };
  wallRects: Rect[];
}

/** Transformation posters and a feed of mirror pictures. */
function paintTransform(i: number) {
  return (c: C, w: number, h: number) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ['#1f2f57', '#6a3d7a', '#8a2f28', '#1f6b52'][i % 4]);
    g.addColorStop(1, '#0d0d10');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    drawAthlete(c, w * 0.28, h * 0.76, h * 0.42, 'sprint', 'rgba(246,240,226,0.55)');
    drawAthlete(c, w * 0.7, h * 0.78, h * 0.56, 'celebrate', '#f6f0e2');
    text(c, ['DAY 1 / DAY 90', 'TRANSFORM', 'SUMMER BODY', '@FITFEED'][i % 4], w / 2, h * 0.1, FONT.display(h * 0.11), '#ffd060', 'center', w - 16);
    text(c, ['♥ 48.2K', '♥ 112K', '♥ 9,904', '♥ 1.1M'][i % 4], w / 2, h * 0.91, FONT.sans(h * 0.07, 700), '#ff6a8a', 'center', w - 16);
  };
}

function rack(k: CityKit, x: number, z: number, rot: number, plates = true) {
  const m = mtx(x, CURB_H, z, rot);
  const met = k.b.metal;
  for (const [px, pz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) met.box(px, 1.2, pz, 0.08, 2.4, 0.08, { color: 0x2f2d2b, matrix: m });
  met.box(0, 2.38, -0.6, 1.3, 0.08, 0.08, { color: 0x2f2d2b, matrix: m });
  met.box(0, 2.38, 0.6, 1.3, 0.08, 0.08, { color: 0x2f2d2b, matrix: m });
  k.b.wood.box(0, CURB_H + 0.02, 0, 2.4, 0.06, 2.4, { color: 0x8a6440, uvScale: M.wood, matrix: mtx(x, 0, z, rot) });
  // the bar across the hooks, with plates
  met.geometry(CYL, sub(m, mtx(0, 1.4, 0, 0, 0.025, 2.2, 0.025, 0, Math.PI / 2)), 0xb8b4ac);
  if (plates) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.b.paint.geometry(CYL, sub(m, mtx(s * (0.78 + i * 0.07), 1.4, 0, 0, 0.45 - i * 0.08, 0.05, 0.45 - i * 0.08, 0, Math.PI / 2)), [0xc8423a, 0x2f5d8a, 0xe0a92e][i]);
  k.rects.push(rectOf(m, 1.4, 1.4));
}

export function buildKroc(k: CityKit, plan: CityPlan): KrocGym {
  const g = plan.kroc;
  const x0 = g.x - g.w / 2;
  const x1 = g.x + g.w / 2;
  const z0 = g.z - g.d / 2;
  const z1 = g.z + g.d / 2;
  const t = 0.5;
  const lowH = 3.4;
  const H = 11;
  const brick = k.b.brick;
  const color = 0x7d7067;
  const frames = k.b.metal;
  const upperRoof = new GeoBuilder();
  const skylights = new GeoBuilder();
  const doorL = g.door.x - g.door.w / 2;
  const doorR = g.door.x + g.door.w / 2;
  const wallRects: Rect[] = [];
  const wall = (ax0: number, az0: number, ax1: number, az1: number) => {
    const cx = (ax0 + ax1) / 2;
    const cz = (az0 + az1) / 2;
    const w = ax1 - ax0;
    const d = az1 - az0;
    brick.box(cx, CURB_H + H / 2, cz, w, H, d, { color, uvScale: M.brick, ao: 6 });
    k.lines.box(cx, CURB_H + lowH / 2, cz, w, lowH, d, undefined, { verticals: true });
    const r = { x0: ax0, x1: ax1, z0: az0, z1: az1, h: H };
    k.rects.push(r);
    wallRects.push(r);
  };
  wall(x0, z0, x1, z0 + t); // north
  wall(x0, z0, x0 + t, z1); // west
  wall(x1 - t, z0, x1, z1); // east
  wall(x0, z1 - t, doorL, z1); // south, left of the door
  wall(doorR, z1 - t, x1, z1); // south, right of the door
  // the lintel over the loading door (upper only)
  brick.box(g.door.x, CURB_H + lowH + (H - lowH) / 2, z1 - t / 2, g.door.w, H - lowH, t, { color, uvScale: M.brick });
  // big steel-framed windows on the street front (upper), and at eye level beside the door
  for (const [a, b] of [[x0 + 1.5, doorL - 1.2], [doorR + 1.2, x1 - 1.5]]) {
    const n = Math.max(1, Math.round((b - a) / 3));
    for (let i = 0; i < n; i++) {
      const wx = a + ((b - a) * (i + 0.5)) / n;
      // lit from inside, with the racks in silhouette
      k.b.glow.box(wx, CURB_H + 7.2, z1 + 0.02, (b - a) / n - 0.5, 4.2, 0.04, { color: i % 2 ? 0x6a4a28 : 0x7d5a30 });
      for (let q = 0; q < 3; q++) frames.box(wx - 0.9 + q * 0.9, CURB_H + 5.9, z1 + 0.05, 0.1, 1.5, 0.02, { color: 0x17130f });
      frames.box(wx, CURB_H + 6.3, z1 + 0.05, (b - a) / n - 0.9, 0.08, 0.02, { color: 0x17130f });
      k.b.glass.box(wx, CURB_H + 7.2, z1 + 0.05, (b - a) / n - 0.5, 0.5, 0.02, { color: 0x9fb8c2 });
      for (let j = 1; j < 4; j++) frames.box(wx - ((b - a) / n - 0.5) / 2 + (j * ((b - a) / n - 0.5)) / 4, CURB_H + 7.2, z1 + 0.06, 0.08, 4.2, 0.08, { color: 0x2a2826 });
      frames.box(wx, CURB_H + 7.2, z1 + 0.06, (b - a) / n - 0.5, 0.08, 0.08, { color: 0x2a2826 });
      k.b.glow.box(wx, CURB_H + 1.9, z1 + 0.02, (b - a) / n - 0.6, 2.2, 0.04, { color: 0x8a6436 });
      k.b.paint.geometry(CYL, mtx(wx - 0.5, CURB_H + 1.4, z1 + 0.06, 0, 0.5, 0.02, 0.5, Math.PI / 2), 0x1c1814);
      k.b.paint.geometry(CYL, mtx(wx + 0.6, CURB_H + 1.2, z1 + 0.06, 0, 0.34, 0.02, 0.34, Math.PI / 2), 0x1c1814);
      k.b.metal.box(wx, CURB_H + 1.9, z1 + 0.05, 0.08, 2.2, 0.06, { color: 0x2a2826 });
    }
  }
  // the roll-up door, raised; a loading-dock edge; the painted sign
  k.b.shutter.box(g.door.x, CURB_H + lowH + 0.35, z1 + 0.1, g.door.w, 0.7, 0.4, { color: 0xc9cfd2, uvScale: M.shutter });
  k.b.metal.box(g.door.x, CURB_H + 0.08, z1 + 0.1, g.door.w, 0.16, 0.3, { color: 0xc8a12e });
  const sign = painted(k, 'kroc-sign', 768, 160, (c, w, h) => {
    paper(c, w, h, '#2a2622', 0.04, 89);
    text(c, 'KROC GYM', w / 2, h * 0.44, FONT.display(h * 0.62), '#e0a92e');
    text(c, 'BOXING · MMA · IRON', w / 2, h * 0.84, FONT.display(h * 0.18), '#f6f0e2');
  }, 'mural');
  atlasQuad(k.b.mural, mtx(g.door.x, CURB_H + 9.4, z1 + 0.04), 12, 2.5, sign);
  // sawtooth roof over the hall (hidden while you are inside)
  const n = 6;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * (g.d / n);
    const len = g.d / n / Math.cos(0.5);
    upperRoof.box(0, 0, 0, g.w, 0.14, len, { color: 0x8f8880, uvScale: M.roof, matrix: mtx(g.x, CURB_H + H + Math.sin(0.5) * len * 0.5, z, 0, 1, 1, 1, -0.5) });
    skylights.box(g.x, CURB_H + H + 0.95, z + g.d / n / 2 - 0.05, g.w - 0.5, 1.9, 0.04, { color: 0x7f9aa6 });
  }
  upperRoof.box(g.x, CURB_H + H + 0.05, g.z, g.w + 0.3, 0.1, g.d + 0.3, { color: 0x6b6560 });
  // steel trusses and graffiti above the lifting floor
  for (let i = 0; i < 5; i++) {
    const z = z0 + 3 + i * 4.5;
    upperRoof.box(g.x, CURB_H + 9.6, z, g.w - 1, 0.22, 0.22, { color: 0x1c1b1a });
    upperRoof.box(g.x, CURB_H + 8.6, z, g.w - 1, 0.16, 0.16, { color: 0x1c1b1a });
    for (let j = 0; j < 14; j++) upperRoof.box(0, 0, 0, 0.08, 1.5, 0.08, { color: 0x1c1b1a, matrix: mtx(x0 + 1.6 + j * 2.25, CURB_H + 9.1, z, 0, 1, 1, 1, 0, j % 2 ? 0.75 : -0.75) });
  }
  const strips = new GeoBuilder();
  // bright strips over the platforms, so the hall reads as lit
  for (let i = 0; i < 6; i++) strips.box(x0 + 4 + i * 4.8, CURB_H + 8.2, g.z - 2, 0.16, 0.08, 16, { color: 0xbfc8cc });
  const upper = new THREE.Group();
  const std = k.quality !== 'low';
  const shadows = std;
  for (const [gb, mat] of [
    [upperRoof, k.mats.roof],
    [skylights, k.mats.glass],
    [strips, k.mats.glow],
  ] as const) {
    const mesh = new THREE.Mesh(gb.build(), mat);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    upper.add(mesh);
  }

  // a pale lining inside, so the painted walls and the people read
  for (const [cx, cz, w, d] of [[g.x, z0 + t + 0.01, g.w - 2 * t, 0.02], [x0 + t + 0.01, g.z, 0.02, g.d - 2 * t], [x1 - t - 0.01, g.z, 0.02, g.d - 2 * t], [(x0 + doorL) / 2, z1 - t - 0.01, doorL - x0 - t, 0.02], [(x1 + doorR) / 2, z1 - t - 0.01, x1 - doorR - t, 0.02]] as const)
    k.b.stucco.box(cx, CURB_H + 1.75, cz, w, 3.5, d, { color: 0xe9e2d6, uvScale: M.stucco });
  // warm wash from the pendant lamps on the brick above
  for (let i = 0; i < 7; i++) k.b.glow.box(x0 + 3 + i * 4.3, CURB_H + 3.62, z0 + t + 0.06, 3.2, 0.06, 0.06, { color: 0xffd9a0 });
  /* ---- the interior: a floor of rubber, racks in the middle, mirrors on one wall ---- */
  k.b.rubber.ground(x0 + t, z0 + t, x1 - t, z1 - t, CURB_H + 0.02, 0x6c7074, 2);
  for (let i = 1; i < 6; i++) k.b.paint.ground(x0 + t, z0 + (g.d * i) / 6 - 0.03, x1 - t, z0 + (g.d * i) / 6 + 0.03, CURB_H + 0.025, 0x45484c);
  // free weights along the mirror wall; the centre of the hall belongs to the octagon (ufc.ts)
  for (const dz of [-4.2, 0.4]) rack(k, x0 + 3.6, g.z + dz, Math.PI / 2);
  // dumbbell rack
  const dm = mtx(g.x, CURB_H, z0 + 3.4, 0);
  k.b.metal.box(0, 0.5, 0, 7, 0.08, 0.8, { color: 0x2f2d2b, matrix: dm });
  k.b.metal.box(0, 0.9, -0.2, 7, 0.08, 0.6, { color: 0x2f2d2b, matrix: dm });
  for (let i = 0; i < 14; i++) for (const yy of [0.62, 1.02]) k.b.paint.box(-3.2 + i * 0.5, yy, yy > 0.8 ? -0.2 : 0, 0.18, 0.18, 0.5, { color: 0x24221f, matrix: dm });
  k.rects.push(rectOf(dm, 7.2, 1));
  // the mirror wall (west): real reflections of whoever is in the room
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(g.d - 4, 2.6),
    k.quality === 'low' ? new THREE.MeshLambertMaterial({ color: 0xbfcfd6 }) : new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 0.03, metalness: 1, envMapIntensity: 1.4 }),
  );
  mirror.position.set(x0 + t + 0.08, CURB_H + 1.9, g.z);
  mirror.rotation.y = Math.PI / 2;
  k.extra.push(mirror);
  k.b.metal.box(x0 + t + 0.04, CURB_H + 0.55, g.z, 0.06, 0.06, g.d - 4, { color: 0x8a8680 });
  // machines along the south wall, a cable station, benches, bumper plates, chalk
  for (let i = 0; i < 4; i++) {
    const m = mtx(g.x - 13 + i * 2.3, CURB_H, z1 - 2.6, Math.PI);
    k.b.metal.box(0, 1.2, -0.6, 0.14, 2.4, 0.14, { color: 0x1c1b1a, matrix: m });
    k.b.metal.box(0, 2.35, 0, 1.2, 0.1, 1.3, { color: 0x1c1b1a, matrix: m });
    k.b.paint.box(0, 0.55, 0, 0.6, 0.14, 1.0, { color: 0x8a1f1c, matrix: m });
    k.b.paint.box(0, 1.05, -0.42, 0.6, 0.9, 0.14, { color: 0x8a1f1c, matrix: m });
    k.b.metal.box(0, 0.75, -0.85, 0.5, 1.3, 0.3, { color: 0x3a3836, matrix: m });
    for (let j = 0; j < 8; j++) k.b.paint.box(0, 0.25 + j * 0.15, -0.68, 0.46, 0.1, 0.04, { color: j < 3 ? 0xe0a92e : 0x55524e, matrix: m });
  }
  k.rects.push({ x0: g.x - 14.2, x1: g.x - 5, z0: z1 - 3.6, z1: z1 - 1.4, h: 2 });
  for (const [dx, dz] of [[-10.4, 6.0]] as const) {
    k.b.metal.box(g.x + dx, CURB_H + 0.22, g.z + dz, 0.4, 0.44, 1.5, { color: 0x1c1b1a });
    k.b.paint.box(g.x + dx, CURB_H + 0.5, g.z + dz, 0.5, 0.14, 1.8, { color: 0x8a1f1c });
  }
  for (let i = 0; i < 10; i++) k.b.paint.geometry(CYL, mtx(g.x - 2 + (i % 5) * 0.5, CURB_H + 0.48, g.z + 7.6 + Math.floor(i / 5) * 0.3, 0, 0.46, 0.1, 0.46, Math.PI / 2), [0xc8342f, 0x2f5d8a, 0xe0a92e, 0x1f8a83, 0x1c1b1a][i % 5]);
  // the floor: a turf lane, a logo, plate trees, boxes, heavy bags, dumbbell islands
  k.b.grass.ground(g.x + 4.6, z1 - 7.2, x1 - 1.4, z1 - 4.4, CURB_H + 0.035, 0x6fae4a, 3);
  for (let i = 0; i < 6; i++) k.b.paint.ground(g.x + 5 + i * 1.8, z1 - 7.1, g.x + 5.1 + i * 1.8, z1 - 4.5, CURB_H + 0.045, 0xf5f2ea);
  k.b.metal.box(g.x + 12.4, CURB_H + 0.4, z1 - 5.8, 1.3, 0.2, 0.9, { color: 0xc8342f });
  for (const s of [-0.4, 0.4]) k.b.metal.box(g.x + 12.0, CURB_H + 0.9, z1 - 5.8 + s, 0.1, 1.1, 0.1, { color: 0x1c1b1a });
  for (const [dx, dz] of [[-9.6, -7.6], [-9.6, -3.4], [8.2, -2.2], [3.4, 8.2]] as const) {
    k.b.metal.geometry(CYL6, mtx(g.x + dx, CURB_H + 0.7, g.z + dz, 0, 0.08, 1.4, 0.08), 0x1c1b1a);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.b.paint.geometry(CYL, mtx(g.x + dx + s * 0.22, CURB_H + 0.32 + i * 0.28, g.z + dz, 0, 0.3 - (i % 2) * 0.08, 0.12, 0.3 - (i % 2) * 0.08, 0, Math.PI / 2), [0xc8342f, 0x2f5d8a, 0xe0a92e, 0x1f8a83][(i + (s > 0 ? 1 : 0)) % 4]);
  }
  for (let i = 0; i < 3; i++) k.b.wood.box(g.x - 12.4 + i * 1.3, CURB_H + 0.3 + i * 0.12, g.z + 2.6, 1.0, 0.6 + i * 0.24, 0.8, { color: 0xb98a52, uvScale: 2 });
  for (const [dx, dz] of [[-6.2, -8.6], [4.2, -9.1]] as const) for (let i = 0; i < 6; i++) k.b.paint.box(g.x + dx + i * 0.42, CURB_H + 0.2, g.z + dz, 0.3, 0.4, 0.5, { color: [0xc8342f, 0xe0a92e, 0x2f5d8a][i % 3] });
  // the kit rail: what athletes are made to wear, and not wear
  const kr = mtx(g.x + 5, CURB_H, z0 + 1.4);
  k.b.metal.box(0, 1.9, 0, 3.6, 0.05, 0.05, { color: 0xb8b4ac, matrix: kr });
  for (const x of [-1.8, 1.8]) k.b.metal.box(x, 0.95, 0, 0.05, 1.9, 0.05, { color: 0xb8b4ac, matrix: kr });
  [0x2f5d8a, 0xc8423a, 0x2a2622, 0xe0a92e, 0x6a3d7a, 0x2f6d4a, 0xe9e1d0].forEach((col, i) => k.b.paint.box(-1.5 + i * 0.5, 1.4, 0, 0.42, [0.9, 0.5, 1.0, 0.35, 0.8, 0.6, 1.0][i], 0.08, { color: col, matrix: kr }));
  // a strongman yard on the pavement: tyres, stones, a rack, a sled, under a steel canopy
  for (let i = 0; i < 4; i++) k.b.paint.geometry(new THREE.TorusGeometry(0.62, 0.24, 10, 22), mtx(g.x + 10.4 + (i % 2) * 0.3, CURB_H + 0.26 + i * 0.46, z1 + 2.3, 0, 1, 1, 1, Math.PI / 2), 0x1c1b1a);
  for (let i = 0; i < 4; i++) k.b.stone.geometry(SPHERE, mtx(g.x + 12.2 + i * 0.75, CURB_H + 0.24 + i * 0.05, z1 + 2.2, 0, 0.24 + i * 0.05, 0.24 + i * 0.05, 0.24 + i * 0.05), 0x9a9186);
  rack(k, g.x - 8.4, z1 + 2.6, 0);
  for (const dx of [-5.6, 5.6]) k.b.metal.box(g.door.x + dx, CURB_H + 4.2, z1 + 1.1, 0.12, 0.12, 2.2, { color: 0x1c1b1a });
  k.b.metal.box(g.door.x, CURB_H + 4.3, z1 + 1.2, 11.6, 0.14, 2.4, { color: 0x1c1b1a });
  k.b.glow.box(g.door.x, CURB_H + 4.2, z1 + 2.38, 11.4, 0.08, 0.06, { color: 0xffb03a });
  k.b.glow.box(g.door.x, CURB_H + 3.3, z1 + 0.02, g.door.w - 0.4, 0.08, 0.05, { color: 0xff3d4a });
  // pendant lamps
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const lx = x0 + 4 + i * 8;
      const lz = z0 + 4 + j * 8;
      k.b.metal.geometry(CONE, mtx(lx, CURB_H + 7.6, lz, 0, 0.42, 0.36, 0.42), 0x24221f);
      k.b.glow.geometry(SPHERE, mtx(lx, CURB_H + 7.4, lz, 0, 0.18, 0.1, 0.18), 0xfff2d4);
    }
  // outside: posters and the question on the street
  const pq = mtx(x1 - 0.02, CURB_H, g.z + 4, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const uv = k.posterAtlas.add(`kroc-tf-${i}`, 200, 280, paintTransform(i));
    atlasQuad(k.b.poster, sub(pq, mtx(-2 + i * 1.2, 1.9, 0.03)), 0.95, 1.42, uv);
  }
  return { upper, interior: { x0: x0 + t, x1: x1 - t, z0: z0 + t, z1: z1 }, wallRects };
}

/* ------------------------------------------------------------------------------------------ */
/*                                    the Palace cinema                                        */
/* ------------------------------------------------------------------------------------------ */

export function buildCinema(k: CityKit, plan: CityPlan) {
  const src = plan.buildings.find((b) => b.landmark === 'cinema')!;
  const bld: Building = { ...src, landmark: undefined, shop: undefined, rooftop: 'none' };
  addBuilding(k, bld);
  const base = mtx(bld.x, CURB_H, bld.z, ROT[bld.facing]);
  const W = bld.w;
  const front = bld.d / 2;
  // ticket booth and doors
  k.b.glass.box(0, 1.6, front - 0.4, W - 4, 2.6, 0.04, { color: 0x6b5a48, matrix: base });
  k.b.paint.box(0, 1.6, front - 0.3, W - 3.6, 3.2, 0.1, { color: 0x7a3b33, matrix: base, skip: { pz: true } });
  k.b.stone.box(0, 1.2, front + 0.6, 1.8, 2.4, 1.2, { color: 0xd8cfbf, uvScale: M.stone, matrix: base });
  k.b.glass.box(0, 1.6, front + 1.22, 1.4, 1.0, 0.02, { color: 0xe4c48a, matrix: base });
  // the marquee: a deep canopy edged in bulbs, with the course films on its letter boards
  const mq = painted(k, 'marquee', 1024, 192, (c, w, h) => {
    paper(c, w, h, '#f6f0e2', 0.03, 97);
    text(c, 'I HATE CHRISTIAN LAETTNER · 38 AT THE GARDEN · BLACK ICE', w / 2, h * 0.3, FONT.display(h * 0.25), '#2a2622', 'center', w - 30);
    text(c, 'THE WEIGHT OF GOLD · TRANSFORMER · CHANGING THE GAME', w / 2, h * 0.7, FONT.display(h * 0.25), '#c8423a', 'center', w - 30);
  }, 'mural');
  const cm = sub(base, mtx(0, GROUND_H + 0.2, front + 1.6));
  k.b.paint.box(0, 0, 0, W - 1, 1.6, 3.2, { color: 0x7a3b33, matrix: cm });
  for (const s of [1, -1]) atlasQuad(k.b.mural, sub(cm, mtx(0, 0, s * 1.62, s > 0 ? 0 : Math.PI)), W - 1.4, 1.4, mq);
  const sideUV = painted(k, 'marquee-side', 384, 192, paintNeon('NOW SHOWING', '#ffd060'));
  for (const s of [1, -1]) atlasQuad(k.b.display, sub(cm, mtx(s * (W / 2 - 0.48), 0, 0, (s * Math.PI) / 2)), 3.0, 1.4, sideUV);
  for (let i = 0; i < 26; i++) {
    const u = i / 25;
    k.b.glow.box(-(W - 1) / 2 + u * (W - 1), 0.86, 1.62, 0.12, 0.12, 0.12, { color: 0xffe7b0, matrix: cm });
    k.b.glow.box(-(W - 1) / 2 + u * (W - 1), -0.86, 1.62, 0.12, 0.12, 0.12, { color: 0xffe7b0, matrix: cm });
  }
  k.b.glow.box(0, -0.82, 0, W - 1.2, 0.02, 3.0, { color: 0xfff1d0, matrix: cm });
  // a tall neon blade: PALACE
  const blade = painted(k, 'palace-blade', 96, 480, (c, w, h) => {
    c.fillStyle = '#1a1614';
    c.fillRect(0, 0, w, h);
    c.shadowColor = '#ffd060';
    c.shadowBlur = 16;
    'PALACE'.split('').forEach((l, i) => text(c, l, w / 2, 44 + i * 76, FONT.display(70), '#ffd060'));
    c.shadowBlur = 0;
    'PALACE'.split('').forEach((l, i) => text(c, l, w / 2, 44 + i * 76, FONT.display(70), '#fff6e0'));
  });
  const bm = sub(base, mtx(0, GROUND_H + 5.6, front + 1.1));
  k.b.paint.box(0, 0, 0, 0.26, 7.6, 1.6, { color: 0x1a1614, matrix: bm });
  for (const s of [-1, 1]) atlasQuad(k.b.display, sub(bm, mtx(s * 0.135, 0, 0, (s * Math.PI) / 2)), 1.4, 7.2, blade);
  // poster cases either side of the doors
  ['celebrity-0', 'garden-38', 'celebrity-2', 'celebrity-1'].forEach((key, i) => {
    const uv = k.posterAtlas.add(`poster-${key}`, 160, 240, paintPoster(key));
    const x = (i < 2 ? -1 : 1) * (W / 2 - 1.2 - (i % 2) * 1.3);
    k.b.metal.box(x, 1.8, front + 0.06, 1.15, 1.65, 0.1, { color: 0xc8a24a, matrix: base });
    atlasQuad(k.b.poster, sub(base, mtx(x, 1.8, front + 0.12)), 0.95, 1.42, uv);
  });
}

/* ------------------------------------------------------------------------------------------ */
/*                                the elevated line, Record St                                 */
/* ------------------------------------------------------------------------------------------ */

export interface ElLine {
  deck: THREE.Mesh;
  train: THREE.Group;
  update(time: number, carX: number, carZ: number): void;
}

export function buildEl(k: CityKit, plan: CityPlan): ElLine {
  const gb = new GeoBuilder();
  const green = 0x3d5a4a;
  const x = EL_X;
  const Z0 = -230;
  const Z1 = 230;
  const half = 3.6;
  // columns (in the kerb lanes, clear of the cross streets)
  for (let z = Z0; z <= Z1; z += 13) {
    if (STREET_Z.some((s) => Math.abs(s - z) < ROAD_HALF + SIDEWALK + 1)) continue;
    for (const s of [-1, 1]) {
      const cx = x + s * half;
      k.b.metal.box(cx, EL_DECK / 2, z, 0.5, EL_DECK, 0.5, { color: green });
      k.b.metal.box(cx, 0.4, z, 0.9, 0.8, 0.9, { color: 0x4a4642 });
      k.b.metal.box(cx - s * 0.8, EL_DECK - 0.9, z, 1.6, 0.3, 0.3, { color: green, matrix: mtx(0, 0, 0) });
      if (Math.abs(z) < 110) k.circles.push({ x: cx, z, r: 0.45 });
    }
  }
  // deck: girders, cross beams, ties and rails
  for (const s of [-1, 1]) {
    gb.box(x + s * half, EL_DECK + 0.6, 0, 0.6, 1.4, Z1 - Z0, { color: green, uvScale: 0 });
    for (let z = Z0; z < Z1; z += 2.2) gb.box(x + s * half, EL_DECK + 0.6, z, 0.64, 1.2, 0.08, { color: shade(green, 0.85), uvScale: 0 });
  }
  for (let z = Z0; z < Z1; z += 3) gb.box(x, EL_DECK + 1.3, z, half * 2 + 0.6, 0.18, 0.3, { color: 0x5a4a3c, uvScale: 0 });
  for (const tx of [x - 1.6, x + 1.6]) for (const o of [-0.72, 0.72]) gb.box(tx + o, EL_DECK + 1.46, 0, 0.1, 0.14, Z1 - Z0, { color: 0x9a948c, uvScale: 0 });
  // the station: platforms, canopy, stairs down to both sidewalks
  const st = plan.stations.find((s) => s.id === 'el-record')!;
  const pl = 34;
  for (const s of [-1, 1]) {
    gb.box(x + s * (half + 1.6), EL_DECK + 1.25, st.z, 3.0, 0.3, pl, { color: 0xbab4aa, uvScale: 0 });
    gb.box(x + s * (half + 0.2), EL_DECK + 1.43, st.z, 0.3, 0.06, pl, { color: 0xe0b33a, uvScale: 0 });
    for (let i = 0; i <= 6; i++) gb.box(x + s * (half + 2.8), EL_DECK + 2.8, st.z - pl / 2 + (i * pl) / 6, 0.14, 3.0, 0.14, { color: green, uvScale: 0 });
    gb.box(x + s * (half + 1.8), EL_DECK + 4.4, st.z, 3.6, 0.16, pl, { color: green, uvScale: 0 });
    gb.box(x + s * (half + 3.0), EL_DECK + 2.0, st.z, 0.06, 1.2, pl, { color: green, uvScale: 0 });
    // stairs along the sidewalk
    const sx = x + s * (ROAD_HALF + SIDEWALK - 1.1);
    const sz = st.z + s * 10;
    const steps = 22;
    for (let i = 0; i < steps; i++) {
      const y = ((i + 1) * (EL_DECK + 1.3)) / steps;
      gb.box(sx, y - 0.1, sz - 6 + (i * 12) / steps, 1.6, 0.2, 12 / steps + 0.05, { color: 0x6e6a64, uvScale: 0 });
    }
    gb.box(sx - s * 0.85, (EL_DECK + 1.3) / 2 + 0.5, sz, 0.06, 1.0, 12, { color: green, uvScale: 0, matrix: mtx(0, 0, 0) });
    k.rects.push({ x0: sx - 0.9, x1: sx + 0.9, z0: sz - 6, z1: sz - 3, h: 3 });
  }
  const sign = k.signAtlas.add('el-station', 384, 96, (c, w, h) => {
    c.fillStyle = '#1b1b1b';
    c.fillRect(0, 0, w, h);
    text(c, 'RECORD ST', 16, h / 2 + 4, FONT.sans(34, 700), '#f2f0ea', 'left');
    for (const [i, col, l] of [[0, '#2f6d4a', 'L'], [1, '#2f5d8a', 'P']] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(w - 26 - i * 40, h / 2 + 2, 16, 0, Math.PI * 2);
      c.fill();
      text(c, l, w - 26 - i * 40, h / 2 + 3, FONT.sans(20, 800), '#fff');
    }
  });
  for (const s of [-1, 1]) atlasQuad(k.b.sign, mtx(x + s * (half + 3.04), EL_DECK + 3.8, st.z, (s * Math.PI) / 2), 3.2, 0.8, sign);
  const deckMat = k.quality === 'low' ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 1 }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4, transparent: true, opacity: 1, envMapIntensity: 0.6 });
  const deck = new THREE.Mesh(gb.build(), deckMat);
  deck.castShadow = k.quality !== 'low';
  deck.receiveShadow = k.quality !== 'low';

  // the train: four silver cars with a coloured stripe and lit windows
  const train = new THREE.Group();
  const carG = new GeoBuilder();
  for (let c = 0; c < 4; c++) {
    const z = c * 15.4;
    carG.box(0, 1.85, z, 2.9, 3.1, 15, { color: 0xc9ccc8, uvScale: 0 });
    carG.box(0, 3.45, z, 2.7, 0.2, 14.6, { color: 0x9a9c98, uvScale: 0 });
    for (const s of [-1, 1]) {
      carG.box(s * 1.46, 1.05, z, 0.02, 0.32, 15, { color: 0x2f6d4a, uvScale: 0 });
      for (let i = 0; i < 6; i++) carG.box(s * 1.46, 2.25, z - 6 + i * 2.4, 0.02, 0.9, 1.6, { color: 0xffe2a8, uvScale: 0 });
      for (const dz of [-4.6, 0, 4.6]) carG.box(s * 1.465, 1.7, z + dz, 0.02, 2.2, 1.1, { color: 0x8a8c88, uvScale: 0 });
    }
  }
  carG.box(0, 2.2, -7.6, 2.4, 1.2, 0.04, { color: 0xffe2a8, uvScale: 0 });
  const trainMesh = new THREE.Mesh(carG.build(), k.quality === 'low' ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7, envMapIntensity: 1 }));
  trainMesh.castShadow = k.quality !== 'low';
  train.add(trainMesh);
  train.position.set(x - 1.6, EL_DECK + 1.5, 0);
  // the train runs north (towards -z), front first, and stops at the station for a few seconds
  const speed = 13;
  const dwell = 8;
  const stopFront = st.z - 23;
  const tStop = (Z1 - stopFront) / speed;
  const tEnd = (Z1 - Z0) / speed + dwell;
  const cycle = tEnd + 6;
  return {
    deck,
    train,
    update(time, carX, carZ) {
      const t = time % cycle;
      let front: number;
      if (t < tStop) front = Z1 - t * speed;
      else if (t < tStop + dwell) front = stopFront;
      else front = stopFront - (t - tStop - dwell) * speed;
      train.position.z = front + 7.6;
      train.visible = t < tEnd;
      // fade the deck when the car drives underneath so the camera can still see it
      const under = Math.abs(carX - x) < 9 && Math.abs(carZ) < 240;
      const target = under ? 0.28 : 1;
      deckMat.opacity += (target - deckMat.opacity) * 0.12;
      deckMat.depthWrite = deckMat.opacity > 0.95;
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/*                              sculptures and installations                                   */
/* ------------------------------------------------------------------------------------------ */

function paintPylon(label: string, value: string, unit: string, col: string) {
  return (c: C, w: number, h: number) => {
    c.fillStyle = '#14161c';
    c.fillRect(0, 0, w, h);
    text(c, label, w / 2, 26, FONT.mono(18), '#9fb2c8');
    text(c, value, w / 2, h / 2 + 6, FONT.display(64), col);
    text(c, unit, w / 2, h - 30, FONT.mono(16), '#9fb2c8');
  };
}

export function buildSpots(k: CityKit, plan: CityPlan) {
  const r = rng(2024);
  for (const s of plan.spots) {
    const m = mtx(s.x, CURB_H, s.z, s.rot);
    switch (s.model) {
      case 'plaque':
        plaqueStand(k, s.x, s.z, s.rot, s.spot);
        break;
      case 'runner': {
        // data pylons along the running lane: each adds a layer to the same runner
        const data: [string, string, string, string][] = [
          ['PACE', '5:12', 'min / km', '#f6f0e2'],
          ['HEART', '168', 'bpm', '#ff6a4a'],
          ['STEPS', '9 204', 'today', '#e0a92e'],
          ['RECOVERY', '41%', 'score', '#5fe08a'],
        ];
        data.forEach(([a, b, c2, col], i) => {
          const pm = mtx(13.6, CURB_H, -55 + i * 3.6, Math.PI / 2);
          k.b.metal.box(0, 1.4, 0, 0.2, 2.8, 0.2, { color: 0x2f2d2b, matrix: pm });
          k.b.paint.box(0, 2.3, 0.05, 1.3, 1.0, 0.12, { color: 0x14161c, matrix: pm });
          const uv = k.artAtlas.add(`pylon-${a}`, 192, 148, paintPylon(a, b, c2, col));
          atlasQuad(k.b.display, sub(pm, mtx(0, 2.3, 0.12)), 1.22, 0.94, uv);
          k.circles.push({ x: 13.6, z: -55 + i * 3.6, r: 0.25 });
        });
        // the GPS route painted on the plaza, and a camera watching it
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          k.b.glow.ground(s.x + 2 + Math.cos(a) * 3 - 0.08, s.z + Math.sin(a * 2) * 2.2 - 0.08, s.x + 2 + Math.cos(a) * 3 + 0.08, s.z + Math.sin(a * 2) * 2.2 + 0.08, CURB_H + 0.02, 0xff8a5a);
        }
        plaqueStand(k, 24.2, -44, -Math.PI / 2, 'tracked-runner');
        break;
      }
      case 'athlete-asset': {
        plinth(k, m, 1.8, 0.9, 1.8);
        statue(k.b.metal, sub(m, mtx(0, 1.0, 0)), 2.6, 'run');
        // the price tag that cuts through the figure
        k.b.paint.box(0, 2.4, 0, 2.6, 1.2, 0.08, { color: 0xf1e6cf, matrix: sub(m, mtx(0, 0, 0, 0.5, 1, 1, 1, 0, 0.25)) });
        k.b.paint.geometry(TORUS, sub(m, mtx(-1.1, 2.75, 0, 0.5, 0.14, 0.14, 0.14)), 0x2a2622);
        const uv = k.signAtlas.add('asset-tag', 256, 112, (c, w, h) => {
          paper(c, w, h, '#f1e6cf', 0.03, 7);
          text(c, '$', 30, h / 2, FONT.display(64), '#c8423a');
          text(c, 'ASSET', w / 2 + 20, h / 2, FONT.display(56), '#2a2622');
        });
        atlasQuad(k.b.sign, sub(m, mtx(0, 0, 0, 0.5, 1, 1, 1, 0, 0.25)).multiply(mtx(0, 2.4, 0.05)), 2.4, 1.05, uv);
        break;
      }
      case 'podium': {
        // three empty podium steps, each holding an object instead of an athlete
        for (const [x, h, n] of [[-2.0, 0.8, '2'], [0, 1.25, '1'], [2.0, 0.55, '3']] as const) {
          k.b.stone.box(x, h / 2, 0, 1.9, h, 1.6, { color: 0xe6ddcc, uvScale: M.stone, matrix: m });
          const uv = k.signAtlas.add(`podium-${n}`, 96, 96, (c, w, hh) => {
            paper(c, w, hh, '#e6ddcc', 0.02, 3);
            text(c, n, w / 2, hh / 2, FONT.display(70), '#2a2622');
          });
          atlasQuad(k.b.sign, sub(m, mtx(x, h / 2, 0.81)), 0.6, 0.6, uv);
        }
        k.lines.box(0, 0.62, 0, 5.9, 1.25, 1.6, m, { verticals: true });
        // microphone (2), raised fist (1), newspaper (3)
        k.b.metal.geometry(CYL6, sub(m, mtx(-2.0, 1.3, 0, 0, 0.03, 1.0, 0.03)), 0x2a2622);
        k.b.metal.geometry(SPHERE, sub(m, mtx(-2.0, 1.85, 0, 0, 0.12, 0.16, 0.12)), 0x5a5652);
        k.b.metal.box(0, 1.75, 0, 0.22, 1.0, 0.22, { color: BRONZE, matrix: m });
        k.b.metal.geometry(SPHERE, sub(m, mtx(0, 2.35, 0, 0, 0.2, 0.24, 0.18)), BRONZE);
        k.b.paint.box(2.0, 0.6, 0, 0.9, 0.06, 0.6, { color: 0xefe8da, matrix: sub(m, mtx(0, 0, 0, 0.3)) });
        k.rects.push(rectOf(m, 6, 1.8));
        plaqueStand(k, s.x, s.z + 2.2, 0, s.spot);
        break;
      }
      case 'activist': {
        plinth(k, m, 2.4, 1.6, 2.4);
        statue(k.b.metal, sub(m, mtx(0, 1.72, 0)), 2.8, 'fist');
        const uv = k.signAtlas.add('athlete-activist', 384, 96, (c, w, h) => {
          paper(c, w, h, '#d8cfbf', 0.03, 9);
          text(c, 'ATHLETE  ACTIVIST', w / 2, h / 2 + 4, FONT.display(58), '#2a2622');
        });
        atlasQuad(k.b.sign, sub(m, mtx(0, 0.8, 1.21)), 2.2, 0.55, uv);
        break;
      }
      case 'stopwatch': {
        // THE RECORD: a giant stopwatch whose numbers break away
        plinth(k, m, 1.6, 0.8, 1.0);
        k.b.metal.geometry(CYL, sub(m, mtx(0, 2.1, 0, 0, 1.0, 0.3, 1.0, Math.PI / 2)), 0xc9ccc8);
        k.b.paint.geometry(CYL, sub(m, mtx(0, 2.1, 0.16, 0, 0.86, 0.02, 0.86, Math.PI / 2)), 0xf6f0e2);
        k.b.metal.box(0, 3.2, 0, 0.3, 0.3, 0.3, { color: 0xc9ccc8, matrix: m });
        k.b.paint.box(0.2, 2.25, 0.2, 0.06, 0.7, 0.02, { color: 0x2a2622, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, 0, -0.6)) });
        const uv = k.signAtlas.add('record-digits', 256, 64, (c, w, h) => {
          c.clearRect(0, 0, w, h);
          paper(c, w, h, '#f6f0e2', 0.02, 4);
          text(c, '9.58', w / 2, h / 2, FONT.display(54), '#c8423a');
        });
        atlasQuad(k.b.sign, sub(m, mtx(0, 1.7, 0.18)), 0.9, 0.24, uv);
        for (let i = 0; i < 5; i++) k.b.paint.box(1.1 + i * 0.35, 1.3 + i * 0.45, 0.2, 0.2, 0.28, 0.06, { color: 0xc8423a, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, 0, i * 0.4)) });
        plaqueStand(k, s.x, s.z + 1.8, s.rot, s.spot, 0.8);
        break;
      }
      case 'crowd': {
        // THE CROWD: hundreds of small figures becoming one shape
        plinth(k, m, 3.4, 0.6, 2.4);
        for (let i = 0; i < 160; i++) {
          const a = r.range(-1.5, 1.5);
          const b = r.range(-1.0, 1.0);
          if ((a * a) / 2.25 + (b * b) / 1.0 > 1) continue;
          const h = 0.35 + (1 - Math.hypot(a / 1.5, b)) * 0.9;
          k.b.metal.geometry(CYL6, sub(m, mtx(a, 0.65 + h / 2, b, 0, 0.06, h, 0.06)), r.pick([0xc8423a, 0x2f5d8a, 0xe0a92e, 0xefe8da, 0x2f6d4a]));
          k.b.metal.geometry(SPHERE, sub(m, mtx(a, 0.65 + h + 0.06, b, 0, 0.07, 0.07, 0.07)), 0xd6c4ad);
        }
        plaqueStand(k, s.x - 2.3, s.z - 0.8, s.rot, s.spot, 0.8);
        break;
      }
      case 'gate': {
        // the security gate: scanner frames, a camera, faces outlined on a screen
        for (const dx of [-3, 0, 3]) {
          for (const sx of [-0.7, 0.7]) k.b.metal.box(dx + sx, 1.2, 0, 0.16, 2.4, 0.5, { color: 0xc9ccc8, matrix: m });
          k.b.metal.box(dx, 2.45, 0, 1.56, 0.16, 0.5, { color: 0xc9ccc8, matrix: m });
          k.b.glow.box(dx, 2.3, 0.26, 0.8, 0.06, 0.02, { color: 0x5fe08a, matrix: m });
          for (const sx of [-0.7, 0.7]) {
            const p = new THREE.Vector3(dx + sx, 0, 0).applyMatrix4(m);
            k.circles.push({ x: p.x, z: p.z, r: 0.25 });
          }
        }
        const uv = k.artAtlas.add('gate-screen', 320, 180, (c, w, h) => {
          c.fillStyle = '#14161c';
          c.fillRect(0, 0, w, h);
          for (let i = 0; i < 5; i++) {
            const x = 30 + i * 62;
            c.strokeStyle = '#5fe08a';
            c.lineWidth = 2;
            c.strokeRect(x - 20, 50, 40, 50);
            c.fillStyle = '#3a3e44';
            c.beginPath();
            c.ellipse(x, 75, 12, 16, 0, 0, Math.PI * 2);
            c.fill();
            text(c, `#${1040 + i}`, x, 116, FONT.mono(12), '#5fe08a');
          }
          text(c, 'ZONE B · TRACKING', w / 2, 24, FONT.mono(16), '#9fb2c8');
          c.strokeStyle = '#ff6a4a';
          c.setLineDash([6, 5]);
          c.beginPath();
          c.moveTo(20, h - 20);
          c.bezierCurveTo(100, h - 70, 200, h - 10, w - 20, h - 50);
          c.stroke();
          c.setLineDash([]);
        });
        k.b.metal.box(5.2, 2.0, 0, 0.12, 4.0, 0.12, { color: 0x3a3836, matrix: m });
        k.b.paint.box(5.2, 3.2, 0.1, 2.2, 1.3, 0.1, { color: 0x14161c, matrix: m });
        atlasQuad(k.b.display, sub(m, mtx(5.2, 3.2, 0.16)), 2.0, 1.14, uv);
        const banner = k.posterAtlas.add('poster-slogan-represent', 160, 240, paintPoster('slogan-represent'));
        atlasQuad(k.b.poster, sub(m, mtx(-5.0, 2.2, 0.05)), 1.3, 1.95, banner);
        k.b.metal.box(-5.0, 1.6, -0.05, 1.45, 3.2, 0.08, { color: 0x3a3836, matrix: m });
        for (let i = 0; i < 6; i++) k.b.paint.ground(s.x - 4 + i * 1.6, s.z - 3.6, s.x - 3.3 + i * 1.6, s.z - 0.6, CURB_H + 0.02, 0xe0b33a);
        break;
      }
      case 'betting-kiosk': {
        k.b.paint.box(0, 1.3, 0, 2.4, 2.6, 1.2, { color: 0x1f2a44, matrix: m });
        const uv = k.artAtlas.add('display-odds', 256, 160, (c, w, h) => {
          c.fillStyle = '#14161c';
          c.fillRect(0, 0, w, h);
          text(c, 'BETNOW', w / 2, 34, FONT.display(40), '#ffd060');
          ['NEXT CORNER +120', 'FIRST CARD 7/2', 'SCORER #9 2.40', 'TOTAL > 2.5 -110'].forEach((l, i) => text(c, l, w / 2, 76 + i * 22, FONT.mono(15), i % 2 ? '#5fe08a' : '#f6f0e2'));
        });
        atlasQuad(k.b.display, sub(m, mtx(0, 1.6, 0.61)), 2.0, 1.25, uv);
        k.b.glow.box(0, 2.66, 0.78, 2.4, 0.07, 0.07, { color: 0x8a6a20, matrix: m });
        k.b.paint.box(0, 2.66, 0.2, 2.5, 0.12, 1.3, { color: 0x10182e, matrix: m });
        k.rects.push(rectOf(m, 2.5, 1.3));
        break;
      }
      case 'trophy-tape': {
        plinth(k, m, 1.0, 1.0, 1.0);
        k.b.metal.geometry(CYL, sub(m, mtx(0, 1.3, 0, 0, 0.2, 0.5, 0.2)), 0xc8a24a);
        k.b.metal.geometry(new THREE.CylinderGeometry(0.55, 0.2, 0.9, 16), sub(m, mtx(0, 1.95, 0)), 0xd9b44a);
        for (const s2 of [-1, 1]) k.b.metal.geometry(TORUS, sub(m, mtx(s2 * 0.58, 2.0, 0, 0, 0.22, 0.22, 0.3, 0, Math.PI / 2)), 0xd9b44a);
        for (let i = 0; i < 5; i++) k.b.paint.box(0, 1.6 + i * 0.16, 0, 1.12, 0.08, 1.12, { color: 0xf6f6f2, matrix: sub(m, mtx(0, 0, 0, i * 0.5, 1, 1, 1, 0, 0.3)).multiply(mtx(0, 0, 0)) });
        plaqueStand(k, s.x - 1.4, s.z, s.rot, s.spot, 0.8);
        break;
      }
      case 'barbell-tape': {
        k.b.metal.geometry(CYL, sub(m, mtx(0, 0.5, 0, 0, 0.03, 2.2, 0.03, 0, Math.PI / 2)), 0xb8b4ac);
        for (const s2 of [-1, 1]) k.b.paint.geometry(CYL, sub(m, mtx(s2 * 0.8, 0.5, 0, 0, 0.45, 0.1, 0.45, 0, Math.PI / 2)), 0x2a2622);
        for (let i = 0; i < 4; i++) k.b.paint.box(-0.35 + i * 0.25, 0.5, 0, 0.12, 0.12, 0.14, { color: i % 2 ? 0x2a2622 : 0xe0b33a, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, i * 0.4)) });
        k.b.paint.box(0, 0.5, 0, 1.4, 0.06, 0.12, { color: 0xe0b33a, matrix: sub(m, mtx(0, 0, 0, 0, 1, 1, 1, 0.3)) });
        k.circles.push({ x: s.x, z: s.z, r: 1.1 });
        break;
      }
      case 'poster': {
        k.b.metal.geometry(CYL6, sub(m, mtx(0, 1.2, 0, 0, 0.06, 2.4, 0.06)), 0x3a3836);
        k.b.metal.box(0, 2.0, 0, 1.15, 1.65, 0.1, { color: 0x2f5d3d, matrix: m });
        const uv = k.posterAtlas.add(`poster-${s.spot}`, 160, 240, paintPoster(s.spot));
        atlasQuad(k.b.poster, sub(m, mtx(0, 2.0, 0.06)), 0.95, 1.42, uv);
        atlasQuad(k.b.poster, sub(m, mtx(0, 2.0, -0.06, Math.PI)), 0.95, 1.42, uv);
        k.circles.push({ x: s.x, z: s.z, r: 0.3 });
        break;
      }
      default:
        break;
    }
  }
}

/* ------------------------------------------------------------------------------------------ */
/*                                 street life that moves                                      */
/* ------------------------------------------------------------------------------------------ */

export interface StreetLife {
  group: THREE.Group;
  update(time: number, dt: number, reduce: boolean): void;
}

export function buildStreetLife(k: CityKit): StreetLife {
  const group = new THREE.Group();
  const std = k.quality !== 'low';

  // waving flags: one merged geometry, waved in the vertex shader
  const fp: number[] = [];
  const fc: number[] = [];
  const fu: number[] = [];
  const fi: number[] = [];
  const col = new THREE.Color();
  const SX = 10;
  const SY = 5;
  for (const f of k.anim.flags) {
    const base = fp.length / 3;
    col.setHex(f.color);
    const phase = (f.x * 0.37 + f.z * 0.21) % 6.28;
    for (let j = 0; j <= SY; j++)
      for (let i = 0; i <= SX; i++) {
        const u = i / SX;
        const v = j / SY;
        const lx = u * f.w;
        const ly = (v - 0.5) * f.h;
        fp.push(f.x + Math.cos(f.rot) * lx, f.y + ly, f.z - Math.sin(f.rot) * lx);
        // a white stripe through some flags so they read as flags, not panels
        const stripe = (f.color % 3 === 0 && Math.abs(v - 0.5) < 0.14) || (f.color % 5 === 0 && u < 0.3);
        const c2 = stripe ? new THREE.Color(0xf6f0e2) : col;
        fc.push(c2.r, c2.g, c2.b);
        fu.push(u, phase);
      }
    for (let j = 0; j < SY; j++)
      for (let i = 0; i < SX; i++) {
        const a = base + j * (SX + 1) + i;
        fi.push(a, a + 1, a + SX + 2, a, a + SX + 2, a + SX + 1);
      }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
  fg.setAttribute('aFlag', new THREE.Float32BufferAttribute(fu, 2));
  fg.setIndex(fi);
  fg.computeVertexNormals();
  const flagTime = { value: 0 };
  const fm = std ? new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  fm.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = flagTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlag;\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wv = sin(uTime * 3.2 + aFlag.x * 5.5 + aFlag.y) * 0.22 * aFlag.x + sin(uTime * 5.1 + aFlag.x * 9.0) * 0.05 * aFlag.x;\ntransformed.x += wv * 0.6;\ntransformed.z += wv;\ntransformed.y -= aFlag.x * aFlag.x * 0.12;');
  };
  const flags = new THREE.Mesh(fg, fm);
  flags.castShadow = std;
  flags.frustumCulled = false;
  group.add(flags);

  // traffic signals: lamps that change; north–south and east–west alternate
  const lampGeo = new THREE.SphereGeometry(0.12, 10, 8);
  lampGeo.scale(1, 1, 1);
  const mk = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const on = { r: 0xff3b2e, y: 0xffc23a, g: 0x4dff8a };
  const off = { r: 0x3a1512, y: 0x3a2e12, g: 0x123a20 };
  const lamps: Record<string, { mat: THREE.MeshBasicMaterial; on: number; off: number; axis: 'ns' | 'ew'; color: 'r' | 'y' | 'g' }> = {};
  const inst: Record<string, THREE.Matrix4[]> = {};
  for (const sgl of k.anim.signals) {
    (['r', 'y', 'g'] as const).forEach((c, i) => {
      const key = `${sgl.axis}-${c}`;
      inst[key] ??= [];
      // lenses on both faces, facing the traffic the head controls
      for (const side of [-1, 1]) {
        const ox = sgl.axis === 'ew' ? side * 0.17 : 0;
        const oz = sgl.axis === 'ns' ? side * 0.17 : 0;
        inst[key].push(mtx(sgl.x + ox, sgl.y + 0.33 - i * 0.33, sgl.z + oz, 0, 1, 1, 1));
      }
    });
  }
  for (const [key, ms] of Object.entries(inst)) {
    const [axis, c] = key.split('-') as ['ns' | 'ew', 'r' | 'y' | 'g'];
    const mat = mk(off[c]);
    lamps[key] = { mat, on: on[c], off: off[c], axis, color: c };
    const im = new THREE.InstancedMesh(lampGeo, mat, ms.length);
    ms.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  }

  // steam rising from the street stacks
  const N = k.anim.steam.length * 6;
  const sp = new Float32Array(N * 3);
  const seeds = new Float32Array(N);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g2 = cv.getContext('2d')!;
  const grad = g2.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 64, 64);
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  for (let i = 0; i < N; i++) seeds[i] = Math.random();
  const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ size: 2.2, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false, color: 0xf2efe8 }));
  steam.frustumCulled = false;
  group.add(steam);

  return {
    group,
    update(time, _dt, reduce) {
      flagTime.value = reduce ? 0 : time;
      // a 24 s signal cycle
      const t = time % 24;
      const nsState = t < 10 ? 'g' : t < 12 ? 'y' : 'r';
      const ewState = t < 12 ? 'r' : t < 22 ? 'g' : t < 24 ? 'y' : 'r';
      for (const l of Object.values(lamps)) l.mat.color.setHex((l.axis === 'ns' ? nsState : ewState) === l.color ? l.on : l.off);
      if (!N) return;
      for (let i = 0; i < N; i++) {
        const s = k.anim.steam[Math.floor(i / 6)];
        const u = (seeds[i] + time * 0.18) % 1;
        sp[i * 3] = s.x + Math.sin(seeds[i] * 40 + time * 0.6) * 0.5 * u;
        sp[i * 3 + 1] = CURB_H + 2.1 + u * 5;
        sp[i * 3 + 2] = s.z + Math.cos(seeds[i] * 30 + time * 0.5) * 0.5 * u;
      }
      steamGeo.attributes.position.needsUpdate = true;
    },
  };
}

export type { SpotPlace };
export { CSS, CYL6, sketchRect, drawAthlete };
