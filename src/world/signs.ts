/**
 * The city after the working day: vertical signs, tickers, screens, strings of bulbs and neon outlines.
 * All of it is merged into the shared builders, so it costs almost no extra draw calls.
 */
import * as THREE from 'three';
import { mtx } from './geo';
import { CYL6, atlasQuad, hash, hoop, sub, ROT, type CityKit } from './city';
import { CURB_H, GROUND_H, buildingHeight, type CityPlan } from './layout';
import { FONT, text } from './draw';
import { led } from './publicArt';
import { athlete, ball, type PoseName } from './figures';

type C = CanvasRenderingContext2D;
const WORDS = ['SNEAKERS', 'BARBER', 'BOXING', 'RECORDS', 'HOOPS', 'PIZZA', 'JERSEYS', 'BILLIARDS', 'GYM 24H', 'BODEGA', 'ARCADE', 'TATTOO', 'NOODLES', 'HOTEL', 'BAR', 'SKATE'];
const NEON = [0xff3a5a, 0x2ac8ff, 0xffa62a, 0x5aff9a, 0xc86aff, 0xff5ac8];
const CSS = ['#ff5a74', '#5ad8ff', '#ffc04a', '#8affb4', '#dc94ff', '#ff8ad8'];

const vertical = (word: string, i: number) => (c: C, w: number, h: number) => {
  c.fillStyle = ['#1a0d14', '#0b1620', '#1c130a', '#0c1a12', '#170d20', '#1a0c16'][i % 6];
  c.fillRect(0, 0, w, h);
  c.strokeStyle = CSS[i % 6];
  c.lineWidth = 7;
  c.strokeRect(9, 9, w - 18, h - 18);
  const n = word.replace(' ', '').length;
  const s = Math.min((h - 60) / n, w * 0.8);
  [...word.replace(' ', '')].forEach((l, k) => text(c, l, w / 2, 34 + (h - 68) * ((k + 0.5) / n), FONT.display(s * 1.02), CSS[i % 6], 'center', w - 30));
};

const reel = (i: number) => (c: C, w: number, h: number) => {
  const pal = [['#ff5a2a', '#5c1f8a'], ['#0f6a52', '#f2b62f'], ['#12234f', '#2fa0d0'], ['#c8342f', '#1c1b1a']][i % 4];
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, pal[0]);
  g.addColorStop(1, pal[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,0.14)';
  for (let k = 0; k < 8; k++) {
    c.beginPath();
    c.moveTo(k * w * 0.16 - 80, h);
    c.lineTo(k * w * 0.16, 0);
    c.lineTo(k * w * 0.16 + 34, 0);
    c.lineTo(k * w * 0.16 - 46, h);
    c.fill();
  }
  const j = athlete(c, w * 0.7, h * 1.02, h * 0.96, (['dunk', 'kick', 'stride', 'jumper'] as PoseName[])[i % 4], { skin: ['#6b4331', '#8f5d3f', '#5b3a29', '#c08c63'][i % 4], top: '#f5ecd8', shorts: '#14161c', outline: 'rgba(10,10,14,0.85)', outlineW: 0.02 });
  if (i % 2 === 0) ball(c, j.wrN[0], j.wrN[1], h * 0.09, 'basket');
  text(c, ['LIVE TONIGHT', 'MATCH DAY', 'NEW DROP', 'HIGHLIGHTS'][i % 4], w * 0.05, h * 0.3, FONT.display(h * 0.2), '#ffffff', 'left', w * 0.52);
  text(c, ['8 PM', 'SUNDAY', 'SOLD OUT', 'ALL NIGHT'][i % 4], w * 0.05, h * 0.58, FONT.display(h * 0.3), '#ffd060', 'left', w * 0.5);
  c.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
};

export function buildSigns(k: CityKit, plan: CityPlan) {
  const g = k.b.glow;
  const F = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] } as const;

  /* ---- a tall projecting sign on most shop buildings ---- */
  for (const b of plan.buildings) {
    if (b.backdrop || b.landmark || !b.shop || b.floors < 4) continue;
    const h0 = hash(b.id);
    if (h0 % 10 < 3) continue;
    const i = h0 % WORDS.length;
    const base = mtx(b.x, CURB_H, b.z, ROT[b.facing]);
    const H = Math.min(buildingHeight(b) - GROUND_H - 2.5, 4.6 + (h0 % 4) * 0.7);
    if (H < 3) continue;
    const W = 1.15;
    const x = (b.w / 2 - 0.7) * (h0 % 2 ? 1 : -1);
    const z = b.d / 2 + 0.95;
    const y = GROUND_H + 1.3 + H / 2;
    const uv = k.artAtlas.add(`vsign-${i}`, 120, 480, vertical(WORDS[i], i));
    k.b.metal.box(x, y, z, 0.22, H + 0.16, W + 0.16, { color: 0x1c1b1a, matrix: base });
    for (const dy of [-H * 0.35, H * 0.35]) k.b.metal.box(x, y + dy, z - 0.75, 0.08, 0.08, 0.9, { color: 0x2a2826, matrix: base });
    for (const s of [1, -1]) atlasQuad(k.b.display, sub(base, mtx(x + s * 0.12, y, z, (s * Math.PI) / 2)), W, H, uv);
    for (const s of [-1, 1]) g.box(x, y, z + s * (W / 2 + 0.07), 0.12, H + 0.1, 0.05, { color: NEON[i % 6], matrix: base });
  }

  /* ---- LED strips along the corners that face the avenues ---- */
  for (const id of ['c-n-0', 'n-s-4', 'w-n-0', 's-n-3', 'ne-s-2', 'nw-n-0', 'w-s-0', 's-n-0']) {
    const b = plan.buildings.find((q) => q.id === id);
    if (!b || b.blank?.includes('front')) continue;
    const [fx, fz] = F[b.facing];
    led(k, hash(id) % 2 ? 'news' : 'odds', b.x + fx * (b.d / 2 + 0.1), GROUND_H + 0.7, b.z + fz * (b.d / 2 + 0.1), b.facing, b.w - 0.6, 0.62);
  }

  /* ---- video boards ---- */
  const screen = (i: number, x: number, y: number, z: number, rot: number, w: number, h: number) => {
    const m = mtx(x, CURB_H + y, z, rot);
    const uv = k.artAtlas.add(`reel-${i % 4}`, 640, Math.round((640 * h) / w), reel(i));
    k.b.metal.box(0, 0, -0.2, w + 0.5, h + 0.5, 0.36, { color: 0x151515, matrix: m });
    atlasQuad(k.b.display, m, w, h, uv);
    for (const s of [-1, 1]) g.box(0, (s * (h + 0.36)) / 2, 0.02, w + 0.3, 0.06, 0.06, { color: NEON[(i + (s > 0 ? 1 : 3)) % 6], matrix: m });
  };
  // over the square, over the boulevard corners, over the lane
  screen(0, 25.9, 10.5, -16.4, Math.PI / 2, 7.6, 4.4);
  screen(1, 3.2, 14.6, -10.2, 0, 4.2, 5.4);
  screen(2, -25.9, 12.5, -16.5, -Math.PI / 2, 7.4, 4.3);

  /* ---- strings of bulbs ---- */
  const string = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sag: number, col = 0xffd08a) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.95);
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = new THREE.Vector3(x0 + (x1 - x0) * t, CURB_H + y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, z0 + (z1 - z0) * t);
      if (i && i < n) g.geometry(SPHERE_LO, mtx(p.x, p.y - 0.14, p.z, 0, 0.06, 0.075, 0.06), col);
      if (prev) {
        const d = p.clone().sub(prev);
        const len = d.length();
        k.b.metal.box(0, 0, 0, 0.025, 0.025, len, { color: 0x1c1b1a, matrix: mtx((p.x + prev.x) / 2, (p.y + prev.y) / 2, (p.z + prev.z) / 2, Math.atan2(d.x, d.z), 1, 1, 1, -Math.asin(d.y / len)) });
      }
      prev = p;
    }
  };
  // a canopy over Chilo's square, from the bar to poles along the boulevard
  const poles = [-15, -9, -3, 2.6];
  for (const x of [poles[0], poles[3]]) {
    k.b.metal.geometry(CYL6, mtx(x, CURB_H + 2.9, 22.6, 0, 0.07, 5.8, 0.07), 0x1c1b1a);
    k.circles.push({ x, z: 22.6, r: 0.15 });
  }
  poles.forEach((x, i) => {
    string(-14.5 + i * 5, 6.6, 0.4, x, 5.8, 22.6, 1.4);
    if (i < 3) string(x, 5.8, 22.6, poles[i + 1], 5.8, 22.6, 0.06);
    if (i < 3) string(-14.5 + i * 5, 6.6, 0.4, poles[i + 1], 5.8, 22.6, 1.8, 0xffb46a);
  });
  for (const z of [44, 50, 58, 66, 72]) string(-4.3, 6.4, z, 4.3, 6.4, z + 1.2, 0.8, 0xffc890);
  for (const z of [-18, -11, 2, 12]) string(-44.3, 7.6, z, -25.7, 7.6, z + 2, 1.2);
  for (const x of [-92, -80, -56, -48, 50, 64, 78, 90]) string(x, 7.8, -41.3, x + 2, 7.8, -22.7, 1.2);

  /* ---- Chilo's: neon along the parapet, the windows and the awning; a half court on the roof ---- */
  {
    const c = plan.chilos;
    const zf = c.z + c.d / 2;
    const H = GROUND_H + 2 * 3.15;
    for (const [y, col] of [[H + 0.42, 0xff3a4a], [GROUND_H + 0.1, 0xffa62a]] as const) g.box(c.x, CURB_H + y, zf + 0.42, c.w + 0.4, 0.09, 0.07, { color: col });
    for (const s of [-1, 1]) g.box(c.x + (s * c.w) / 2, CURB_H + (H + GROUND_H) / 2 + 0.2, zf + 0.3, 0.07, H - GROUND_H, 0.07, { color: 0xff3a4a });
    for (let i = 0; i < 6; i++) g.box(c.x - c.w / 2 + 1.5 + (i * (c.w - 3)) / 5, CURB_H + 3.5, zf + 0.5, 1.6, 0.05, 0.05, { color: NEON[i % 6] });
    k.b.paint.ground(c.x + 0.6, c.z - c.d / 2 + 0.6, c.x + c.w / 2 - 0.4, c.z + c.d / 2 - 2.6, CURB_H + H + 0.06, 0x2f5d8a);
    hoop(k, mtx(c.x + c.w / 2 - 0.9, CURB_H + H + 0.05, c.z - 0.8, -Math.PI / 2));
    for (let i = 0; i < 7; i++) k.b.metal.box(c.x + 0.6 + i * 1.25, CURB_H + H + 1.6, c.z - c.d / 2 + 0.5, 0.06, 3.2, 0.06, { color: 0x3a3836 });
  }
  /* ---- Claiborne Court: a scoreboard tower and floodlights ---- */
  for (const [x, z] of [[4.6, -8.4], [22.6, -8.4], [4.6, 20.6], [22.6, 20.6]] as const) {
    k.b.metal.geometry(CYL6, mtx(x, CURB_H + 4.6, z, 0, 0.12, 9.2, 0.12), 0x2a2826);
    const m = mtx(x, CURB_H + 9.3, z, Math.atan2(13.5 - x, 6 - z), 1, 1, 1, 0.5);
    k.b.metal.box(0, 0, 0, 2.0, 0.9, 0.2, { color: 0x2a2826, matrix: m });
    for (let i = 0; i < 6; i++) g.box(-0.66 + (i % 3) * 0.66, i < 3 ? 0.2 : -0.2, 0.12, 0.5, 0.28, 0.04, { color: 0xfff6dc, matrix: m });
    k.circles.push({ x, z, r: 0.2 });
  }
  {
    const m = mtx(24.8, CURB_H + 5.6, 6, -Math.PI / 2);
    k.b.metal.box(0, 0, -0.2, 5.4, 2.6, 0.4, { color: 0x151515, matrix: m });
    for (const s of [-2, 2]) k.b.metal.box(s, -3.3, -0.2, 0.24, 4.6, 0.24, { color: 0x2a2826, matrix: m });
    const uv = k.artAtlas.add('court-score', 512, 240, (c, w, h) => {
      c.fillStyle = '#0d0f12';
      c.fillRect(0, 0, w, h);
      text(c, 'HOME', w * 0.22, h * 0.2, FONT.mono(30), '#8a929c');
      text(c, 'NEXT', w * 0.78, h * 0.2, FONT.mono(30), '#8a929c');
      text(c, '21', w * 0.22, h * 0.56, FONT.display(130), '#ff5a3a');
      text(c, '19', w * 0.78, h * 0.56, FONT.display(130), '#ffd060');
      text(c, 'GAME POINT', w / 2, h * 0.9, FONT.display(40), '#5ad8ff');
    });
    atlasQuad(k.b.display, m, 5.0, 2.34, uv);
  }
}
const SPHERE_LO = new THREE.IcosahedronGeometry(1, 1);
