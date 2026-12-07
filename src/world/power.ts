/**
 * WHO CONTROLS SPORT? The spaces behind the spectacle: the back of the soccer ground (owners' entrance, trophy room,
 * financial room, ownership wall, a mural), the trophy wall in Suni Square, the football concourse (the tour poster,
 * the venue schedule, a field-repair door, a medical room under the suites, a cut through two surfaces) and The
 * Clubhouse with its putting green. Static parts go into the city's merged builders; the parts that move live in
 * `Power`. Images, labels and the author's numbers only: the author's essays do the explaining.
 */
import * as THREE from 'three';
import { CanvasAtlas, type UVRect } from './atlas';
import { GeoBuilder, mtx } from './geo';
import { CYL, SPHERE, atlasQuad, sub, type CityKit, type Rect } from './city';
import { CURB_H, type CityPlan } from './layout';
import { FONT } from './draw';
import * as A from './powerArt';
import { FIGURES } from '../content/exhibits';
import { rng } from './rng';

type V3 = [number, number, number];
const GOLD = 0xc9a45a;
const TAU = Math.PI * 2;

/** A cup turned on a lathe, with two handles: the 3D trophy everywhere in this layer. */
export function cupGeometry(h: number, kind = 0): THREE.BufferGeometry[] {
  const s = h;
  const prof: [number, number][] =
    kind % 2
      ? [[0, 0], [0.22, 0], [0.22, 0.06], [0.08, 0.12], [0.05, 0.34], [0.2, 0.5], [0.24, 0.72], [0.22, 0.96], [0.2, 1]]
      : [[0, 0], [0.26, 0], [0.26, 0.08], [0.1, 0.14], [0.06, 0.4], [0.16, 0.48], [0.28, 0.74], [0.3, 1]];
  const lathe = new THREE.LatheGeometry(
    prof.map(([x, y]) => new THREE.Vector2(x * s, y * s)),
    18,
  );
  const out: THREE.BufferGeometry[] = [lathe];
  for (const sx of [-1, 1]) {
    const t = new THREE.TorusGeometry(0.12 * s, 0.022 * s, 6, 14, Math.PI);
    t.rotateZ(sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    t.translate(sx * 0.27 * s, 0.72 * s, 0);
    out.push(t);
  }
  return out;
}

/** Atlas regions for every painting in a layer, and the two meshes they end up on (lit by the sun, or self-lit). */
export class Art {
  atlas: CanvasAtlas;
  plain = new GeoBuilder();
  lit = new GeoBuilder();
  constructor(quality: CityKit['quality'], size = 4096) {
    this.atlas = quality === 'high' ? new CanvasAtlas(size, '#2a2622') : new CanvasAtlas(size / 2, '#2a2622', 0.5);
  }
  add(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): UVRect {
    return this.atlas.add(key, w, h, draw);
  }
  quad(m: THREE.Matrix4, w: number, h: number, uv: UVRect, lit = false) {
    atlasQuad(lit ? this.lit : this.plain, m, w, h, uv);
  }
  floor(x0: number, z0: number, x1: number, z1: number, y: number, uv: UVRect) {
    this.plain.ground(x0, z0, x1, z1, y, 0xffffff, 1, uv);
  }
  meshes(): THREE.Mesh[] {
    const t = this.atlas.texture;
    t.anisotropy = 8;
    const out: THREE.Mesh[] = [];
    if (this.plain.vertexCount) {
      const m = new THREE.Mesh(this.plain.build(), new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.78, envMapIntensity: 0.35 }));
      m.receiveShadow = true;
      out.push(m);
    }
    if (this.lit.vertexCount) out.push(new THREE.Mesh(this.lit.build(), new THREE.MeshBasicMaterial({ map: t, vertexColors: true, color: 0xe8e8e8 })));
    return out;
  }
}

/* ===================================================================================== the soccer ground */
function soccer(k: CityKit, art: Art, plan: CityPlan) {
  const s = plan.stadium;
  const fz = s.z + s.pd / 2 + 2 + 7 + 0.8; // the outer face of the south wall
  const zf = fz + 0.86; // in front of the fins
  // the ownership wall and the mural, hung over the fins
  art.quad(mtx(54.8, CURB_H + 8.35, zf, 0), 16, 5.9, art.add('own-wall', 1200, 442, A.ownershipWall));
  art.quad(mtx(79.0, CURB_H + 8.35, zf, 0), 29.6, 5.9, art.add('back-mural', 2000, 398, A.backMural));
  for (const [x0, x1] of [[46.6, 63.0], [64.0, 94.0]]) {
    k.b.metal.box((x0 + x1) / 2, CURB_H + 11.42, zf - 0.08, x1 - x0, 0.18, 0.3, { color: 0x1c1b1a });
    for (let x = x0 + 0.6; x < x1; x += 3.2) k.b.metal.box(x, CURB_H + 11.6, zf - 0.4, 0.08, 0.5, 0.8, { color: 0x1c1b1a });
  }

  // vitrines at street level: a glass box against the wall, lit from inside
  const vitrine = (x0: number, x1: number, key: string, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, pw: number, ph: number) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.b.metal.box(cx, CURB_H + 3.35, fz + 0.5, w + 0.3, 0.2, 1.1, { color: 0x1c1b1a });
    k.b.metal.box(cx, CURB_H + 0.2, fz + 0.5, w + 0.3, 0.4, 1.1, { color: 0x1c1b1a });
    for (const x of [x0, x1]) k.b.metal.box(x, CURB_H + 1.75, fz + 0.5, 0.16, 3.2, 1.1, { color: 0x1c1b1a });
    for (let x = x0 + w / 3; x < x1 - 0.1; x += w / 3) k.b.metal.box(x, CURB_H + 1.75, fz + 1.04, 0.06, 2.9, 0.06, { color: 0x1c1b1a });
    art.quad(mtx(cx, CURB_H + 1.78, fz + 0.06, 0), w, 2.9, art.add(key, pw, ph, paint), true);
    return { cx, w };
  };
  // the trophy room: ten cups on two shelves
  const tr = vitrine(64.8, 73.8, 'trophy-room', A.velvet, 1000, 322);
  for (const y of [1.05, 2.15]) k.b.wood.box(tr.cx, CURB_H + y, fz + 0.45, tr.w - 0.3, 0.06, 0.7, { color: 0x3b2416, uvScale: 1 });
  const cups = Math.min(20, Math.max(1, Number(FIGURES.soccer.trophies) || 10));
  for (let i = 0; i < cups; i++) {
    const row = i < cups / 2 ? 0 : 1;
    const n = row ? cups - Math.ceil(cups / 2) : Math.ceil(cups / 2);
    const j = row ? i - Math.ceil(cups / 2) : i;
    const x = 64.8 + ((j + 0.5) / n) * 9;
    for (const g of cupGeometry(0.55 + (j % 3) * 0.12, i)) k.b.metal.geometry(g, mtx(x, CURB_H + (row ? 2.18 : 1.08), fz + 0.5), GOLD);
  }
  // the financial room
  vitrine(85.4, 93.8, 'finance', A.financeScreen, 1000, 345);
  art.quad(mtx(89.6, CURB_H + 3.72, fz + 1.07, 0), 3.2, 0.5, art.add('finance-sign', 384, 60, A.plainSign('FINANCE', '#06121f', '#6fb3d9', FONT.mono)), true);

  // the owners' entrance: gold portal, lattice screens, a canopy, a red carpet, two cars at the kerb
  const ox = 79.6;
  const gold = { color: GOLD };
  k.b.metal.box(ox, CURB_H + 1.7, fz + 0.3, 4.6, 3.4, 0.5, gold);
  k.b.glow.box(ox, CURB_H + 1.55, fz + 0.57, 3.6, 3.0, 0.04, { color: 0x6a4a22 });
  for (const dx of [-0.9, 0.9]) k.b.metal.box(ox + dx, CURB_H + 1.55, fz + 0.62, 0.06, 3.0, 0.06, gold);
  const lat = art.add('lattice', 256, 512, (c, w, h) => {
    c.fillStyle = '#1b1510';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d9b25a';
    c.lineWidth = 5;
    const s = w / 4;
    for (let y = 0; y < h + s; y += s)
      for (let x = 0; x < w + s; x += s) {
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + Math.PI / 8;
          const r = i % 2 ? s * 0.24 : s * 0.5;
          if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        c.closePath();
        c.stroke();
      }
  });
  for (const dx of [-3.4, 3.4]) {
    k.b.metal.box(ox + dx, CURB_H + 1.8, fz + 0.2, 2.0, 3.6, 0.3, gold);
    art.quad(mtx(ox + dx, CURB_H + 1.8, fz + 0.36, 0), 1.8, 3.4, lat, true);
  }
  k.b.metal.box(ox, CURB_H + 3.75, fz + 1.7, 8.8, 0.24, 3.2, { color: 0x1c1b1a });
  k.b.metal.box(ox, CURB_H + 3.75, fz + 3.3, 8.8, 0.3, 0.1, gold);
  k.b.glow.box(ox, CURB_H + 3.62, fz + 1.7, 8.0, 0.03, 2.6, { color: 0xfff0c8 });
  art.quad(mtx(ox, CURB_H + 4.18, fz + 3.36, 0), 5.4, 0.62, art.add('owners-sign', 700, 80, A.plainSign('OWNERS & GUESTS', '#1c1b1a', '#f4dc94')), true);
  for (const dx of [-3.4, 3.4]) k.b.metal.geometry(CYL, sub(mtx(ox + dx, CURB_H + 1.8, fz + 3.1), mtx(0, 0, 0, 0, 0.08, 3.6, 0.08)), GOLD);
  k.b.paint.box(ox, CURB_H + 0.012, fz + 2.2, 2.2, 0.02, 3.8, { color: 0x8a1c22 });
  for (const dx of [-1.4, 1.4]) {
    for (let i = 0; i < 4; i++) k.b.metal.geometry(CYL, sub(mtx(ox + dx, CURB_H + 0.45, fz + 0.9 + i * 1.0), mtx(0, 0, 0, 0, 0.05, 0.9, 0.05)), GOLD);
    k.b.paint.box(ox + dx, CURB_H + 0.82, fz + 2.4, 0.05, 0.05, 3.0, { color: 0x8a1c22 });
  }
  // two black cars at the kerb, nose to tail
  for (const [x, rot] of [[74.5, 0], [84.8, Math.PI]] as const) {
    const m = mtx(x, CURB_H - 0.15, fz + 5.1, rot + Math.PI / 2);
    k.b.metal.box(0, 0.72, 0, 1.95, 0.72, 5.1, { color: 0x101114, matrix: m });
    k.b.glass.box(0, 1.34, -0.2, 1.7, 0.56, 2.8, { color: 0x1c2228, matrix: m });
    k.b.metal.box(0, 1.64, -0.2, 1.72, 0.06, 2.6, { color: 0x101114, matrix: m });
    k.b.metal.box(0, 0.62, 2.56, 1.4, 0.32, 0.06, { color: 0xb8b8b8, matrix: m });
    k.b.glow.box(0.66, 0.82, 2.56, 0.3, 0.1, 0.04, { color: 0xeef4ff, matrix: m });
    k.b.glow.box(-0.66, 0.82, 2.56, 0.3, 0.1, 0.04, { color: 0xeef4ff, matrix: m });
    for (const sx of [-0.92, 0.92]) for (const sz of [-1.6, 1.65]) k.b.rubber.geometry(CYL, sub(m, mtx(sx, 0.4, sz, 0, 0.38, 0.28, 0.38, 0, Math.PI / 2)), 0x141414);
  }
  // the trophy wall in Suni Square: glory on the front, money on the back
  const tw = { x: 50.6, z: 42.2, ry: Math.PI + 0.55 };
  const m = mtx(tw.x, CURB_H, tw.z, tw.ry);
  k.b.concrete.box(0, 0.25, 0, 8.8, 0.5, 1.2, { color: 0xd9d2c4, uvScale: 3, matrix: m });
  k.b.metal.box(0, 2.9, 0, 8.7, 4.9, 0.3, { color: 0x1c1b1a, matrix: m });
  k.b.metal.box(0, 5.42, 0, 8.9, 0.16, 0.44, { color: GOLD, matrix: m });
  art.quad(sub(m, mtx(0, 2.9, 0.16)), 8.4, 4.6, art.add('trophy-front', 1200, 657, A.trophyFront));
  art.quad(sub(m, mtx(0, 2.9, -0.16, Math.PI)), 8.4, 4.6, art.add('trophy-back', 1200, 657, A.trophyBack));
  const ax = new THREE.Vector3(Math.cos(tw.ry), 0, -Math.sin(tw.ry));
  for (const t of [-3.6, -1.2, 1.2, 3.6]) k.circles.push({ x: tw.x + ax.x * t, z: tw.z + ax.z * t, r: 0.6 });
  return { trophyWall: tw };
}

/* ===================================================================================== the football ground */
function football(k: CityKit, art: Art, plan: CityPlan) {
  const f = plan.football;
  const wx = f.x - (f.pw / 2 + 1.5 + 5 + 0.8); // west outer face
  // the poster wall on the concourse: four events and the tour
  const pz = -19.6;
  const m = mtx(46.7, CURB_H, pz, -Math.PI / 2);
  k.b.metal.box(0, 1.55, 0, 7.6, 2.5, 0.24, { color: 0x1c1b1a, matrix: m });
  k.b.metal.box(0, 2.95, 0.2, 7.8, 0.14, 0.6, { color: 0x1c1b1a, matrix: m });
  for (const x of [-3.6, 0, 3.6]) k.b.metal.box(x, 0.15, 0, 0.12, 0.3, 0.8, { color: 0x1c1b1a, matrix: m });
  for (let i = 0; i < 4; i++) art.quad(sub(m, mtx(-2.9 + i * 1.45, 1.6, 0.13)), 1.3, 2.0, art.add(`event-poster-${i}`, 320, 492, A.eventPoster(i)), true);
  const tour = art.add('tour-poster', 320, 492, A.tourPoster);
  art.quad(sub(m, mtx(2.9, 1.6, 0.13)), 1.3, 2.0, tour, true);
  art.quad(sub(m, mtx(0, 1.6, -0.13, Math.PI)), 1.8, 2.3, art.add('schedule', 320, 410, A.scheduleBoard), true);
  k.b.glow.box(0, 2.86, 0.42, 7.2, 0.05, 0.08, { color: 0xfff0d8, matrix: m });
  k.circles.push({ x: 46.7, z: pz - 3, r: 0.4 }, { x: 46.7, z: pz, r: 0.4 }, { x: 46.7, z: pz + 3, r: 0.4 });
  // the field-repair door in the next bay
  const dz = f.z - 6.56;
  k.b.shutter.box(wx - 0.16, CURB_H + 1.5, dz, 0.12, 3.0, 3.3, { color: 0x8a8f90, uvScale: 1 });
  art.quad(mtx(wx - 0.24, CURB_H + 3.25, dz, -Math.PI / 2), 3.3, 0.5, art.add('repair-sign', 512, 78, A.plainSign('FIELD REPAIR · GROUNDS CREW', '#e0a92e', '#14161c')), true);
  for (let i = 0; i < 6; i++) k.b.grass.box(47.8 + (i % 2) * 0.7, CURB_H + 0.08 + Math.floor(i / 2) * 0.13, dz - 0.6 + (i % 3) * 0.1, 0.6, 0.12, 1.2, { color: 0x6b9142, uvScale: 1 });
  k.b.wood.box(48.15, CURB_H + 0.05, dz - 0.5, 1.4, 0.1, 1.3, { color: 0x8a6a48, uvScale: 1 });

  // a cut through two surfaces, standing on the forecourt
  {
    const x0 = 46.2;
    const layers = (z0: number, z1: number, ls: [keyof CityKit['b'], number, number][]) => {
      let y = CURB_H;
      for (const [b, col, h] of [...ls].reverse()) {
        k.b[b].box(x0 + 0.7, y + h / 2, (z0 + z1) / 2, 1.4, h, z1 - z0, { color: col, uvScale: 0.6 });
        y += h;
      }
      return y;
    };
    const gy = layers(-3.4, -1.85, [['grass', 0x5f8f3a, 0.2], ['paint', 0x5a4030, 0.8], ['paint', 0xd8c08a, 0.6], ['gravel', 0x8a8a86, 0.6]]);
    layers(-1.65, -0.1, [['paint', 0x1f9f55, 0.2], ['rubber', 0x1a1a1a, 0.16], ['paint', 0x2f5a9a, 0.24], ['gravel', 0xa9a8a2, 1.6]]);
    // blades of grass on one, fibres on the other
    const r = rng(14);
    for (let i = 0; i < 90; i++) k.b.grass.box(x0 + r.range(0.05, 1.35), gy + 0.08, r.range(-3.35, -1.9), 0.03, 0.16 + r.range(0, 0.08), 0.03, { color: 0x6aa040 });
    for (let i = 0; i < 90; i++) k.b.paint.box(x0 + r.range(0.05, 1.35), gy + 0.06, r.range(-1.6, -0.15), 0.02, 0.12, 0.02, { color: 0x2fbf6a });
    art.quad(mtx(x0 - 0.02, gy + 0.75, -1.75, -Math.PI / 2), 3.3, 0.9, art.add('cross-label', 640, 174, A.crossLabel), true);
    k.b.metal.box(x0 + 0.7, gy + 0.75, -1.75, 1.2, 0.95, 3.4, { color: 0x1c1b1a });
    k.rects.push({ x0, x1: x0 + 1.4, z0: -3.4, z1: -0.1, h: gy });
  }
  // a medical room at field level, under the suites
  {
    const z = f.z - f.pd / 2 - 1.05;
    k.b.paint.box(f.x, CURB_H + 1.1, z, 3.6, 2.2, 0.9, { color: 0xf2f2ee });
    k.b.glow.box(f.x - 0.5, CURB_H + 1.0, z + 0.46, 2.0, 1.2, 0.03, { color: 0xe8f2ff });
    k.b.paint.box(f.x + 1.25, CURB_H + 1.0, z + 0.47, 0.7, 0.2, 0.03, { color: 0xc8342f });
    k.b.paint.box(f.x + 1.25, CURB_H + 1.0, z + 0.47, 0.2, 0.7, 0.03, { color: 0xc8342f });
    art.quad(mtx(f.x, CURB_H + 1.95, z + 0.47, 0), 2.0, 0.34, art.add('medical-sign', 384, 64, A.plainSign('MEDICAL', '#f2f2ee', '#c8342f')), true);
  }
  // road cases from the last show
  for (let i = 0; i < 8; i++) k.b.metal.box(93.2 + (i % 2) * 1.2, CURB_H + 0.42 + Math.floor(i / 4) * 0.84, -16 + (Math.floor(i / 2) % 2) * 1.0, 1.1, 0.8, 0.9, { color: i % 3 ? 0x1c1b1a : 0x2a2826 });
}

/* ===================================================================================== The Clubhouse */
const NODES = [
  { label: 'PGA', x: 67.8, z: 13.4 },
  { label: 'PIF', x: 77.4, z: 13.4 },
  { label: 'GOLF COURSE', x: 67.2, z: 17.6 },
  { label: 'POLITICAL POWER', x: 72.6, z: 13.0 },
  { label: 'SPORTS MEDIA', x: 78.0, z: 17.6 },
  { label: 'BUSINESS', x: 70.8, z: 16.6 },
] as const;
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 3],
  [4, 0],
  [4, 3],
  [5, 1],
  [5, 2],
  [5, 3],
  [5, 4],
];
const TEE = { x: 72.6, z: 20.4 };
export const CLUB = { x0: 63.8, x1: 85.4, z0: 9.5, z1: 22.5, h: 10.3, ceil: 5.4 };

function clubhouse(k: CityKit, art: Art) {
  const { x0, x1, z0, z1, h, ceil } = CLUB;
  const cx = (x0 + x1) / 2;
  const stone = { color: 0x2c3a30, uvScale: 2.2 };
  const gold = { color: 0xb89a5a };
  // shell
  k.b.stone.box(cx, CURB_H + h / 2, z0 + 0.25, x1 - x0, h, 0.5, stone);
  for (const x of [x0 + 0.25, x1 - 0.25]) k.b.stone.box(x, CURB_H + h / 2, (z0 + z1) / 2, 0.5, h, z1 - z0, stone);
  k.b.stone.box(cx, CURB_H + (h + 5.6) / 2, z1 - 0.25, x1 - x0, h - 5.6, 0.5, stone);
  k.b.roof.box(cx, CURB_H + h + 0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, { color: 0x3a3835, uvScale: 3 });
  k.b.paint.box(cx, CURB_H + h - 0.1, z1 + 0.05, x1 - x0 + 0.5, 0.4, 0.4, gold);
  k.b.paint.box(cx, CURB_H + 5.6, z1 + 0.02, x1 - x0 + 0.3, 0.22, 0.3, gold);
  for (const x of [x0 + 0.4, 69.2, 80.0, x1 - 0.4]) k.b.stone.box(x, CURB_H + 2.8, z1 - 0.2, 0.8, 5.6, 0.6, stone);
  // tall lit windows upstairs
  for (let i = 0; i < 7; i++) {
    const x = x0 + 1.9 + i * 3.0;
    if (Math.abs(x - cx) < 4.5) continue;
    k.b.glow.box(x, CURB_H + 8.1, z1 + 0.01, 1.5, 2.6, 0.04, { color: 0x8a6232 });
    k.b.paint.box(x, CURB_H + 8.1, z1 + 0.04, 1.7, 2.8, 0.04, gold);
    k.b.glow.box(x, CURB_H + 8.1, z1 + 0.07, 1.4, 2.5, 0.02, { color: 0x9a7040 });
  }
  art.quad(mtx(cx, CURB_H + 8.0, z1 + 0.06, 0), 8.4, 1.0, art.add('club-sign', 1000, 119, A.clubSign), true);
  // storefront: brass mullions and a transom; the glass itself is drawn by Power
  for (let x = x0 + 1.2; x < x1 - 1; x += 1.8) if (Math.abs(x - cx) > 1.6) k.b.metal.box(x, CURB_H + 2.7, z1 - 0.28, 0.07, 5.4, 0.08, { color: GOLD });
  k.b.metal.box(cx, CURB_H + 4.3, z1 - 0.28, x1 - x0 - 1, 0.07, 0.08, { color: GOLD });
  for (const dx of [-1.55, 1.55]) k.b.metal.box(cx + dx, CURB_H + 1.6, z1 - 0.28, 0.14, 3.2, 0.14, { color: GOLD });
  k.b.metal.box(cx, CURB_H + 3.2, z1 - 0.28, 3.2, 0.14, 0.14, { color: GOLD });
  k.b.awning.box(cx, CURB_H + 3.95, z1 + 0.9, 5.2, 0.22, 1.8, { color: 0x16261c, uvScale: 2 });
  k.b.paint.box(cx, CURB_H + 3.95, z1 + 1.8, 5.2, 0.26, 0.06, gold);
  for (const dx of [-2.4, 2.4]) k.b.metal.geometry(CYL, sub(mtx(cx + dx, CURB_H + 1.95, z1 + 1.7), mtx(0, 0, 0, 0, 0.05, 3.9, 0.05)), GOLD);
  art.quad(mtx(cx - 2.2, CURB_H + 1.7, z1 + 0.02, 0), 0.9, 0.3, art.add('members', 300, 100, A.membersPlaque), true);
  for (const dx of [-3.4, 3.4]) {
    k.b.stone.box(cx + dx, CURB_H + 0.4, z1 + 0.7, 0.9, 0.8, 0.9, { color: 0x1c1b1a, uvScale: 1 });
    k.b.paint.geometry(SPHERE, mtx(cx + dx, CURB_H + 1.45, z1 + 0.7, 0, 0.55, 0.7, 0.55), 0x2f5a2a);
    k.b.paint.geometry(SPHERE, mtx(cx + dx, CURB_H + 2.25, z1 + 0.7, 0, 0.36, 0.42, 0.36), 0x2f5a2a);
  }
  // the golf-ball globe on the sidewalk sits on a black plinth (the ball is drawn by Power)
  k.b.stone.box(67.4, CURB_H + 0.3, z1 + 1.5, 1.0, 0.6, 1.0, { color: 0x14161c, uvScale: 1 });
  k.circles.push({ x: 67.4, z: z1 + 1.5, r: 0.8 }, { x: cx - 3.4, z: z1 + 0.7, r: 0.5 }, { x: cx + 3.4, z: z1 + 0.7, r: 0.5 });
  const rects: Rect[] = [
    { x0, x1, z0, z1: z0 + 0.5, h },
    { x0, x1: x0 + 0.5, z0, z1, h },
    { x0: x1 - 0.5, x1, z0, z1, h },
    { x0, x1, z0: z1 - 0.35, z1, h: 3 },
  ];
  k.rects.push(...rects);

  /* ---- inside ---- */
  const ix0 = x0 + 0.5;
  const ix1 = x1 - 0.5;
  const iz0 = z0 + 0.5;
  const iz1 = z1 - 0.3;
  art.floor(ix0, iz0, ix1, iz1, CURB_H + 0.02, art.add('carpet', 512, 300, A.carpet));
  const pan = art.add('panelling', 768, 200, A.panelling);
  art.quad(mtx(cx, CURB_H + ceil / 2, iz0 + 0.01, 0), ix1 - ix0, ceil, pan);
  art.quad(mtx(ix0 + 0.01, CURB_H + ceil / 2, (iz0 + iz1) / 2, Math.PI / 2), iz1 - iz0, ceil, pan);
  art.quad(mtx(ix1 - 0.01, CURB_H + ceil / 2, (iz0 + iz1) / 2, -Math.PI / 2), iz1 - iz0, ceil, pan);
  k.b.wood.box(cx, CURB_H + ceil + 0.1, (iz0 + iz1) / 2, ix1 - ix0, 0.2, iz1 - iz0, { color: 0x2a1a10, uvScale: 1 });
  for (let x = ix0 + 2; x < ix1; x += 3.4) k.b.wood.box(x, CURB_H + ceil - 0.12, (iz0 + iz1) / 2, 0.3, 0.3, iz1 - iz0, { color: 0x24160c, uvScale: 1 });
  for (let x = ix0 + 2.4; x < ix1 - 1; x += 4.1)
    for (const z of [12.6, 16.6, 20.4]) {
      k.b.metal.box(x, CURB_H + ceil - 0.6, z, 0.03, 1.0, 0.03, { color: 0x2a2826 });
      k.b.glow.box(x, CURB_H + ceil - 1.15, z, 0.5, 0.26, 0.5, { color: 0xffe0a0 });
    }
  k.b.wood.box(cx, CURB_H + 0.6, iz0 + 0.06, ix1 - ix0, 1.2, 0.12, { color: 0x24160c, uvScale: 1 });
  // the green, on a raised fringe
  const g = { x0: 66.0, x1: 79.2, z0: 12.2, z1: 21.0 };
  k.b.paint.box((g.x0 + g.x1) / 2, CURB_H + 0.04, (g.z0 + g.z1) / 2, g.x1 - g.x0 + 0.5, 0.08, g.z1 - g.z0 + 0.5, { color: 0x245a2e });
  art.floor(g.x0, g.z0, g.x1, g.z1, CURB_H + 0.085, art.add('green', 768, 512, A.greenTop));
  NODES.forEach((n, i) => {
    k.b.paint.geometry(CYL, mtx(n.x, CURB_H + 0.088, n.z, 0, 0.16, 0.01, 0.16), 0x0c0c0c);
    k.b.metal.geometry(CYL, mtx(n.x, CURB_H + 0.95, n.z, 0, 0.02, 1.74, 0.02), 0xf2efe6);
    art.quad(mtx(n.x + 0.62, CURB_H + 1.62, n.z, 0), 1.22, 0.46, art.add(`flag-${i}`, 330, 124, A.holeFlag(n.label, i)));
    art.quad(mtx(n.x + 0.62, CURB_H + 1.62, n.z - 0.002, Math.PI), 1.22, 0.46, art.add(`flag-${i}`, 330, 124, A.holeFlag(n.label, i)));
  });
  k.b.paint.box(TEE.x, CURB_H + 0.095, TEE.z, 0.9, 0.02, 0.5, { color: 0x1c3a22 });
  // back wall: trophy case, a big cup, the map
  k.b.wood.box(67.0, CURB_H + 1.4, iz0 + 0.35, 4.4, 2.8, 0.6, { color: 0x2a1a10, uvScale: 1 });
  art.quad(mtx(67.0, CURB_H + 1.5, iz0 + 0.66, 0), 4.0, 2.4, art.add('case-back', 120, 72, (c, w, hh) => {
    const gr = c.createLinearGradient(0, 0, 0, hh);
    gr.addColorStop(0, '#24406e');
    gr.addColorStop(1, '#0b1a36');
    c.fillStyle = gr;
    c.fillRect(0, 0, w, hh);
  }), true);
  for (const y of [0.6, 1.5, 2.4]) k.b.wood.box(67.0, CURB_H + y, iz0 + 0.45, 4.0, 0.05, 0.45, { color: 0x3b2416, uvScale: 1 });
  for (let i = 0; i < 9; i++) for (const gg of cupGeometry(0.32 + (i % 3) * 0.08, i)) k.b.metal.geometry(gg, mtx(65.3 + (i % 3) * 1.6 + (Math.floor(i / 3) % 2) * 0.3, CURB_H + [0.62, 1.52, 2.42][Math.floor(i / 3)], iz0 + 0.45), GOLD);
  k.b.stone.box(70.6, CURB_H + 0.5, iz0 + 0.6, 0.8, 1.0, 0.8, { color: 0x14161c, uvScale: 1 });
  for (const gg of cupGeometry(1.3, 0)) k.b.metal.geometry(gg, mtx(70.6, CURB_H + 1.0, iz0 + 0.6), GOLD);
  art.quad(mtx(75.4, CURB_H + 2.8, iz0 + 0.04, 0), 6.0, 3.0, art.add('map', 800, 400, A.worldMap));
  // west wall: the calendar and the photographs
  art.quad(mtx(ix0 + 0.04, CURB_H + 2.7, 14.6, Math.PI / 2), 3.0, 2.5, art.add('calendar', 480, 400, A.golfCalendar));
  for (let i = 0; i < 5; i++) {
    const z = 17.2 + i * 0.95;
    art.quad(mtx(ix0 + 0.04, CURB_H + (i % 2 ? 2.4 : 3.3), z, Math.PI / 2), 0.78, 0.62, art.add(`club-photo-${i}`, 300, 240, A.clubPhoto(i)));
  }
  // golf bags and the course model by the window
  for (let i = 0; i < 3; i++) {
    const m = mtx(ix0 + 0.35, CURB_H + 0.55, 19.6 + i * 0.5, 0, 1, 1, 1, 0, -0.12);
    k.b.paint.geometry(CYL, sub(m, mtx(0, 0, 0, 0, 0.17, 1.0, 0.17)), [0x8a1c22, 0x16261c, 0x14161c][i]);
    for (let j = 0; j < 4; j++) k.b.metal.geometry(CYL, sub(m, mtx(-0.05 + j * 0.03, 0.65, 0, 0, 0.015, 0.4, 0.015)), 0xc9c6bd);
  }
  k.b.wood.box(65.0, CURB_H + 0.45, 21.2, 1.0, 0.9, 1.0, { color: 0x2a1a10, uvScale: 1 });
  art.floor(64.55, 20.75, 65.45, 21.65, CURB_H + 0.92, art.add('course', 256, 256, A.courseModel));
  // east: the deal table, the flag beside it, and the lounge
  const t = { x: 82.0, z0: 11.0, z1: 15.0 };
  k.b.wood.box(t.x, CURB_H + 0.74, (t.z0 + t.z1) / 2, 1.6, 0.08, t.z1 - t.z0, { color: 0x2a1a10, uvScale: 1 });
  art.floor(t.x - 0.78, t.z0 + 0.02, t.x + 0.78, t.z1 - 0.02, CURB_H + 0.785, art.add('deal-top', 240, 600, (c, w, hh) => {
    c.fillStyle = '#3b2416';
    c.fillRect(0, 0, w, hh);
    const r = rng(4);
    for (let i = 0; i < 160; i++) {
      c.strokeStyle = 'rgba(0,0,0,0.18)';
      c.beginPath();
      const x = r.range(0, w);
      c.moveTo(x, 0);
      c.lineTo(x + r.range(-10, 10), hh);
      c.stroke();
    }
    // papers and pens on both sides
    for (let i = 0; i < 6; i++) {
      const y = hh * (0.14 + (i % 3) * 0.3);
      const x = i < 3 ? w * 0.2 : w * 0.62;
      c.fillStyle = '#f2efe6';
      c.fillRect(x, y, w * 0.22, hh * 0.1);
      c.fillStyle = '#14161c';
      c.fillRect(x + w * 0.04, y + hh * 0.12, w * 0.16, 4);
    }
    // the flag's shadow across the whole table
    c.fillStyle = 'rgba(8,6,4,0.55)';
    c.fillRect(w * 0.46, hh * 0.06, w * 0.06, hh * 0.9);
    c.beginPath();
    c.moveTo(w * 0.5, hh * 0.06);
    c.lineTo(w * 0.98, hh * 0.18);
    c.lineTo(w * 0.5, hh * 0.32);
    c.fill();
  }));
  for (const z of [11.6, 14.4]) for (const x of [t.x - 0.6, t.x + 0.6]) k.b.wood.box(x, CURB_H + 0.37, z, 0.08, 0.74, 0.08, { color: 0x24160c });
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = t.x + side * 1.25;
      const z = 11.7 + i * 1.3;
      k.b.paint.box(x, CURB_H + 0.45, z, 0.62, 0.14, 0.6, { color: 0x5a1f1a });
      k.b.paint.box(x + side * 0.27, CURB_H + 0.85, z, 0.1, 0.8, 0.6, { color: 0x5a1f1a });
      k.b.paint.box(x, CURB_H + 0.2, z, 0.5, 0.36, 0.5, { color: 0x24160c });
    }
  k.b.metal.geometry(CYL, mtx(t.x - 1.4, CURB_H + 1.2, t.z1 + 0.6, 0, 0.022, 2.4, 0.022), 0xf2efe6);
  art.quad(mtx(t.x - 0.95, CURB_H + 2.15, t.z1 + 0.6, Math.PI / 2), 0.9, 0.5, art.add('deal-flag', 300, 160, A.holeFlag('', 0)));
  art.quad(mtx(t.x - 0.95, CURB_H + 2.15, t.z1 + 0.598, -Math.PI / 2), 0.9, 0.5, art.add('deal-flag', 300, 160, A.holeFlag('', 0)));
  art.quad(mtx(ix1 - 0.04, CURB_H + 2.8, 19.4, -Math.PI / 2), 3.4, 2.4, art.add('invest', 480, 340, A.investGraphic));
  k.b.paint.box(83.7, CURB_H + 0.3, 19.4, 0.9, 0.3, 2.6, { color: 0x5a1f1a });
  k.b.paint.box(84.1, CURB_H + 0.75, 19.4, 0.24, 0.7, 2.6, { color: 0x5a1f1a });
  for (const z of [17.8, 21.0]) k.b.paint.box(83.6, CURB_H + 0.45, z, 0.8, 0.5, 0.8, { color: 0x4a1a16 });
  k.b.wood.box(82.2, CURB_H + 0.26, 19.4, 0.9, 0.06, 1.6, { color: 0x24160c });
}

/* ===================================================================================== */
export interface PowerStatic {
  art: Art;
  trophyWall: { x: number; z: number; ry: number };
}
/** Everything that stands still: called while the city is being built. */
export function buildPowerStatic(k: CityKit, plan: CityPlan): PowerStatic {
  const art = new Art(k.quality);
  const { trophyWall } = soccer(k, art, plan);
  football(k, art, plan);
  clubhouse(k, art);
  for (const m of art.meshes()) k.extra.push(m);
  return { art, trophyWall };
}

/* ===================================================================================== the moving parts */
type PuttResult = 'in' | 'short' | 'long';

/** The putting green: six holes, the lines between them, one ball. */
export class Green {
  group = new THREE.Group();
  readonly nodes = NODES.map((n) => ({ ...n }));
  readonly edges = EDGES;
  private rings: THREE.MeshBasicMaterial[] = [];
  private lines: THREE.MeshBasicMaterial[] = [];
  private ball: THREE.Mesh;
  private aim: THREE.Mesh;
  private sunk: number[] = [];
  private roll: { from: THREE.Vector2; dir: THREE.Vector2; dist: number; t: number; dur: number; target: number; result: PuttResult; done: (r: PuttResult) => void; back: number } | null = null;
  constructor() {
    const y = CURB_H + 0.1;
    for (const n of NODES) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, depthWrite: false });
      const r = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.34, 28), m);
      r.rotation.x = -Math.PI / 2;
      r.position.set(n.x, y + 0.004, n.z);
      this.group.add(r);
      this.rings.push(m);
    }
    for (const [a, b] of EDGES) {
      const A = NODES[a];
      const B = NODES[b];
      const len = Math.hypot(B.x - A.x, B.z - A.z) - 0.5;
      const m = new THREE.MeshBasicMaterial({ color: 0x9a7a3a, transparent: true, opacity: 0.28, depthWrite: false });
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.07, len), m);
      l.rotation.x = -Math.PI / 2;
      l.rotation.z = -Math.atan2(B.x - A.x, B.z - A.z);
      l.position.set((A.x + B.x) / 2, y, (A.z + B.z) / 2);
      this.group.add(l);
      this.lines.push(m);
    }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    this.ball.castShadow = true;
    this.ball.position.set(TEE.x, y + 0.085, TEE.z);
    this.group.add(this.ball);
    this.aim = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
    this.aim.rotation.x = -Math.PI / 2;
    this.aim.visible = false;
    this.group.add(this.aim);
  }
  /** the next hole, or -1 when every hole is in */
  target() {
    return this.sunk.length < NODES.length ? this.sunk.length : -1;
  }
  get lit() {
    return EDGES.filter(([a, b]) => this.sunk.includes(a) && this.sunk.includes(b)).length;
  }
  get holes() {
    return this.sunk.length;
  }
  get busy() {
    return !!this.roll;
  }
  /** power (0..1) that reaches a hole: a band around it goes in */
  need(i: number) {
    const n = NODES[i];
    const d = Math.hypot(n.x - TEE.x, n.z - TEE.z);
    return { at: d / 10, lo: (d - 0.35) / 10, hi: (d + 0.9) / 10 };
  }
  showAim(on: boolean) {
    const i = this.target();
    this.aim.visible = on && i >= 0;
    if (i < 0) return;
    const n = NODES[i];
    const len = Math.hypot(n.x - TEE.x, n.z - TEE.z);
    this.aim.scale.y = len;
    this.aim.position.set((n.x + TEE.x) / 2, CURB_H + 0.1, (n.z + TEE.z) / 2);
    this.aim.rotation.z = -Math.atan2(n.x - TEE.x, n.z - TEE.z);
  }
  putt(power: number, done: (r: PuttResult) => void) {
    const i = this.target();
    if (i < 0 || this.roll) return;
    const n = NODES[i];
    const need = this.need(i);
    const from = new THREE.Vector2(TEE.x, TEE.z);
    const to = new THREE.Vector2(n.x, n.z);
    const d = to.distanceTo(from);
    const result: PuttResult = power < need.lo ? 'short' : power > need.hi ? 'long' : 'in';
    const dist = result === 'in' ? d : Math.min(power * 10, d + 2.2);
    this.roll = { from, dir: to.sub(from).normalize(), dist, t: 0, dur: 0.6 + dist * 0.16, target: i, result, done, back: 0 };
    this.aim.visible = false;
  }
  /** every hole in at once: all the connections lit */
  sinkAll() {
    this.sunk = NODES.map((_, i) => i);
    this.roll = null;
    this.ball.visible = false;
    this.aim.visible = false;
  }
  reset() {
    this.sunk = [];
    this.roll = null;
    this.ball.visible = true;
    this.ball.position.set(TEE.x, CURB_H + 0.185, TEE.z);
  }
  update(dt: number, t: number, reduce: boolean) {
    const r = this.roll;
    const y = CURB_H + 0.185;
    if (r) {
      if (r.back > 0) {
        r.back -= dt;
        if (r.back <= 0) {
          this.ball.visible = true;
          this.ball.position.set(TEE.x, y, TEE.z);
          this.roll = null;
          r.done(r.result);
          this.showAim(true);
        }
      } else {
        r.t = Math.min(r.dur, r.t + (reduce ? r.dur : dt));
        const u = r.t / r.dur;
        const e = 1 - (1 - u) * (1 - u);
        const s = r.dist * e;
        this.ball.position.set(r.from.x + r.dir.x * s, y, r.from.y + r.dir.y * s);
        this.ball.rotation.x += dt * 8 * (1 - u);
        if (u >= 1) {
          if (r.result === 'in') {
            this.sunk.push(r.target);
            this.ball.visible = false;
          }
          r.back = reduce ? 0.01 : 0.9;
        }
      }
    }
    this.rings.forEach((m, i) => {
      const on = this.sunk.includes(i);
      const tgt = this.target() === i;
      const want = on ? 0.85 : tgt ? 0.3 + (reduce ? 0 : Math.sin(t * 4) * 0.2) : 0;
      m.opacity += (want - m.opacity) * Math.min(1, dt * 6);
    });
    EDGES.forEach(([a, b], i) => {
      const on = this.sunk.includes(a) && this.sunk.includes(b);
      const m = this.lines[i];
      const want = on ? 0.95 : 0.22;
      m.opacity += (want - m.opacity) * Math.min(1, dt * 4);
      m.color.setHex(on ? 0xffd36a : 0x9a7a3a);
    });
  }
}

/** The tour poster's support-act line: the name, and the strip that covers it. */
class TourLine {
  group = new THREE.Group();
  private name: THREE.MeshBasicMaterial;
  private patch: THREE.Mesh;
  private want = 1;
  private now = 1;
  constructor() {
    const mk = (w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      draw(cv.getContext('2d')!, w, h);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    this.name = new THREE.MeshBasicMaterial({ map: mk(512, 96, A.tourName), transparent: true, depthWrite: false });
    const n = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), this.name);
    const pg = new THREE.PlaneGeometry(1.18, 0.25);
    pg.translate(0.59, 0, 0);
    this.patch = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: mk(256, 54, A.tourPatch), roughness: 0.9 }));
    this.patch.position.set(-0.59, 0, 0.012);
    n.position.z = 0.006;
    const g = new THREE.Group();
    g.add(n, this.patch);
    // the tour poster is the fifth on the wall: local x 2.9, name band 0.66 m below its top
    g.position.set(0, 1.6 + 1.0 - 0.66, 0.135);
    const holder = new THREE.Group();
    holder.position.set(46.7, CURB_H, -19.6);
    holder.rotation.y = -Math.PI / 2;
    g.position.x = 2.9;
    holder.add(g);
    this.group.add(holder);
  }
  /** covered: as the poster hangs now; printed: as it was printed */
  show(s: 'covered' | 'printed') {
    this.want = s === 'covered' ? 1 : 0;
  }
  update(dt: number, reduce: boolean) {
    this.now = reduce ? this.want : this.now + (this.want - this.now) * Math.min(1, dt * 2.2);
    this.patch.scale.x = Math.max(0.001, this.now);
    this.patch.visible = this.now > 0.01;
  }
}

/** The moving parts of the layer, driven by the World every frame. */
export class Power {
  group = new THREE.Group();
  green = new Green();
  tour = new TourLine();
  private glass: THREE.Mesh;
  private globe: THREE.Mesh;
  constructor(st: PowerStatic, quality: CityKit['quality']) {
    this.group.add(this.green.group, this.tour.group);
    // the clubhouse storefront: thin, warm glass you can see through
    const gm = new THREE.MeshStandardMaterial({ color: 0xc8d8d0, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.4, depthWrite: false, envMapIntensity: 1 });
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(CLUB.x1 - CLUB.x0 - 1, 5.2), gm);
    this.glass.position.set((CLUB.x0 + CLUB.x1) / 2, CURB_H + 2.75, CLUB.z1 - 0.3);
    this.group.add(this.glass);
    // the golf ball that is a globe
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    A.golfGlobe(cv.getContext('2d')!, 1024, 512);
    const gt = new THREE.CanvasTexture(cv);
    gt.colorSpace = THREE.SRGBColorSpace;
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(0.95, 40, 28), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.3, envMapIntensity: 0.8 }));
    this.globe.position.set(67.4, CURB_H + 1.55, CLUB.z1 + 1.5);
    this.globe.castShadow = true;
    this.group.add(this.globe);
    // the trophy on the trophy wall, and the shadow it casts: a dollar sign
    const tw = st.trophyWall;
    const holder = new THREE.Group();
    holder.position.set(tw.x, CURB_H + 5.5, tw.z);
    holder.rotation.y = tw.ry;
    const goldM = new THREE.MeshStandardMaterial({ color: 0xe2b85a, metalness: 1, roughness: 0.25, envMapIntensity: 1.4 });
    for (const g of cupGeometry(1.7, 0)) {
      const m = new THREE.Mesh(g, goldM);
      m.castShadow = false;
      holder.add(m);
    }
    // the trophy's shadow on the pavement, long in the evening sun, is a dollar sign
    const dc = document.createElement('canvas');
    dc.width = 256;
    dc.height = 1024;
    const c = dc.getContext('2d')!;
    c.filter = "blur(4px)";
    c.fillStyle = '#000';
    // the cup's stem and base, then the sign
    c.fillRect(112, 0, 32, 120);
    c.font = FONT.display(560, 800);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.save();
    c.translate(128, 600);
    c.scale(0.9, 1.55);
    c.fillText('$', 0, 0);
    c.restore();
    const dt = new THREE.CanvasTexture(dc);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 11.5),
      new THREE.MeshBasicMaterial({ map: dt, color: 0x0b0a14, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    const away = Math.atan2(84, -60); // the direction shadows fall
    shadow.rotation.z = away + Math.PI;
    const dir = new THREE.Vector2(Math.sin(away), Math.cos(away));
    shadow.position.set(tw.x + dir.x * 6.4, CURB_H + 0.03, tw.z + dir.y * 6.4);
    this.group.add(shadow);
    const caster = new THREE.Group();
    holder.add(caster);
    this.group.add(holder);
  }
  update(dt: number, t: number, reduce: boolean) {
    this.green.update(dt, t, reduce);
    this.tour.update(dt, reduce);
    if (!reduce) this.globe.rotation.y += dt * 0.15;
  }
  /** is a point inside the clubhouse room (for its light) */
  static near(p: THREE.Vector3) {
    return p.x > CLUB.x0 - 14 && p.x < CLUB.x1 + 14 && p.z > CLUB.z0 - 2 && p.z < CLUB.z1 + 20 && p.y < 14;
  }
}
export type { V3 };
