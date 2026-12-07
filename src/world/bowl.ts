/**
 * The two stadiums. One builder, two characters: the soccer ground is brick and steel under a ring roof;
 * the football ground is concrete and glass with suites, banners and an end-zone screen. Both are open to
 * the car through a tunnel, and both are covered in advertising.
 */
import * as THREE from 'three';
import { P } from './palette';
import { mtx } from './geo';
import { CYL, CYL6, SPHERE, atlasQuad, sub, type CityKit } from './city';
import { M } from './textures';
import { CURB_H, type Bowl } from './layout';
import { FONT, text } from './draw';
import { rng } from './rng';
import { athlete, ball, type PoseName } from './figures';

export interface Seat {
  x: number;
  y: number;
  z: number;
  rot: number;
  color: number;
}
type C = CanvasRenderingContext2D;

interface Spec {
  key: 'soccer' | 'football';
  margin: number;
  lower: number;
  upper: number;
  rise: number;
  /** naming-rights board over the main entrance, and which side it is on */
  name: string;
  nameSide: 'north' | 'west';
  ribbon: string[];
  seats: (side: string, row: number, u: number) => number;
}

const SPECS: Record<'soccer' | 'football', Spec> = {
  soccer: {
    key: 'soccer',
    margin: 2,
    lower: 7,
    upper: 5,
    rise: 0.62,
    name: 'GLOBAL ENERGY STADIUM',
    nameSide: 'north',
    ribbon: ['GLOBAL ENERGY PARTNER', 'WORLD CUP 2026', 'OFFICIAL AIRLINE', 'BET LIVE', 'GLOBAL ENERGY PARTNER', 'OFFICIAL TIMEKEEPER', 'TICKETS FROM $900'],
    seats: (side, row, u) => (side === 'east' ? (Math.floor(u * 14) % 2 ? 0xc8342f : 0xf5ecd8) : [0x1f6b52, 0xf5ecd8, 0x1f6b52, 0xe0a92e][(row + Math.floor(u * 5)) % 4]),
  },
  football: {
    key: 'football',
    margin: 1.5,
    lower: 5,
    upper: 4,
    rise: 0.62,
    name: 'NORTHLINE BANK FIELD',
    nameSide: 'west',
    ribbon: ['NORTHLINE BANK', 'CLUB SEATS', 'CONCERT SEASON ON SALE', 'PREMIUM PARKING', 'NORTHLINE BANK', 'TEAM SHOP', 'VIP SUITES'],
    seats: (_side, row, u) => [0x1b2f5c, 0x1b2f5c, 0xd9d4c8, 0xc8342f][(row * 3 + Math.floor(u * 9)) % 4],
  },
};

function ribbonTex(words: string[], bg: string, fg: string, hi: string) {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 2048, 64);
  const w = 2048 / words.length;
  words.forEach((t, i) => {
    text(c, t, w * (i + 0.5), 34, FONT.display(50), i % 2 ? hi : fg, 'center', w - 26);
    c.fillStyle = hi;
    c.fillRect(w * i - 3, 14, 6, 36);
  });
  // the dots of an LED board
  c.fillStyle = 'rgba(0,0,0,0.28)';
  for (let x = 0; x < 2048; x += 4) c.fillRect(x, 0, 1, 64);
  for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 2048, 1);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const banner = (i: number, spec: Spec) => (c: C, w: number, h: number) => {
  const cols = spec.key === 'soccer' ? ['#c8342f', '#1f6b52', '#e0a92e', '#1f2f57'] : ['#1b2f5c', '#c8342f', '#d9d4c8', '#1b2f5c'];
  c.fillStyle = cols[i % 4];
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,0.14)';
  for (let k = 0; k < 6; k++) {
    c.beginPath();
    c.moveTo(-w, h * (k / 5));
    c.lineTo(w * 2, h * (k / 5) - w * 1.2);
    c.lineTo(w * 2, h * (k / 5) - w * 1.2 + h * 0.06);
    c.lineTo(-w, h * (k / 5) + h * 0.06);
    c.fill();
  }
  const words = spec.key === 'soccer' ? ['FINAL', 'WORLD', 'CUP', '2026'] : ['GAME', 'DAY', 'CONCERT', 'SEASON'];
  text(c, words[i % 4], w / 2, h * 0.36, FONT.display(w * 0.42), i % 4 === 2 ? '#14161c' : '#f6f0e2', 'center', w * 0.86);
  text(c, spec.key === 'soccer' ? 'GLOBAL ENERGY PARTNER' : 'NORTHLINE BANK', w / 2, h * 0.9, FONT.sans(w * 0.07, 700), i % 4 === 2 ? '#14161c' : '#f6f0e2', 'center', w * 0.86);
};

/** A player three storeys tall, in paint. */
const heroBanner = (which: string, i: number) => (c: C, w: number, h: number) => {
  const pal = which === 'soccer' ? [['#0f6a52', '#f2b62f'], ['#c8342f', '#f5ecd8'], ['#1f2f57', '#6fb3d9'], ['#6a3d7a', '#f2b62f']] : [['#12234f', '#c8342f'], ['#c8342f', '#f5ecd8'], ['#1c1b1a', '#f2b62f'], ['#12234f', '#6fb3d9']];
  const [a, b] = pal[i % 4];
  c.fillStyle = a;
  c.fillRect(0, 0, w, h);
  c.fillStyle = b;
  c.beginPath();
  c.arc(w / 2, h * 0.46, w * 0.44, 0, 7);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.16)';
  for (let k = 0; k < 6; k++) {
    c.beginPath();
    c.moveTo(0, h * (k * 0.2));
    c.lineTo(w, h * (k * 0.2 - 0.12));
    c.lineTo(w, h * (k * 0.2 - 0.07));
    c.lineTo(0, h * (k * 0.2 + 0.05));
    c.fill();
  }
  const pose = (which === 'soccer' ? ['kick', 'header', 'bicycle', 'cheer'] : ['stride', 'cheer', 'drive', 'fist']) as PoseName[];
  const j = athlete(c, w * 0.48, h * 0.84, h * 0.66, pose[i % 4], { skin: ['#6b4331', '#8f5d3f', '#5b3a29', '#c08c63'][i % 4], top: which === 'soccer' ? '#f5ecd8' : '#12234f', shorts: which === 'soccer' ? '#14161c' : '#f5ecd8', outline: 'rgba(10,10,14,0.9)', outlineW: 0.02 });
  if (which === 'soccer') ball(c, Math.min(w * 0.86, j.toN[0] + w * 0.08), j.toN[1] - h * 0.02, w * 0.1, 'soccer');
  c.fillStyle = '#14161c';
  c.fillRect(0, h * 0.86, w, h * 0.14);
  text(c, which === 'soccer' ? ['10', '9', '7', '4'][i % 4] : ['22', '12', '88', '5'][i % 4], w / 2, h * 0.935, FONT.display(h * 0.13), b);
};

export function buildBowl(k: CityKit, s: Bowl, which: 'soccer' | 'football'): Seat[] {
  const sp = SPECS[which];
  const soccer = which === 'soccer';
  const base = mtx(s.x, CURB_H, s.z);
  const seats: Seat[] = [];
  const r = rng(soccer ? 88 : 44);
  const { lower, upper, rise, margin } = sp;
  const ustep = 0.95;
  const urise = 0.74;
  const uy = lower * rise + 2.5;
  const wallH = uy + upper * urise + 1.1;
  const tz = s.tunnel.z - s.z;
  const sides = [
    { name: 'south', len: s.pw + margin * 2, ry: 0, off: s.pd / 2 + margin },
    { name: 'north', len: s.pw + margin * 2, ry: Math.PI, off: s.pd / 2 + margin },
    { name: 'east', len: s.pd + margin * 2, ry: Math.PI / 2, off: s.pw / 2 + margin },
    { name: 'west', len: s.pd + margin * 2, ry: -Math.PI / 2, off: s.pw / 2 + margin },
  ];
  const ribA = ribbonTex(sp.ribbon, soccer ? '#0c2f26' : '#0b1430', '#f6f0e2', soccer ? '#b9e36a' : '#ffd060');
  const ribbon = (m: THREE.Matrix4, w: number, h: number) => {
    const t = ribA.clone();
    t.repeat.set(w / h / 32, 1);
    t.needsUpdate = true;
    k.anim.tickers.push(t);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0xd8d8d8 }));
    mesh.applyMatrix4(m);
    k.extra.push(mesh);
  };
  const bannerUV = [0, 1, 2, 3].map((i) => k.posterAtlas.add(`${which}-banner-${i}`, 160, 400, banner(i, sp)));
  const inv = new THREE.Vector3();

  for (const sd of sides) {
    const m = sub(base, mtx(0, 0, 0, sd.ry));
    const wz = sd.off + lower + 0.4;
    const west = sd.name === 'west';
    const gap: [number, number] = [tz - s.tunnel.w / 2, tz + s.tunnel.w / 2];
    const segs: [number, number][] = west ? [[-sd.len / 2, gap[0]], [gap[1], sd.len / 2]] : [[-sd.len / 2, sd.len / 2]];
    const put = (x: number, y: number, z: number, row: number) => {
      const u = x / sd.len + 0.5;
      inv.set(x, y, z).applyMatrix4(m);
      seats.push({ x: inv.x, y: inv.y, z: inv.z, rot: sd.ry + Math.PI, color: sp.seats(sd.name, row, u) });
    };
    /* ---- lower tier ---- */
    for (const [a0, a1] of segs) {
      const len = a1 - a0;
      const cx = (a0 + a1) / 2;
      for (let i = 0; i < lower; i++) {
        const z = sd.off + i + 0.5;
        const h = (i + 1) * rise;
        k.b.concrete.box(cx, h / 2, z, len, h, 1, { color: 0xb9b3a7, uvScale: 3, matrix: m, skip: { ny: true, pz: i < lower - 1 } });
        k.b.paint.box(cx, h + 0.2, z + 0.28, len - 0.2, 0.36, 0.34, { color: sp.seats(sd.name, i, 0.5 + cx / sd.len), matrix: m, skip: { ny: true } });
        for (let x = a0 + 0.5; x < a1 - 0.4; x += 0.62) if (r.chance(0.9)) put(x, h + 0.02, z + 0.12, i);
      }
      // the front wall, with steps between sections
      k.b.concrete.box(cx, 0.55, sd.off - 0.08, len, 1.1, 0.16, { color: 0x8f8a80, uvScale: 3, matrix: m });
      for (let x = a0 + 5; x < a1 - 2; x += 6.2) for (let i = 0; i < lower; i++) k.b.concrete.box(x, (i + 0.75) * rise + 0.16, sd.off + i + 0.35, 0.8, rise * 0.5, 0.7, { color: 0xd8d2c4, uvScale: 3, matrix: m });
      /* outer wall at street level */
      k.b[soccer ? 'brick' : 'concrete'].box(cx, wallH / 2, wz, len + (segs.length > 1 ? 0 : 1.6), wallH, 0.8, { color: soccer ? 0x9c4d3c : 0x8d949c, uvScale: soccer ? M.brick : M.concrete, matrix: m, ao: 7 });
      const c0 = new THREE.Vector3(a0, 0, sd.off - 0.2).applyMatrix4(m);
      const c1 = new THREE.Vector3(a1, 0, wz + 0.4).applyMatrix4(m);
      k.rects.push({ x0: Math.min(c0.x, c1.x), x1: Math.max(c0.x, c1.x), z0: Math.min(c0.z, c1.z), z1: Math.max(c0.z, c1.z), h: wallH });
    }
    if (west) {
      // over the tunnel: a lintel, a ceiling and a canopy
      k.b.concrete.box(tz, (wallH + 3.7) / 2, wz, s.tunnel.w, wallH - 3.7, 0.8, { color: soccer ? 0x9c4d3c : 0xb8b2a8, uvScale: 3, matrix: m });
      k.b.concrete.box(tz, 3.75, sd.off + lower / 2, s.tunnel.w + 0.4, 0.3, lower + 0.8, { color: 0x3a3835, uvScale: 3, matrix: m });
      k.b.metal.box(tz, 3.95, wz + 1.1, s.tunnel.w + 1.4, 0.18, 1.8, { color: 0x1c1b1a, matrix: m });
      k.b.glow.box(tz, 3.82, wz + 1.1, s.tunnel.w + 1.0, 0.04, 0.2, { color: 0xfff0c8, matrix: m });
      const uv = k.signAtlas.add(`${which}-tunnel`, 384, 64, (c, w, h) => {
        c.fillStyle = '#1c1b1a';
        c.fillRect(0, 0, w, h);
        text(c, soccer ? 'PLAYERS’ TUNNEL' : 'FIELD GATE', w / 2, h / 2 + 2, FONT.display(46), '#f6f0e2');
      });
      atlasQuad(k.b.sign, sub(m, mtx(tz, 4.5, wz + 0.42)), s.tunnel.w, 1, uv);
    }
    /* ---- the concourse between the tiers: hospitality, lit ---- */
    const L = sd.len + 1.2;
    k.b.concrete.box(0, lower * rise + 0.15, wz - 1.1, L, 0.3, 1.6, { color: 0xa9a398, uvScale: 3, matrix: m });
    const n = Math.max(3, Math.round(L / 2.3));
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * (L / n);
      const w = L / n - 0.16;
      k.b.glow.box(x, lower * rise + 1.25, wz - 0.62, w, 1.7, 0.1, { color: i % 4 === 1 ? 0xb49a6a : i % 4 === 3 ? 0x8a9aa4 : 0xa8864e, matrix: m });
      k.b.paint.box(x, lower * rise + 0.72, wz - 0.7, w * 0.8, 0.5, 0.2, { color: 0x3a3230, matrix: m });
      k.b.metal.box(x + w / 2 + 0.08, lower * rise + 1.25, wz - 0.75, 0.12, 2.1, 0.5, { color: 0x2a2826, matrix: m });
    }
    if (!soccer) k.b.glass.box(0, lower * rise + 1.25, wz - 1.9, L, 1.5, 0.05, { color: 0x9fb4be, matrix: m });
    /* ---- upper tier ---- */
    const uz = wz - 0.4 - upper * ustep;
    for (let i = 0; i < upper; i++) {
      const z = uz + i * ustep + ustep / 2;
      const y = uy + (i + 1) * urise;
      k.b.concrete.box(0, y - 0.55, z, L, 1.1, ustep, { color: 0xaaa499, uvScale: 3, matrix: m });
      k.b.paint.box(0, y + 0.2, z + 0.26, L - 0.2, 0.36, 0.32, { color: sp.seats(sd.name, i + 3, 0.3), matrix: m, skip: { ny: true } });
      for (let x = -L / 2 + 0.5; x < L / 2 - 0.4; x += 0.62) if (r.chance(0.82)) put(x, y + 0.02, z + 0.1, i + lower);
    }
    k.b.metal.box(0, uy + 0.2, uz - 0.06, L, 1.1, 0.12, { color: 0x1c1b1a, matrix: m });
    ribbon(sub(m, mtx(0, uy + 0.2, uz - 0.14, Math.PI)), L - 0.4, 0.8);
    /* ---- street side ---- */
    const fz = wz + 0.42;
    if (soccer) {
      const arches = Math.max(1, Math.floor(sd.len / 4.2));
      for (let a = 0; a < arches; a++) {
        const x = -sd.len / 2 + (a + 0.5) * (sd.len / arches);
        if (west && Math.abs(x - tz) < s.tunnel.w / 2 + 1.2) continue;
        k.b.glow.box(x, 1.5, fz - 0.02, 1.9, 3.0, 0.04, { color: a % 3 ? 0x1c1714 : 0x8a6234, matrix: m });
        k.b.stone.box(x, 3.2, fz + 0.06, 2.4, 0.3, 0.24, { color: 0xe2d8c6, uvScale: M.stone, matrix: m });
        for (const px of [-1.05, 1.05]) k.b.stone.box(x + px, 1.55, fz + 0.04, 0.22, 3.1, 0.2, { color: 0xe2d8c6, uvScale: M.stone, matrix: m });
      }
      k.b.stone.box(0, 4.1, fz + 0.1, sd.len + 1.8, 0.4, 0.4, { color: 0xe2d8c6, uvScale: M.stone, matrix: m });
      // fins over glass: the new stadium growing out of the old one
      k.b.curtain.box(0, (wallH + 5.4) / 2, fz + 0.05, sd.len + 1.4, wallH - 5.4, 0.06, { color: 0x86a7ae, uvScale: 4, matrix: m });
      const fins = Math.round((sd.len + 1.4) / 0.95);
      for (let i = 0; i <= fins; i++) {
        const x = -(sd.len + 1.4) / 2 + (i * (sd.len + 1.4)) / fins;
        const wave = Math.sin(i * 0.42) * 0.5;
        k.b.metal.box(x, (wallH + 5.6) / 2 + wave * 0.4, fz + 0.42, 0.12, wallH - 4.2 + wave, 0.74, { color: [0xf2efe6, 0xf2efe6, 0x2f8f6e, 0xe0a92e][(i + (i >> 2)) % 4], matrix: m });
      }
      ribbon(sub(m, mtx(0, 4.85, fz + 0.12)), sd.len + 1.2, 0.8);
    } else {
      const piers = Math.max(2, Math.round(sd.len / 4.4));
      for (let i = 0; i <= piers; i++) {
        const x = -sd.len / 2 + (i * sd.len) / piers;
        k.b.concrete.box(x, wallH / 2 + 0.6, fz + 0.4, 0.7, wallH + 1.2, 1.0, { color: 0xb9b6b0, uvScale: 3, matrix: m, ao: 6 });
        if (i === piers) continue;
        const mx = x + sd.len / piers / 2;
        const w = sd.len / piers - 0.9;
        if (west && Math.abs(mx - tz) < s.tunnel.w / 2 + 1) continue;
        // open concourse at the street: concessions and team shop, lit
        k.b.glow.box(mx, 1.5, fz - 0.02, w, 2.7, 0.06, { color: [0x8a6a3c, 0x9a7c48, 0x7a5228][i % 3], matrix: m });
        k.b.paint.box(mx, 0.7, fz + 0.14, w, 1.0, 0.3, { color: [0x1b2f5c, 0xc8342f, 0x2a2826][i % 3], matrix: m });
        const uv = k.signAtlas.add(`conc-${i % 5}`, 256, 48, (c, cw, ch) => {
          c.fillStyle = ['#c8342f', '#1b2f5c', '#14161c', '#1f6b52', '#8a2f28'][i % 5];
          c.fillRect(0, 0, cw, ch);
          text(c, ['HOT DOGS', 'TEAM SHOP', 'WILL CALL', 'BEER', 'VIP LOUNGE'][i % 5], cw / 2, ch / 2 + 2, FONT.display(36), '#f6f0e2');
        });
        atlasQuad(k.b.sign, sub(m, mtx(mx, 3.1, fz + 0.12)), w, 0.6, uv);
        k.b.curtain.box(mx, (wallH + 3.8) / 2, fz + 0.02, w, wallH - 4.2, 0.06, { color: 0x2f4a7a, uvScale: 4, matrix: m });
        if (i % 2 === 0 && wallH > 8) atlasQuad(k.b.poster, sub(m, mtx(mx, wallH * 0.64, fz + 0.1)), 2.1, 4.6, bannerUV[i % 4]);
      }
      k.b.concrete.box(0, 3.55, fz + 0.3, sd.len + 1.6, 0.35, 1.3, { color: 0xe0dbd0, uvScale: 3, matrix: m });
      k.b.concrete.box(0, wallH + 0.2, fz - 0.2, sd.len + 1.8, 0.4, 1.8, { color: 0xe0dbd0, uvScale: 3, matrix: m });
      ribbon(sub(m, mtx(0, 4.05, fz + 0.96)), sd.len + 1.2, 0.66);
    }
    if (sd.name === sp.nameSide) {
      const uv = k.artAtlas.add(`${which}-name`, 900, 120, (c, w, h) => {
        c.fillStyle = soccer ? '#0c2f26' : '#0b1430';
        c.fillRect(0, 0, w, h);
        text(c, sp.name, w / 2, h / 2 + 4, FONT.display(h * 0.82), soccer ? '#b9d86a' : '#ffd060', 'center', w - 40);
      });
      const nw = Math.min(sd.len * 0.72, 21);
      const ny = wallH + 1.5;
      const nx = west ? 0 : 5;
      for (let i = 0; i < 5; i++) k.b.metal.box(nx - nw / 2 + (i * nw) / 4, ny - 1, fz + 0.2, 0.16, 2.4, 0.16, { color: 0x2a2826, matrix: m });
      k.b.metal.box(nx, ny, fz + 0.3, nw + 0.4, nw * 0.14, 0.3, { color: 0x1c1b1a, matrix: m });
      atlasQuad(k.b.display, sub(m, mtx(nx, ny, fz + 0.48)), nw, nw * 0.132, uv);
    }
    /* ---- roof ring over the soccer ground ---- */
    if (soccer) {
      const ry = wallH + 2.6;
      const depth = lower + 1.6;
      const zr = wz + 0.6 - depth / 2;
      const rm = sub(m, mtx(0, ry, zr, 0, 1, 1, 1, 0.1));
      k.b.paint.box(0, 0, 0, sd.len + 11, 0.16, depth, { color: 0xf0efe8, matrix: rm });
      k.b.metal.box(0, 0.5, -depth / 2, sd.len + 11, 0.5, 0.3, { color: 0xd9d6cc, matrix: rm });
      const tr = Math.round((sd.len + 6) / 4);
      for (let i = 0; i <= tr; i++) {
        const x = -(sd.len + 6) / 2 + (i * (sd.len + 6)) / tr;
        k.b.metal.box(x, -0.35, 0, 0.14, 0.5, depth, { color: 0xc9c6bd, matrix: rm });
        k.b.metal.geometry(CYL6, sub(m, mtx(x, wallH + 1.2, wz - 0.2, 0, 0.11, 3.0, 0.11)), 0xc9c6bd);
        k.b.glow.box(x, -0.22, -depth / 2 + 0.3, 1.1, 0.14, 0.4, { color: 0xfffbe8, matrix: rm });
      }
    }
  }

  /* ---- corners: towers, masts, lights ---- */
  const cx = s.pw / 2 + margin + lower + 0.6;
  const cz = s.pd / 2 + margin + lower + 0.6;
  const th = wallH + (soccer ? 1.2 : 2.4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const tw = lower - 0.4;
    const tx = sx * (cx - tw / 2 + 0.2);
    const tzz = sz * (cz - tw / 2 + 0.2);
    k.b[soccer ? 'brick' : 'concrete'].box(tx, th / 2, tzz, tw, th, tw, { color: soccer ? P.brickDark : 0x27406e, uvScale: soccer ? M.brick : 3, matrix: base, ao: 7 });
    k.b.stone.box(tx, th + 0.15, tzz, tw + 0.4, 0.3, tw + 0.4, { color: 0xe2d8c6, uvScale: M.stone, matrix: base });
    for (let y = 3; y < th - 1; y += 2.4) {
      k.b.glow.box(tx + (sx * tw) / 2, y, tzz - sz * tw * 0.34, 0.06, 1.5, 0.5, { color: 0x9a7a44, matrix: base });
      k.b.glow.box(tx - sx * tw * 0.34, y, tzz + (sz * tw) / 2, 0.5, 1.5, 0.06, { color: 0x9a7a44, matrix: base });
    }
    // wall-height player banners on both street faces of every tower
    const bh = Math.min(th - 2.4, 9.4);
    const bwid = Math.min(tw * 0.72, bh * 0.46);
    const key = `${which}-hero-${sx}${sz}`;
    const uv = k.muralAtlas.add(key, 260, Math.round((260 * bh) / bwid), heroBanner(which, (sx + 1) / 2 + (sz + 1)));
    atlasQuad(k.b.mural, sub(base, mtx(tx + sx * (tw / 2 + 0.05), th * 0.52, tzz + sz * 0.5, sx > 0 ? Math.PI / 2 : -Math.PI / 2)), bwid, bh, uv);
    atlasQuad(k.b.mural, sub(base, mtx(tx + sx * 0.5, th * 0.52, tzz + sz * (tw / 2 + 0.05), sz > 0 ? 0 : Math.PI)), bwid, bh, uv);
    const ax = s.x + sx * (s.pw / 2 + margin);
    const bx = s.x + sx * cx;
    const az = s.z + sz * (s.pd / 2 + margin);
    const bz = s.z + sz * cz;
    k.rects.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), h: th });
    // lattice mast
    const mh = soccer ? 15 : 13;
    for (let i = 0; i < 4; i++) k.b.metal.box(tx + ((i % 2) * 2 - 1) * 0.45, th + mh / 2, tzz + (Math.floor(i / 2) * 2 - 1) * 0.45, 0.16, mh, 0.16, { color: 0x3a3836, matrix: base });
    for (let i = 0; i < 8; i++) k.b.metal.box(tx, th + 0.6 + (i * mh) / 8, tzz, 1.1, 0.08, 1.1, { color: 0x3a3836, matrix: base });
    const lm = sub(base, mtx(tx, th + mh + 1, tzz, Math.atan2(-tx, -tzz), 1, 1, 1, 0.35));
    k.b.metal.box(0, 0, 0, 5, 3, 0.3, { color: 0x2f2d2b, matrix: lm });
    for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) k.b.glow.geometry(CYL, sub(lm, mtx(-1.9 + b * 0.95, -1.05 + a * 0.7, 0.2, 0, 0.3, 0.1, 0.3, Math.PI / 2)), 0xfffaf0);
  }

  /* ---- video boards ---- */
  const screen = (m: THREE.Matrix4, w: number, h: number, key: string, draw: (c: C, w: number, h: number) => void) => {
    const uv = k.artAtlas.add(key, 640, Math.round((640 * h) / w), draw);
    k.b.paint.box(0, 0, -0.16, w + 0.5, h + 0.5, 0.3, { color: 0x14161c, matrix: m });
    atlasQuad(k.b.display, m, w, h, uv);
  };
  if (soccer) {
    for (const sgn of [-1, 1]) {
      const m = sub(base, mtx(sgn * (s.pw / 2 + margin + 4.4), wallH + 0.7, 0, sgn > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1, 0.14));
      screen(m, 8.4, 3.6, 'soccer-screen', (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#0f5a45');
        g.addColorStop(1, '#082b22');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        text(c, 'WORLD CUP 2026', w / 2, h * 0.2, FONT.display(h * 0.2), '#f6f0e2');
        text(c, '2 – 1', w / 2, h * 0.52, FONT.display(h * 0.42), '#ffd060');
        text(c, '88:14', w / 2, h * 0.82, FONT.mono(h * 0.12), '#f6f0e2');
      });
    }
  } else {
    const m = sub(base, mtx(s.pw / 2 + margin + lower - 0.4, wallH + 4.4, 0, -Math.PI / 2, 1, 1, 1, 0.1));
    for (const dx of [-6.4, -2.2, 2.2, 6.4]) k.b.metal.box(dx, -4.6, -0.5, 0.4, 6, 0.4, { color: 0x3a3836, matrix: m });
    screen(m, 15, 6.4, 'football-screen', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#12234f');
      g.addColorStop(1, '#0b1430');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      text(c, 'HOME 24', w * 0.26, h * 0.3, FONT.display(h * 0.26), '#ffffff');
      text(c, 'AWAY 21', w * 0.74, h * 0.3, FONT.display(h * 0.26), '#ffd060');
      text(c, '4TH · 2:00', w / 2, h * 0.55, FONT.mono(h * 0.1), '#f6f0e2');
      c.fillStyle = '#c8342f';
      c.fillRect(0, h * 0.7, w, h * 0.3);
      text(c, 'CONCERTS ALL WEEK · TICKETS ON SALE', w / 2, h * 0.86, FONT.display(h * 0.16), '#f6f0e2', 'center', w - 30);
    });
    const back = k.artAtlas.add('football-back', 640, 270, (c, w, h) => {
      c.fillStyle = '#c8342f';
      c.fillRect(0, 0, w, h);
      text(c, 'NAMING RIGHTS', w / 2, h * 0.38, FONT.display(h * 0.36), '#f6f0e2');
      text(c, 'AVAILABLE', w / 2, h * 0.74, FONT.display(h * 0.36), '#ffd060');
    });
    atlasQuad(k.b.display, sub(m, mtx(0, 0, -0.4, Math.PI)), 15, 6.4, back);
  }

  /* ---- the sponsor's boards beside the pitch ---- */
  const led = [
    [sp.ribbon[0], soccer ? '#0f5a45' : '#12234f', '#f2f6ee'],
    [sp.ribbon[0], soccer ? '#0c4636' : '#0b1430', soccer ? '#b9e36a' : '#ffd060'],
    [soccer ? 'WORLD CUP 2026' : 'CLUB SEATS', '#14161c', '#f6f0e2'],
  ].map(([label, bg, fg], i) =>
    k.artAtlas.add(`${which}-led-${i}`, 512, 72, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      text(c, label, w / 2, h / 2 + 3, FONT.display(h * 0.72), fg, 'center', w - 24);
    }),
  );
  for (const sd of sides) {
    const m = sub(base, mtx(0, 0, 0, sd.ry));
    const z = sd.off - 0.55;
    const n = Math.max(2, Math.round((sd.len - 3) / 5.2));
    const bw = (sd.len - 3) / n;
    for (let i = 0; i < n; i++) {
      const x = -(sd.len - 3) / 2 + (i + 0.5) * bw;
      if (sd.name === 'west' && Math.abs(x - tz) < s.tunnel.w / 2 + bw / 2) continue;
      k.b.paint.box(x, 0.46, z + 0.08, bw - 0.04, 0.84, 0.12, { color: 0x1b1d1f, matrix: m });
      atlasQuad(k.b.display, sub(m, mtx(x, 0.46, z, Math.PI)), bw - 0.1, 0.76, led[(i + (sd.name === 'north' ? 0 : 1)) % 3]);
    }
  }

  if (soccer) tunnelRoom(k, s);
  else footballFrame(k, s);
  return seats;
}

/** Inside the players' tunnel: low light, and the things a match day is made of. The centre lane stays clear for the car. */
function tunnelRoom(k: CityKit, s: Bowl) {
  const x0 = s.x - s.pw / 2 - 2 - 7.4;
  const x1 = s.x - s.pw / 2 - 2;
  const L = s.tunnel.z - s.tunnel.w / 2;
  const R = s.tunnel.z + s.tunnel.w / 2;
  const p = k.b.paint;
  const mt = k.b.metal;
  const Y = CURB_H;
  p.ground(x0 - 1, L, x1 + 0.4, R, Y + 0.012, 0x4a4641);
  for (const [z, d] of [[L + 0.03, 1], [R - 0.03, -1]] as const) {
    p.box((x0 + x1) / 2, Y + 1.8, z, x1 - x0, 3.6, 0.06, { color: 0x5a554e });
    p.box((x0 + x1) / 2, Y + 1.1, z + d * 0.04, x1 - x0, 0.14, 0.02, { color: 0x1f6b52 });
    for (let i = 0; i < 3; i++) k.b.glow.box(x0 + 1.2 + i * 2.4, Y + 3.5, z + d * 0.5, 1.2, 0.06, 0.16, { color: 0xcfe0e4 });
  }
  // treatment table, tape, ice
  mt.box(x0 + 1.6, Y + 0.45, L + 0.55, 2.0, 0.08, 0.7, { color: 0x5a5652 });
  p.box(x0 + 1.6, Y + 0.56, L + 0.55, 2.0, 0.14, 0.7, { color: 0x2f6f8a });
  for (const dx of [-0.85, 0.85]) mt.box(x0 + 1.6 + dx, Y + 0.22, L + 0.55, 0.08, 0.44, 0.6, { color: 0x5a5652 });
  for (let i = 0; i < 5; i++) p.geometry(CYL, mtx(x0 + 1.0 + i * 0.22, Y + 0.7, L + 0.5, 0, 0.09, 0.08, 0.09), 0xf5f2ea);
  p.geometry(CYL, mtx(x0 + 3.6, Y + 0.45, L + 0.6, 0, 0.5, 0.9, 0.5), 0x2f5d8a);
  for (let i = 0; i < 16; i++) p.box(x0 + 3.6 + Math.sin(i * 2.4) * 0.32, Y + 0.92, L + 0.6 + Math.cos(i * 2.4) * 0.32, 0.16, 0.12, 0.16, { color: 0xdff0f6 });
  // a bench of boots and bags
  k.b.wood.box(x0 + 4.6, Y + 0.42, R - 0.45, 4.2, 0.08, 0.5, { color: 0x6a4a30, uvScale: 3 });
  for (let i = 0; i < 4; i++) k.b.wood.box(x0 + 2.8 + i * 1.2, Y + 0.2, R - 0.45, 0.1, 0.4, 0.4, { color: 0x4a3424, uvScale: 3 });
  for (let i = 0; i < 6; i++) for (const d of [0, 0.18]) p.box(x0 + 2.8 + i * 0.66 + d, Y + 0.06, R - 0.5, 0.13, 0.12, 0.32, { color: [0xe8742c, 0xf5ecd8, 0x1c1b1a][i % 3] });
  for (let i = 0; i < 3; i++) {
    p.box(x0 + 1.2, Y + 0.3 + i * 0.42, R - 0.5, 1.1, 0.4, 0.55, { color: [0x1c1b1a, 0x1f6b52, 0x1c1b1a][i] });
    p.box(x0 + 1.2, Y + 0.52 + i * 0.42, R - 0.5, 0.5, 0.05, 0.08, { color: 0x8a8680 });
  }
  // schedule on the wall
  const uv = k.posterAtlas.add('tunnel-schedule', 300, 200, (c, w, h) => {
    c.fillStyle = '#e9e4d8';
    c.fillRect(0, 0, w, h);
    text(c, 'SCHEDULE', w / 2, 22, FONT.display(30), '#14161c');
    for (let i = 0; i < 35; i++) {
      c.fillStyle = [3, 10, 13, 17, 20, 24, 27, 31, 34].includes(i) ? '#c8342f' : [1, 5, 8, 12, 15, 19, 22, 26, 29, 33].includes(i) ? '#2f5d8a' : '#cfc8b8';
      c.fillRect(14 + (i % 7) * 39, 44 + Math.floor(i / 7) * 30, 34, 25);
    }
  });
  atlasQuad(k.b.poster, mtx(x0 + 5.2, Y + 2.2, L + 0.08), 2.1, 1.4, uv);
  for (const z of [[L, L + 1.05], [R - 0.8, R]] as const) k.rects.push({ x0, x1: x1 - 1.2, z0: z[0], z1: z[1], h: 1.2 });
}

/** Goalposts, benches and camera towers on the football field. */
function footballFrame(k: CityKit, s: Bowl) {
  const base = mtx(s.x, CURB_H, s.z);
  for (const sgn of [-1, 1]) {
    const m = sub(base, mtx(sgn * (s.pw / 2 - 0.5), 0, 0));
    k.b.metal.geometry(CYL, sub(m, mtx(0, 0.9, 0, 0, 0.16, 1.8, 0.16)), 0xf2c230);
    k.b.metal.box(0, 1.8, 0, 0.12, 0.12, 3.2, { color: 0xf2c230, matrix: m });
    for (const z of [-1.6, 1.6]) k.b.metal.box(0, 3.8, z, 0.1, 4.0, 0.1, { color: 0xf2c230, matrix: m });
  }
  for (const sgn of [-1, 1]) {
    k.b.metal.box(0, 0.35, sgn * (s.pd / 2 + 0.55), 7, 0.08, 0.4, { color: 0xcfcac0, matrix: base });
    for (let i = 0; i < 4; i++) k.b.paint.geometry(CYL, sub(base, mtx(-5 + i * 0.5, 0.3, sgn * (s.pd / 2 + 0.6), 0, 0.2, 0.6, 0.2)), 0xe8742c);
    k.b.paint.geometry(SPHERE, sub(base, mtx(4.6, 0.3, sgn * (s.pd / 2 + 0.6), 0, 0.2, 0.16, 0.16)), 0x7a3b22);
  }
}

/* ------------------------------------------------------------------------------------------ */

/** Everyone in the stands: two draw calls per ground, moving in the vertex shader. */
export class Fans {
  group = new THREE.Group();
  private time = { value: 0 };
  private amp = { value: 1 };
  constructor(all: Seat[], keep: number, seed: number) {
    const r = rng(seed);
    const seats = all.filter(() => r.next() < keep);
    const body = new THREE.CylinderGeometry(0.15, 0.2, 0.62, 6, 1);
    body.translate(0, 0.66, 0);
    const legs = new THREE.BoxGeometry(0.34, 0.4, 0.3);
    legs.translate(0, 0.22, 0);
    const pos = [body.toNonIndexed(), legs.toNonIndexed()];
    const torso = new THREE.BufferGeometry();
    const P3: number[] = [];
    const N3: number[] = [];
    for (const g of pos) {
      P3.push(...(g.getAttribute('position').array as unknown as number[]));
      N3.push(...(g.getAttribute('normal').array as unknown as number[]));
    }
    torso.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3));
    torso.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3));
    const head = new THREE.SphereGeometry(0.125, 7, 6);
    head.translate(0, 1.12, 0);
    const mk = () => {
      const m = new THREE.MeshLambertMaterial();
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = this.time;
        sh.uniforms.uA = this.amp;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uT; uniform float uA;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
{ vec3 ip = instanceMatrix[3].xyz; float ph = fract(sin(dot(ip.xz, vec2(12.9, 78.2))) * 437.5);
  float wave = max(0.0, sin(atan(ip.z - 20.0, ip.x - 70.0) * 3.0 - uT * 1.1) - 0.86) * 4.2;
  transformed.y += (abs(sin(uT * (3.0 + ph * 2.0) + ph * 6.28)) * 0.1 * step(0.45, ph) + wave * 0.5) * uA;
  transformed.x += sin(uT * 2.0 + ph * 9.0) * 0.03 * uA; }`,
          );
      };
      return m;
    };
    const tm = new THREE.InstancedMesh(torso, mk(), seats.length);
    const hm = new THREE.InstancedMesh(head, mk(), seats.length);
    const M4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    const skins = [0x4f3326, 0x6b4331, 0x7f5238, 0x96633f, 0xb07c55, 0xc99a73, 0xddb793, 0xe9cbaa];
    const any = [0x2a2622, 0x6fb3d9, 0xf2b62f, 0xf5ecd8, 0x6b3fa0, 0xe8742c];
    seats.forEach((s, i) => {
      q.setFromAxisAngle(up, s.rot + r.range(-0.25, 0.25));
      const k = r.range(0.92, 1.1);
      M4.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(k, k, k));
      tm.setMatrixAt(i, M4);
      hm.setMatrixAt(i, M4);
      tm.setColorAt(i, c.setHex(r.chance(0.78) ? s.color : r.pick(any)));
      hm.setColorAt(i, c.setHex(r.pick(skins)));
    });
    tm.frustumCulled = hm.frustumCulled = true;
    tm.computeBoundingSphere();
    hm.computeBoundingSphere();
    this.group.add(tm, hm);
  }
  update(t: number, reduce: boolean) {
    this.time.value = t;
    this.amp.value = reduce ? 0 : 1;
  }
}
