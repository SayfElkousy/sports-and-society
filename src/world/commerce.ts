/**
 * The commercial layer: advertising on both the front and the back of things. Fronts are bright and large;
 * backs are plainer. Every brand is fictional. The words are labels, not explanations.
 */
import * as THREE from 'three';
import { mtx } from './geo';
import { CYL6, atlasQuad, sub, type CityKit } from './city';
import { CURB_H, buildingHeight, type CityPlan } from './layout';
import { FONT, text } from './draw';
import { athlete, ball, type PoseName } from './figures';
import { rng } from './rng';

type C = CanvasRenderingContext2D;

interface Ad {
  brand: string;
  word: string;
  bg: [string, string];
  fg: string;
  pose: PoseName;
  ball?: 'basket' | 'soccer' | 'football';
}
const ADS: Ad[] = [
  { brand: 'VOLTA', word: 'PERFORMANCE', bg: ['#ff5a2a', '#8a1f5c'], fg: '#ffffff', pose: 'sprint' },
  { brand: 'NORTHLINE BANK', word: 'SPONSORSHIP', bg: ['#12234f', '#2f6fd0'], fg: '#ffd060', pose: 'cheer' },
  { brand: 'STREAMLINE+', word: 'MORE GAMES', bg: ['#1c0f3a', '#6a3dd0'], fg: '#8de0ff', pose: 'header' },
  { brand: 'SHRED', word: 'TRANSFORMATION', bg: ['#c8342f', '#1c1b1a'], fg: '#ffd060', pose: 'flex' },
  { brand: 'TICKETBOX', word: 'REVENUE', bg: ['#0f6a52', '#f2b62f'], fg: '#14161c', pose: 'fist' },
  { brand: 'BETNOW', word: 'EVERY PLAY', bg: ['#0a3a1a', '#1f9a4a'], fg: '#ffd060', pose: 'kick' },
  { brand: 'KICKS CO.', word: 'DROP DAY', bg: ['#f2b62f', '#e8742c'], fg: '#14161c', pose: 'dunk' },
  { brand: 'TRACKD', word: 'PERFORM MORE', bg: ['#0a1c33', '#1f8ad0'], fg: '#b9f0ff', pose: 'stride' },
  { brand: 'FIZZ', word: 'GAME DAY', bg: ['#f08bb0', '#c8342f'], fg: '#ffffff', pose: 'jumper' },
  { brand: 'CLUB SEATS', word: 'VIP', bg: ['#1c1b1a', '#8a6a2a'], fg: '#ffe2a8', pose: 'layup' },
];
/** What is on the other side of each board: an image and one word. */
const BACKS: { word: string; kind: 'worker' | 'rest' | 'field' | 'clock' | 'scan' | 'youth' | 'hands' | 'bag' }[] = [
  { word: 'RECOVERY', kind: 'rest' },
  { word: 'WORKER', kind: 'worker' },
  { word: 'LESS REST', kind: 'clock' },
  { word: 'HEALTH', kind: 'scan' },
  { word: 'FIELD CONDITION', kind: 'field' },
  { word: 'YOUTH LEAGUE', kind: 'youth' },
  { word: 'HANDS', kind: 'hands' },
  { word: 'BODY', kind: 'scan' },
  { word: 'NIGHT SHIFT', kind: 'bag' },
  { word: 'STAFF ENTRANCE', kind: 'worker' },
];

function front(i: number) {
  return (c: C, w: number, h: number) => {
    const a = ADS[i % ADS.length];
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a.bg[0]);
    g.addColorStop(1, a.bg[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.save();
    c.globalAlpha = 0.16;
    c.fillStyle = '#ffffff';
    for (let k = 0; k < 7; k++) {
      c.beginPath();
      c.moveTo(w * (k * 0.18 - 0.2), h);
      c.lineTo(w * (k * 0.18), 0);
      c.lineTo(w * (k * 0.18 + 0.07), 0);
      c.lineTo(w * (k * 0.18 - 0.13), h);
      c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.beginPath();
    c.arc(w * 0.74, h * 0.52, h * 0.42, 0, 7);
    c.fill();
    const j = athlete(c, w * 0.74, h * 1.04, h * 0.98, a.pose, { skin: ['#6b4331', '#8f5d3f', '#c08c63', '#5b3a29'][i % 4], top: a.fg, shorts: '#14161c', outline: 'rgba(10,10,14,0.85)', outlineW: 0.018 });
    if (i % 3 === 0) ball(c, j.wrN[0], j.wrN[1], h * 0.09, 'basket');
    text(c, a.brand, w * 0.05, h * 0.17, FONT.display(h * 0.17), a.fg, 'left', w * 0.5);
    text(c, a.word, w * 0.05, h * 0.62, FONT.display(h * 0.34), a.fg, 'left', w * 0.56);
    c.fillStyle = a.fg;
    c.fillRect(w * 0.05, h * 0.82, w * 0.22, h * 0.03);
  };
}

function back(i: number) {
  return (c: C, w: number, h: number) => {
    const b = BACKS[i % BACKS.length];
    c.fillStyle = '#cfc8ba';
    c.fillRect(0, 0, w, h);
    const r = rng(300 + i);
    c.strokeStyle = 'rgba(60,54,46,0.22)';
    c.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      c.beginPath();
      c.moveTo((w * k) / 12, 0);
      c.lineTo((w * k) / 12, h);
      c.stroke();
    }
    const ink = '#2f2b27';
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const x0 = w * 0.72;
    if (b.kind === 'worker')
      for (let k = 0; k < 3; k++) {
        const x = w * (0.56 + k * 0.17);
        athlete(c, x, h * 1.02, h * (0.8 + (k % 2) * 0.08), k === 1 ? 'teach' : 'stand', { skin: ['#4f3326', '#6b4331', '#8f5d3f'][k], top: ['#e8742c', '#d9d24a', '#e8742c'][k], shorts: '#3a3f4a' }, { flip: k === 2 });
        c.fillStyle = ['#f2c230', '#f5f2ea', '#f2c230'][k];
        c.beginPath();
        c.arc(x, h * (0.33 - (k % 2) * 0.07), h * 0.085, Math.PI, 0);
        c.fill();
      }
    if (b.kind === 'rest') {
      c.fillStyle = '#5a7f8a';
      c.fillRect(w * 0.5, h * 0.62, w * 0.44, h * 0.1);
      c.fillRect(w * 0.53, h * 0.72, w * 0.02, h * 0.2);
      c.fillRect(w * 0.9, h * 0.72, w * 0.02, h * 0.2);
      athlete(c, w * 0.62, h * 0.68, h * 0.72, 'sit', { skin: '#8f5d3f', top: '#8a8f90', shorts: '#3a3f4a' });
      c.fillStyle = '#e9f4f8';
      for (let k = 0; k < 9; k++) c.fillRect(w * (0.8 + (k % 3) * 0.035), h * (0.48 + Math.floor(k / 3) * 0.045), w * 0.03, h * 0.04);
    }
    if (b.kind === 'clock') {
      c.lineWidth = h * 0.03;
      c.beginPath();
      c.arc(x0, h * 0.5, h * 0.36, 0, 7);
      c.stroke();
      c.lineWidth = h * 0.02;
      c.beginPath();
      c.moveTo(x0, h * 0.5);
      c.lineTo(x0, h * 0.22);
      c.moveTo(x0, h * 0.5);
      c.lineTo(x0 + h * 0.2, h * 0.58);
      c.stroke();
      c.fillStyle = 'rgba(200,52,47,0.6)';
      c.beginPath();
      c.moveTo(x0, h * 0.5);
      c.arc(x0, h * 0.5, h * 0.34, -Math.PI / 2, Math.PI * 1.2);
      c.fill();
    }
    if (b.kind === 'scan') {
      c.fillStyle = '#16384a';
      c.fillRect(w * 0.54, h * 0.1, w * 0.38, h * 0.8);
      athlete(c, x0, h * 0.86, h * 0.7, 'stand', { skin: '#bfe6f2', top: '#8fc6d8', shorts: '#8fc6d8', hair: '#bfe6f2', shoe: '#bfe6f2' });
      c.fillStyle = '#ff4a3a';
      c.beginPath();
      c.arc(x0 - h * 0.03, h * 0.62, h * 0.035, 0, 7);
      c.fill();
    }
    if (b.kind === 'field') {
      c.fillStyle = '#6f8a4a';
      c.fillRect(w * 0.5, h * 0.2, w * 0.45, h * 0.6);
      for (let k = 0; k < 40; k++) {
        c.fillStyle = r.pick(['#7a5f3a', '#8a7048', '#5f7a3a']);
        c.beginPath();
        c.ellipse(w * r.range(0.52, 0.93), h * r.range(0.24, 0.78), h * r.range(0.02, 0.07), h * r.range(0.01, 0.04), 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = '#f2efe8';
      c.lineWidth = 5;
      for (let k = 0; k < 6; k++) c.strokeRect(w * (0.5 + k * 0.075), h * 0.2, w * 0.075, h * 0.6);
    }
    if (b.kind === 'youth') for (let k = 0; k < 4; k++) athlete(c, w * (0.53 + k * 0.13), h * 0.96, h * 0.56, (['cheer', 'jumper', 'stand', 'kick'] as const)[k], { skin: ['#6b4331', '#c08c63', '#8f5d3f', '#d9ae88'][k], top: ['#c8342f', '#2f6fd0', '#f2b62f', '#1f8a83'][k] });
    if (b.kind === 'hands') {
      c.lineWidth = h * 0.12;
      c.strokeStyle = '#8f5d3f';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(x0 + s * w * 0.2, h);
        c.lineTo(x0 + s * w * 0.07, h * 0.52);
        c.stroke();
        c.lineWidth = h * 0.045;
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.moveTo(x0 + s * w * 0.07, h * 0.54);
          c.lineTo(x0 + s * w * (0.02 + k * 0.016), h * (0.28 + k * 0.03));
          c.stroke();
        }
        c.lineWidth = h * 0.12;
      }
      c.setLineDash([12, 10]);
      c.lineWidth = 4;
      c.strokeStyle = '#c8342f';
      c.beginPath();
      c.moveTo(x0 - w * 0.12, h * 0.3);
      c.quadraticCurveTo(x0, h * 0.1, x0 + w * 0.14, h * 0.32);
      c.stroke();
      c.setLineDash([]);
    }
    if (b.kind === 'bag') {
      c.fillStyle = '#2f3a44';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f2e6b0';
      c.beginPath();
      c.arc(w * 0.9, h * 0.2, h * 0.1, 0, 7);
      c.fill();
      for (let k = 0; k < 3; k++) athlete(c, w * (0.58 + k * 0.14), h * 1.0, h * 0.74, 'march', { skin: '#6b4331', top: '#5a6670', shorts: '#23262e' }, { flip: true });
    }
    text(c, b.word, w * 0.05, h * 0.5, FONT.display(h * 0.2), b.kind === 'bag' ? '#cfc8ba' : ink, 'left', w * 0.42);
  };
}

export function buildCommerce(k: CityKit, plan: CityPlan) {
  const steel = { color: 0x2a2826 };
  const board = (i: number, x: number, y: number, z: number, rot: number, w: number, h: number, legs: number) => {
    const m = mtx(x, y, z, rot);
    k.b.metal.box(0, h / 2, 0, w + 0.3, h + 0.3, 0.26, { ...steel, matrix: m });
    const fu = k.posterAtlas.add(`ad-front-${i % ADS.length}`, 480, 220, front(i));
    const bu = k.posterAtlas.add(`ad-back-${i % BACKS.length}`, 480, 220, back(i));
    atlasQuad(k.b.poster, sub(m, mtx(0, h / 2, 0.15)), w, h, fu);
    atlasQuad(k.b.poster, sub(m, mtx(0, h / 2, -0.15, Math.PI)), w, h, bu);
    for (const s of [-0.36, 0, 0.36]) {
      k.b.metal.box(s * w, -legs / 2, -0.1, 0.16, legs, 0.16, { ...steel, matrix: m });
      k.b.glow.box(s * w, h + 0.32, 0.6, 0.5, 0.08, 0.16, { color: 0xfff2cc, matrix: m });
      k.b.metal.box(s * w, h + 0.28, 0.35, 0.05, 0.05, 0.6, { ...steel, matrix: m });
    }
    k.b.metal.box(0, -0.2, 0.45, w, 0.06, 0.7, { ...steel, matrix: m });
  };
  // rooftops: chosen so that each is seen from a street, with its back facing another
  const yaw = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 } as const;
  const pick = ['c-w-1', 'c-n-2', 'n-s-3', 'n-w-1', 'ne-w-1', 'ne-e-1', 'w-e-1', 'w-s-1', 'w-w-1', 's-n-1', 's-w-1', 's-e-1', 'nw-n-2', 'nw-w-1', 'e-s-1', 'e-s-3', 'n-s-0', 's-s-1'];
  let i = 0;
  for (const id of pick) {
    const b = plan.buildings.find((q) => q.id === id);
    if (!b || b.rooftopSign || b.setback || b.landmark) continue;
    const W = Math.min(b.w - 0.8, 9.5);
    const H = W * 0.458;
    const f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.facing];
    board(i++, b.x + f[0] * (b.d / 2 - 1.4), CURB_H + buildingHeight(b) + 2.2, b.z + f[1] * (b.d / 2 - 1.4), yaw[b.facing], W, H, 2.2);
  }
  // street level: two-sided panels at the kerb, and over the stadium approach
  for (const [x, z, rot] of [[-12, 25.2, 0.0], [26.4, 12, Math.PI / 2], [-43.4, 6, -Math.PI / 2], [43.2, -24.4, 0.6], [-60, -24.6, 0], [60, 25.2, 0], [-26.6, -60, Math.PI / 2], [97.0, 30.0, -0.6], [-96.6, 40, Math.PI / 2], [30, 24.6, 0.4]] as const) {
    const m = mtx(x, CURB_H, z, rot);
    k.b.metal.box(0, 1.5, 0, 1.7, 2.7, 0.24, { color: 0x1c1b1a, matrix: m });
    k.b.metal.box(0, 0.08, 0, 1.9, 0.16, 0.5, { color: 0x3a3835, matrix: m });
    k.b.glow.box(0, 2.92, 0, 1.6, 0.06, 0.18, { color: 0xd7f0ff, matrix: m });
    const ad = ADS[i % ADS.length];
    const bk = BACKS[i % BACKS.length];
    const n = i;
    const fu = k.posterAtlas.add(`kerb-f-${i % ADS.length}`, 240, 400, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, ad.bg[0]);
      g.addColorStop(1, ad.bg[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.2)';
      c.beginPath();
      c.arc(w / 2, h * 0.5, w * 0.42, 0, 7);
      c.fill();
      athlete(c, w * 0.48, h * 0.8, h * 0.56, ad.pose, { skin: ['#6b4331', '#8f5d3f', '#c08c63', '#5b3a29'][n % 4], top: ad.fg, shorts: '#14161c', outline: 'rgba(10,10,14,0.85)', outlineW: 0.02 });
      text(c, ad.brand, w / 2, h * 0.11, FONT.display(h * 0.11), ad.fg, 'center', w - 24);
      text(c, ad.word, w / 2, h * 0.91, FONT.display(h * 0.12), ad.fg, 'center', w - 24);
    });
    const bu = k.posterAtlas.add(`kerb-b-${i % BACKS.length}`, 240, 400, (c, w, h) => {
      c.fillStyle = '#cfc8ba';
      c.fillRect(0, 0, w, h);
      // the same image as the board's back, filling the panel
      c.save();
      c.beginPath();
      c.rect(0, h * 0.2, w, h * 0.8);
      c.clip();
      c.translate(-w * 1.15, h * 0.22);
      back(n)(c, w * 2.28, h * 0.78);
      c.restore();
      c.fillStyle = '#cfc8ba';
      c.fillRect(0, 0, w, h * 0.2);
      text(c, bk.word, w / 2, h * 0.11, FONT.display(h * 0.12), '#2f2b27', 'center', w - 24);
    });
    atlasQuad(k.b.poster, sub(m, mtx(0, 1.55, 0.13)), 1.5, 2.5, fu);
    atlasQuad(k.b.poster, sub(m, mtx(0, 1.55, -0.13, Math.PI)), 1.5, 2.5, bu);
    k.circles.push({ x, z, r: 0.7 });
    i++;
  }
  // PERFORM MORE, directly above the recovery centre
  const rec = plan.buildings.find((b) => b.shop?.name === 'RECOVERY');
  if (rec) board(7, rec.x, CURB_H + buildingHeight(rec) + 1.6, rec.z + rec.d / 2 - 1.2, 0, Math.min(rec.w - 0.6, 8.4), 3.6, 1.6);
  // a betting screen on a pole, facing the youth pitch
  {
    const m = mtx(-45.4, CURB_H, -66, -Math.PI / 2);
    k.b.metal.geometry(CYL6, sub(m, mtx(0, 2.4, 0, 0, 0.1, 4.8, 0.1)), 0x2a2826);
    k.b.metal.box(0, 5.4, 0, 4.2, 2.2, 0.3, { ...steel, matrix: m });
    const uv = k.posterAtlas.add('ad-front-5', 480, 220, front(5));
    atlasQuad(k.b.poster, sub(m, mtx(0, 5.4, 0.17)), 4, 1.95, uv);
    k.circles.push({ x: -45.4, z: -66, r: 0.3 });
  }
  // the worker entrance, round the back of the soccer ground
  {
    const s = plan.stadium;
    const z = s.z + s.pd / 2 + 2 + 7 + 0.9;
    const m = mtx(s.x - 9, CURB_H, z);
    k.b.paint.box(0, 1.15, 0.05, 1.3, 2.3, 0.1, { color: 0x4a4642, matrix: m });
    k.b.glow.box(0, 2.6, 0.2, 0.5, 0.1, 0.2, { color: 0xe8f0e0, matrix: m });
    const uv = k.signAtlas.add('worker-door', 256, 64, (c, w, h) => {
      c.fillStyle = '#e9e2d2';
      c.fillRect(0, 0, w, h);
      text(c, 'WORKER ENTRANCE', w / 2, h / 2 + 2, FONT.display(40), '#2f2b27', 'center', w - 12);
    });
    atlasQuad(k.b.sign, sub(m, mtx(0, 3.0, 0.12)), 2.0, 0.5, uv);
    for (let j = 0; j < 5; j++) k.b.paint.box(1.4 + j * 0.5, 0.3, 0.5, 0.4, 0.6, 0.4, { color: [0x8a8f90, 0x5a6670, 0x8a8f90, 0xb48a5e, 0x5a6670][j], matrix: m });
    for (let j = 0; j < 6; j++) k.b.paint.geometry(new THREE.SphereGeometry(0.16, 10, 6, 0, 7, 0, Math.PI / 2), sub(m, mtx(1.4 + j * 0.42, 1.5, 0.14)), [0xf2c230, 0xf5f2ea][j % 2]);
    k.b.wood.box(2.4, 1.46, 0.1, 2.8, 0.06, 0.12, { color: 0x6a4a30, uvScale: 3, matrix: m });
  }
}
